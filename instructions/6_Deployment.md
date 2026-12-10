### Deployment

#### Launch the AWS EC2 Instance
- Create your EC2 instance in the AWS Console with these specs:

```
AMI: Ubuntu Server 24.04 LTS (64-bit x86)

Instance Type: t3.large (2 vCPU, 8 GiB RAM)

Storage: 35 GB gp3

Key Pair: Create/download a .pem key (you will also need its contents for GitHub Actions in Step 7)

Security Group (Inbound Rules):

Port 22 (SSH) — 0.0.0.0/0 (required if GitHub Actions connects over SSH, or restrict to your IP while setting up)

Port 80 (HTTP) — 0.0.0.0/0

Port 443 (HTTPS) — 0.0.0.0/0
```


- Keep port 8000 closed to the public; only Nginx talks to FastAPI locally.

- SQL Server Firewall Check: Once the instance gets a Public IP (assign an Elastic IP if you don't want the IP changing on reboot), allow this EC2 IP on port 1433 in your external SQL Server's Security Group/firewall.

#### SSH into EC2 & Install OS Dependencies
- Connect via SSH (ssh -i your-key.pem ubuntu@<EC2_PUBLIC_IP>) and run these commands in order so unixodbc-dev and the Microsoft ODBC driver are ready before installing Python packages:

- if it causes problem and shows "UNPROTECTED PRIVATE KEY FILE" :
```
icacls ColdOps_AppServer.pem /inheritance:r
icacls ColdOps_AppServer.pem /grant:r "%username%":R
ssh -i ColdOps_AppServer.pem ubuntu@15.252.30.136
```
- Then run these :

```
# 1. Core packages + Nginx + build tools
sudo apt update && sudo apt upgrade -y
sudo apt install -y git nginx curl gnupg build-essential unixodbc-dev

# 2. Microsoft ODBC Driver 18 for SQL Server (Ubuntu 24.04)
curl -fsSL https://packages.microsoft.com/keys/microsoft.asc | sudo gpg --dearmor -o /usr/share/keyrings/microsoft-prod.gpg
curl -fsSL "https://packages.microsoft.com/config/ubuntu/$(lsb_release -rs)/prod.list" | sudo tee /etc/apt/sources.list.d/mssql-release.list
sudo apt update
sudo ACCEPT_EULA=Y apt-get install -y msodbcsql18

# 3. Install uv (fast Python & virtualenv manager)
curl -LsSf https://astral.sh/uv/install.sh | sh
source ~/.bashrc
uv --version

```

#### Clone Repo, Add .env, Sync Python & Pre-Warm BAAI/bge-m3

As the repo is private:
- Generate a dedicated SSH key pair on EC2:
```
ssh-keygen -t ed25519 -C "coldops-ec2-deploy" -f ~/.ssh/github_deploy -N ""

ls ~/.ssh/github_deploy*
```
- Configure SSH on EC2 to use this key for GitHub:

```
cat << 'EOF' >> ~/.ssh/config
Host github.com
  HostName github.com
  User git
  IdentityFile ~/.ssh/github_deploy
  IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config

```
- Verification: Run cat ~/.ssh/config and confirm the Host github.com block is saved cleanly.
- Add the public key to your private GitHub repository:
```
cat ~/.ssh/github_deploy.pub
```
Copy the full line (ssh-ed25519 ...), then in GitHub open Repository → Settings → Deploy keys → Add deploy key:

Title: ColdOps EC2 Deploy

Key: paste the copied line

Leave Allow write access unchecked (read-only is all EC2 needs)

Click Add key

- Test the GitHub SSH authentication from EC2:

```
ssh -T git@github.com

Type yes if prompted to trust GitHub's host fingerprint.Verification: Terminal prints Hi <username>/<repo>! You've successfully authenticated, but GitHub does not provide shell access.
```

*** Cloning (continued...) ***
```
cd /home/ubuntu
git clone git@github.com:dipa007/ColdOps.git ColdOps
cd /home/ubuntu/ColdOps

# Create and lock down production .env (paste your keys & SQL credentials inside)
nano .env
chmod 600 .env

```

- Pin Python 3.12 (matching your local environment) and re-run uv sync—uv will automatically download CPython 3.12 and rebuild .venv :
```
uv python pin 3.14
uv sync

```

- Pre-download BAAI/bge-m3 into /home/ubuntu/.cache/huggingface and verify imports cleanly before wiring systemd:

```
cd /home/ubuntu/ColdOps/backend
/home/ubuntu/ColdOps/.venv/bin/python -c "import app.main; print('BACKEND READY')"

```
- Create the FastAPI systemd Service :

```
sudo nano /etc/systemd/system/coldops-api.service

```
Paste this configuration (bound to 127.0.0.1:8000 with strictly --workers 1):

```
[Unit]
Description=ColdOps FastAPI + LangGraph Backend
After=network.target

[Service]
User=ubuntu
Group=ubuntu
WorkingDirectory=/home/ubuntu/ColdOps/backend
Environment="PATH=/home/ubuntu/ColdOps/.venv/bin:/usr/local/bin:/usr/bin:/bin"
ExecStart=/home/ubuntu/ColdOps/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

- Enable, start, and verify the backend locally on EC2:

```
sudo systemctl daemon-reload
sudo systemctl enable coldops-api
sudo systemctl start coldops-api
sudo systemctl status coldops-api

# Should return {"status":"ok"}
curl http://127.0.0.1:8000/api/health
```

- Configure Nginx (Static React + Unbuffered SSE Proxy)

Create a web root directory owned by ubuntu so GitHub Actions can upload your React build without sudo

```
sudo mkdir -p /var/www/coldops
sudo chown -R ubuntu:www-data /var/www/coldops
```

- Create the Nginx site config:

```
sudo nano /etc/nginx/sites-available/coldops
```
- Paste this config:

```
server {
    listen 80;
    server_name _;

    root /var/www/coldops;
    index index.html;

    # 1. React SPA Static Files
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 2. SSE Streaming Endpoint (Buffering MUST be off)
    location = /api/chat/stream {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_buffering off;
        proxy_cache off;
        gzip off;
        chunked_transfer_encoding on;
        proxy_read_timeout 300s;
    }

    # 3. Standard REST API Endpoints (/api/health, /api/config, /api/auth/login, /api/audit-logs)
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
```
- Enable the site, remove the default welcome page, and reload Nginx:

```
sudo ln -sf /etc/nginx/sites-available/coldops /etc/nginx/sites-enabled/coldops
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```


#### Set Up GitHub Actions CI/CD

- Allow Passwordless Service Restart on EC2 (Scoped Strictly to One Command)

```
echo "ubuntu ALL=(ALL) NOPASSWD: /bin/systemctl restart coldops-api, /bin/systemctl is-active coldops-api" | sudo tee /etc/sudoers.d/coldops-deploy
sudo chmod 440 /etc/sudoers.d/coldops-deploy
```

- Test it once (sudo -n systemctl is-active coldops-api)—it should print active without asking for a password.

- In your GitHub repo, go to Settings → Secrets and variables → Actions → New repository secret and add these 3 secrets:

```
EC2_HOST — your EC2 Public IP (or domain)

EC2_USER — ubuntu

EC2_SSH_KEY — the full contents of your .pem private key file (including -----BEGIN ...----- and -----END ...-----)
```
- Add .github/workflows/deploy.yml in Your Local Repo . Create .github/workflows/deploy.yml:

```

