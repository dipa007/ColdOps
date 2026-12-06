# Data Ingestion
- Download the dataset
- Spin up the Legacy MSSQL Server


### Local
```
docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=FdeEnterprisePass123!" -p 1433:1433 --name legacy-mssql -d mcr.microsoft.com/mssql/server:2022-latest
```

### EC2
```
sudo docker run -v mssql_data:/var/opt/mssql \
  -e "ACCEPT_EULA=Y" \
  -e "MSSQL_SA_PASSWORD=FdeEnterprisePass123!" \
  -p 1433:1433 \
  --name legacy-mssql \
  -d mcr.microsoft.com/mssql/server:2022-latest
```


#### EC2 Setup for DB Server
- Create SG
- Launch EC2 instance with configuration
- SSH into aws console using .pem

```
sudo apt update
sudo apt install -y docker.io
sudo systemctl enable --now docker

```
- Install & Configure Docker in it.



- run python scripts\1_IngestLegacyData.py ( do it twice , once for local , once for EC2 . for local you need to do on lkocalhost)
- use VS code extension : "SQL Server (mssql)" by microsoft
- Click on icon that looks like server or refrigarator, not the one with cylinder
- Add connection
- Fill the below :

```
Profile Name: legacy-mssql
Server name*: localhost
Port: 1433
Trust server certificate: 🟩 Check this box / turn it ON (Crucial for Docker)
Authentication type*: SQL Login
User name*: sa
Password*: FdeEnterprisePass123!
Save Password: 🟩 Check this box
Database name: Type master (or leave it on "Select a database")
Encrypt: ⚠️ Change this from Mandatory to Optional (or False)

```
- CTRL + N

- SQL

- SELECT COUNT(*) AS total_rows FROM dbo.TBL_SC_FLEET_HIST_RAW;
