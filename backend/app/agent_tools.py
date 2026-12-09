import os
import urllib
import requests
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

from langchain_core.tools import tool
from langchain_openai import OpenAIEmbeddings
from pinecone import Pinecone


# +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
# ============= 1. ENVIRONMENT & SHARED RESOURCES =====================
# +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

app_dir = Path(__file__).resolve().parent
project_root = app_dir.parents[1]
load_dotenv(dotenv_path=project_root / ".env")

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")

if not PINECONE_API_KEY:
    raise ValueError("CRITICAL: Ensure PINECONE_API_KEY is present in your active .env profile.")

EMBEDDINGS_MODEL_SETTING = os.getenv("Embeddings_Model","LOCAL").strip().upper()

if EMBEDDINGS_MODEL_SETTING == "OPENAI":
    print("🤖 Mode: Connecting to Cloud OpenAI Index (1536 Dim Space)...")
    embeddings = OpenAIEmbeddings()
    INDEX_NAME = "sop-index-openai"
else:
    local_model_target = os.getenv("Local_Embedding_Model", "BAAI/bge-m3").strip()
    print(f"🤗 Mode: Loading Local Embedding Model [{local_model_target}] into RAM...")
    from langchain_huggingface import HuggingFaceEmbeddings
    embeddings = HuggingFaceEmbeddings(
        model_name=local_model_target,
        model_kwargs={"device": "cpu"}
    )
    INDEX_NAME = "sop-index-local"

pc = Pinecone(api_key=PINECONE_API_KEY)
pinecone_index = pc.Index(INDEX_NAME)

# Pooled SQL Server Engine
db_host = os.getenv("SQL_SERVER_HOST", "localhost")
db_port = os.getenv("SQL_SERVER_PORT", "1433")
db_user = os.getenv("SQL_AGENT_USER", "USR_FDE_RO")
db_password = os.getenv("SQL_AGENT_PASSWORD")

_telemetry_conn_str = (
    f"DRIVER={{ODBC Driver 18 for SQL Server}};"
    f"SERVER={db_host},{db_port};"
    f"DATABASE=master;"
    f"UID={db_user};"
    f"PWD={db_password};"
    f"Encrypt=no;"
    f"TrustServerCertificate=yes;"
)
_telemetry_params = urllib.parse.quote_plus(_telemetry_conn_str)
telemetry_engine = create_engine(
    f"mssql+pyodbc:///?odbc_connect={_telemetry_params}",
    pool_pre_ping=True
)


# +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
# ============= 2. CORE FDE AGENT TOOLS =====================
# +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

@tool
def query_telemetry_db(sql_query: str) -> str:
    """
    
    Executes a read-only T-SQL SELECT query against the FDE_VIEWS.VW_ACTIVE_FLEET view (max 10 rows returned).

    Schema (exact column names, types, and value ranges):
    - Timestamp (varchar): ISO-like string 'YYYY-MM-DD HH:MM:SS' (e.g., '2024-08-29 00:00:00')
    - Latitude (float): GPS latitude
    - Longitude (float): GPS longitude
    - Current_Temperature_C (float): Cargo compartment temperature in Celsius
    - Cargo_Condition_Code (float): Numeric degradation score from 0.0 (good) to 1.0 (critical). DO NOT compare to strings.
    - Risk_Classification (varchar): Exact values are 'Low Risk', 'Moderate Risk', 'High Risk'
    - Delay_Probability (float): Probability from 0.0 to 1.0
    - Port_Congestion_Level (float): Score from 0.0 to 10.0
    - Route_Risk_Index (float): Score from 0.0 to 10.0

    Query Rules:
    - Use standard T-SQL (use TOP N, never LIMIT).
    - Order by Timestamp DESC to get the latest active readings.
    - Prefer 1 concise query to fetch the latest anomalies rather than multiple exploratory queries.
    
    """
    try:
        if not sql_query.strip().upper().startswith("SELECT"):
            return "SECURITY BLOCK: Only SELECT operations are authorized on this view."
        with telemetry_engine.connect() as conn:
            cursor = conn.execute(text(sql_query))
            columns = list(cursor.keys())
            rows = cursor.fetchmany(10)

            if not rows:
                return "No records matched the query criteria."

            formatted_op = f"COLUMNS: {', '.join(columns)}\n"
            for row in rows:
                formatted_op+=str(tuple(row)) + "\n"

            return formatted_op
    except Exception as e:
        return f"❌Database Error: {str(e)}"



@tool
def fetch_corridor_conditions(lat: float, lon: float) -> str:
    """
    Fetches real-time weather and corridor conditions from a live REST API for given GPS coordinates.
    Provides temperature, wind speed, and computed corridor congestion index.
    """
    try:
        url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current_weather=true"
        response = requests.get(url, timeout=6)
        response.raise_for_status()

        payload = response.json().get("current_weather", {})
        temp = payload.get("temperature","N/A")
        wind = payload.get("windspeed",0.0)

        congestion_index = 8.5 if wind>10.0 else 2.5
        status_note = "High Transit Disruption" if wind > 10.0 else "Corridor Normal"

        return (
            f"--- LIVE CORRIDOR TELEMETRY ---\n"
            f"Target GPS: {lat}, {lon}\n"
            f"External Temp: {temp}°C | Wind Speed: {wind} km/h\n"
            f"Corridor Risk: {status_note} (Congestion Index: {congestion_index}/10)\n"
            f"-------------------------------"
        )
    except Exception as e:
        return f"Corridor API Communication Failure: {str(e)}"


@tool
def search_compliance_sop(query: str) -> str:
    """
    Searches enterprise Standard Operating Procedures (SOPs) indexed in the Pinecone Vector DB.
    Use this to retrieve regulatory thresholds, cold-chain breach mitigations, and rerouting rules.
    """
    try:
        query_vector = embeddings.embed_query(query)
        res = pinecone_index.query(
            vector=query_vector,
            top_k=4,
            include_metadata=True,
        )
        matches = res.get("matches", [])
        if not matches:
            return "No matching compliance clauses found."

        chunks = []
        for m in matches:
            meta = m.get("metadata", {})
            source = meta.get("source_file", "SOP")
            fmt = meta.get("file_format", "RAW")
            text_content = meta.get("text", "")
            chunks.append(f"[Source: {source} | Format: {fmt}]\n{text_content}")

        formatted_context = "\n\n".join(chunks)
        return f"--- COMPLIANCE SOP CONTEXT ---\n{formatted_context}\n------------------------------"
    except Exception as e:
        return f"Vector Store Retrieval Error: {str(e)}"