# ColdOps — Enterprise Cold-Chain Incident Control Platform

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20LangGraph-009688?style=flat-square)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript%20%2B%20Tailwind-38BDF8?style=flat-square)](https://react.dev/)
[![MS SQL Server](https://img.shields.io/badge/Database-MS%20SQL%20Server-CC2927?style=flat-square)](https://www.microsoft.com/en-us/sql-server)
[![Pinecone](https://img.shields.io/badge/Vector%20DB-Pinecone%20%2B%20BGE--M3-0F172A?style=flat-square)](https://www.pinecone.io/)
[![AWS EC2](https://img.shields.io/badge/Deploy-AWS%20EC2%20%2B%20Nginx%20%2B%20GitHub%20Actions-FF9900?style=flat-square)](https://aws.amazon.com/ec2/)

**ColdOps** is a full-stack Agentic RAG and operational decision-support platform built for real-time cold-chain logistics monitoring. It enables control-tower dispatchers to investigate active fleet temperature excursions, correlate live corridor weather and congestion disruptions, and generate SOP-grounded mitigation plans through a real-time streaming interface.

---

## Live Demo Video

> **Replace the placeholder below with your recorded 5-minute demo video link (YouTube, Loom, or GitHub-hosted `.mp4`).**

<!-- Option 1: Clickable YouTube / Loom Thumbnail -->
[![Watch the ColdOps End-to-End Demo](./docs/images/demo-thumbnail.png)](https://your-demo-video-link-here.com)

<!-- Option 2: Direct GitHub MP4 Embed (uncomment if uploading a video directly to your repo or GitHub Issues)
<video src="https://github.com/user-attachments/assets/YOUR-VIDEO-ID" controls width="100%"></video>
-->

**What the demo showcases:**
- Real-time Server-Sent Events (SSE) streaming of LangGraph tool inputs and outputs
- Multi-source fusion across MS SQL Server telemetry, Open-Meteo corridor weather, and Pinecone SOP retrieval
- Stateful multi-turn conversation memory (`MemorySaver` + UUID `thread_id`) with zero redundant tool calls
- Operator controls: mid-stream `AbortController` cancellation (**Stop**) and workspace session isolation (**Purge**)
- Bearer-authenticated **Security & Audit Logs** console with dynamic per-session LLM API call and token burn KPIs

---

## System Architecture & Infrastructure Topology


![ColdOps Total Production Infrastructure Topology](./docs/images/infrastructure-topology.png)

### Architectural Highlights
- **Decoupled Three-Tier Design:** Migrated from a monolithic Streamlit prototype to a static **React + TypeScript + Vite** SPA served by **Nginx**, communicating over same-origin HTTP/SSE with a localhost-bound **FastAPI + LangGraph** backend.
- **Unbuffered SSE Streaming:** Custom `fetch()` + `ReadableStream` + `TextDecoder` client paired with Nginx `proxy_buffering off` on `/api/chat/stream` for progressive live tool-trace rendering.
- **In-Memory Local Embeddings:** Runs `BAAI/bge-m3` locally in RAM (`--workers 1`) paired with the native `pinecone` Python SDK for fast, deterministic SOP retrieval.
- **Database Security Boundary:** Enforces least-privilege SQL Server RBAC (`USR_FDE_RO`) against a read-only semantic view (`FDE_VIEWS.VW_ACTIVE_FLEET`) and an append-only audit table (`FDE_VIEWS.AgentAuditLog`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS v4, `react-markdown`, `remark-gfm`, `lucide-react` |
| **Backend API** | Python 3.12 (`uv`), FastAPI, Uvicorn (`--workers 1`), Server-Sent Events (SSE) |
| **Agent & LLM** | LangGraph (`StateGraph`, `MemorySaver`), LangChain Tools, DeepSeek API |
| **RAG & Embeddings** | Pinecone Serverless (native `pinecone` SDK), Hugging Face `BAAI/bge-m3` (PyTorch) |
| **Database** | Microsoft SQL Server, SQLAlchemy, `pyodbc`, Microsoft ODBC Driver 18 (`msodbcsql18`) |
| **External Telemetry** | Open-Meteo REST API (live corridor temperature, wind speed, disruption scoring) |
| **Infrastructure & CI/CD** | AWS EC2 `t3.large` (Ubuntu 24.04 LTS, 8 GiB RAM, 35 GB `gp3`), Nginx, `systemd`, GitHub Actions, SSH Deploy Keys |

---

## Key Features

### 1. Dispatch Console (Agentic Incident Control)
- **Three-Tool Operational Fusion:**
  1. `query_telemetry_db`: Executes read-only T-SQL (capped at 10 rows) against `FDE_VIEWS.VW_ACTIVE_FLEET` (32,065+ fleet records) using schema-grounded docstrings.
  2. `fetch_corridor_conditions`: Queries Open-Meteo in parallel for flagged GPS coordinates to separate reefer equipment failures from external weather anomalies.
  3. `search_compliance_sop`: Embeds incident context with `BAAI/bge-m3` and retrieves authoritative SOP clauses from Pinecone.
- **Structured Executive Reports:** Enforces a 3-section Markdown output (*Executive Summary*, *Telemetry & Environment Analysis* GFM table, and *Required Action Plan* with verbatim SOP citations) with one-click **Copy Report**.
- **Collapsible Execution Traces:** Inspect exact T-SQL queries, live weather payloads, and retrieved SOP chunks inline.
- **Multi-Turn Memory & Isolation:** Bound to per-workspace UUID `thread_id`s in LangGraph `MemorySaver`. Follow-up questions resolve from persisted `ToolMessage` state without redundant API/DB calls.

### 2. Security & Audit Logs (Enterprise Governance)
- **Bearer-Authenticated Admin Gate:** Restricted to `SQL_ADMIN_USER` via `POST /api/auth/login` with a 1-hour token TTL and instant **Lock** revocation.
- **Per-Call LLM Token Governance:** Captures exact `InputTokens`, `OutputTokens`, and `TotalTokens` once per `reasoner` step (`NodeExecuted = 'llm_call'`) to prevent double-counting on parallel tool calls.
- **Dynamic Session Scoping:** Four live KPI cards (**LLM API Calls**, **Total Tokens Burnt**, **Input Tokens**, **Output Tokens**) recalculate automatically when filtering by Session Token, node, tool, or payload.
- **UTC-Normalized Timestamps:** Serializes SQL Server `SYSUTCDATETIME()` with explicit UTC offsets (`+00:00`) for accurate local browser timezone rendering.

---

## Repository Structure

```text
ColdOps/
├── .github/
│   └── workflows/
│       └── deploy.yml              # Path-aware CI/CD (off-server Vite build + scoped EC2 restart)
├── backend/
│   └── app/
│       ├── main.py                 # FastAPI app, SSE /api/chat/stream, /api/health, /api/auth, /api/audit-logs
│       ├── agent_tools.py          # SQL telemetry, Open-Meteo weather, and native Pinecone SOP tools
│       ├── audit.py                # Append-only SQL audit writer & privileged admin reader
│       └── system_prompt.txt       # Executive report & operational workflow prompt
├── frontend/
│   ├── src/
│   │   ├── api/client.ts           # Custom POST SSE stream parser + REST API client
│   │   ├── components/
│   │   │   ├── DispatchConsole.tsx # Main chat workspace, quick prompts, Stop & Purge controls
│   │   │   ├── TraceAccordion.tsx  # Collapsible tool input/output drawers
│   │   │   ├── MarkdownView.tsx    # GFM table & report renderer
│   │   │   └── AuditLogsView.tsx   # Admin auth gate, 4 token KPI cards, expandable audit table
│   │   ├── App.tsx                 # Workspace state, UUID generator, navigation
│   │   └── types.ts                # TypeScript interfaces for SSE events & audit records
│   └── package.json
├── docs/
│   └── images/                     # Place infrastructure-topology.jpg & demo-thumbnail.png here
├── pyproject.toml                  # Python 3.12 dependencies (managed via uv)
├── uv.lock
└── .env.example                    # Required environment variables template
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Backend liveness probe (`{"status": "ok"}`) |
| `GET` | `/api/config` | Public | Returns active LLM reasoner and embedding model settings |
| `POST` | `/api/chat/stream` | Public | Streams LangGraph SSE events (`status`, `tool_input`, `tool_output`, `final_answer`, `done`) |
| `POST` | `/api/auth/login` | Admin Creds | Validates `SQL_ADMIN_USER` and issues a 1-hour Bearer token |
| `GET` | `/api/audit-logs` | Bearer Token | Returns latest `FDE_VIEWS.AgentAuditLog` rows with token metrics |

---

## Database Security & Schema Setup

1. **Semantic View (`FDE_VIEWS.VW_ACTIVE_FLEET`):** Exposes clean English aliases and `CAST(IOT_TEMP_VAL_C AS FLOAT)` over `dbo.TBL_SC_FLEET_HIST_RAW`.
2. **Least-Privilege Agent User (`USR_FDE_RO`):**
   - `GRANT SELECT` on `FDE_VIEWS.VW_ACTIVE_FLEET`
   - `GRANT INSERT` (append-only) on `FDE_VIEWS.AgentAuditLog`
   - `DENY SELECT` on raw `dbo` tables; `DENY UPDATE, DELETE, ALTER`
3. **Audit Table Token Columns:**
   ```sql
   ALTER TABLE FDE_VIEWS.AgentAuditLog
   ADD InputTokens INT NULL,
       OutputTokens INT NULL,
       TotalTokens INT NULL;
   GO
   ```

---

## Local Development Setup

### Prerequisites
- Python 3.12 + [`uv`](https://docs.astral.sh/uv/)
- Node.js 20+ (or 24) + `npm`
- Microsoft ODBC Driver 18 for SQL Server (`msodbcsql18`)
- External MS SQL Server, Pinecone index, and DeepSeek API key

### 1. Configure Environment Variables
Create a `.env` file in the project root:

```env
DEEPSEEK_API_KEY=your_deepseek_api_key
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX_NAME=your_pinecone_index

SQL_SERVER_HOST=your_sql_server_host
SQL_DATABASE=your_database_name
SQL_AGENT_USER=USR_FDE_RO
SQL_AGENT_PASSWORD=your_ro_password
SQL_ADMIN_USER=your_admin_user
SQL_ADMIN_PASSWORD=your_admin_password
```

### 2. Run the Backend
```bash
uv python pin 3.12
uv sync
cd backend
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1
```
*(The first run downloads `BAAI/bge-m3` (~2.2 GB) into `~/.cache/huggingface`.)*

### 3. Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Production Deployment (AWS EC2 + Nginx + GitHub Actions)

ColdOps runs on a single **AWS EC2 `t3.large`** (2 vCPU, 8 GiB RAM, 35 GB `gp3`, Ubuntu 24.04 LTS) instance:

- **Memory Sizing:** `BAAI/bge-m3` + FastAPI (`--workers 1`) uses ~3.5 GB RAM, leaving ~3.7 GB headroom on 8 GiB (avoiding 4 GiB instances like `c7i-flex.large`).
- **Process Supervision (`systemd`):** `coldops-api.service` binds Uvicorn strictly to `127.0.0.1:8000` with `Restart=always`.
- **Nginx Reverse Proxy:** Serves `/var/www/coldops` on port `80`, proxies `/api/*` to localhost FastAPI, and disables buffering (`proxy_buffering off; gzip off; proxy_read_timeout 300s;`) on `/api/chat/stream`.
- **Path-Aware Private-Repo CI/CD (`.github/workflows/deploy.yml`):**
  - **Frontend changes:** Built off-server on GitHub Actions (`VITE_API_BASE_URL=""`) and synced to `/var/www/coldops/` via `rsync --delete` for **zero-downtime UI updates** without restarting FastAPI.
  - **Backend changes:** Pulls `main` over EC2's read-only ED25519 SSH Deploy Key, runs `uv sync`, and restarts `coldops-api.service` via a scoped `sudoers` rule.

---

## License
Private / Enterprise Project — All Rights Reserved.