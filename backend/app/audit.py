import os
import urllib
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

app_dir = Path(__file__).resolve().parent
project_root = app_dir.parents[1]
load_dotenv(project_root / ".env")

db_host = os.getenv("SQL_SERVER_HOST", "localhost")
db_port = os.getenv("SQL_SERVER_PORT", "1433")
db_user = os.getenv("SQL_AGENT_USER", "USR_FDE_RO")
db_password = os.getenv("SQL_AGENT_PASSWORD")


def _build_engine(user: str, password: str):
    conn_str = (
        f"DRIVER={{ODBC Driver 18 for SQL Server}};"
        f"SERVER={db_host},{db_port};"
        f"DATABASE=master;"
        f"UID={user};"
        f"PWD={password};"
        f"Encrypt=no;"
        f"TrustServerCertificate=yes;"
    )
    params = urllib.parse.quote_plus(conn_str)
    return create_engine(f"mssql+pyodbc:///?odbc_connect={params}", pool_pre_ping=True)


log_engine = _build_engine(db_user, db_password)


def write_audit_log(session_id: str, node_name: str, tool_name: str, content: str) -> None:
    """Silently writes agent execution traces to the SQL audit table."""
    try:
        with log_engine.connect() as conn:
            conn.execute(
                text("""
                    INSERT INTO FDE_VIEWS.AgentAuditLog (SessionID, NodeExecuted, ToolName, Content)
                    VALUES (:session_id, :node_name, :tool_name, :content)
                """),
                {
                    "session_id": session_id,
                    "node_name": node_name,
                    "tool_name": tool_name,
                    "content": content,
                },
            )
            conn.commit()
    except Exception as e:
        print(f"Audit Log Failed (Silent): {e}")


def fetch_audit_logs(admin_user: str, admin_password: str, limit: int = 200) -> list[dict]:
    """Queries FDE_VIEWS.AgentAuditLog using high-privilege admin credentials."""
    admin_engine = _build_engine(admin_user, admin_password)
    try:
        with admin_engine.connect() as conn:
            result = conn.execute(
                text(f"""
                    SELECT TOP (:limit) LogID, Timestamp, SessionID, NodeExecuted, ToolName, Content
                    FROM FDE_VIEWS.AgentAuditLog
                    ORDER BY Timestamp DESC
                """),
                {"limit": limit},
            )
            rows = []
            for row in result.mappings():
                item = dict(row)
                if item.get("Timestamp") is not None:
                    item["Timestamp"] = item["Timestamp"].isoformat()
                rows.append(item)
            return rows
    finally:
        admin_engine.dispose()