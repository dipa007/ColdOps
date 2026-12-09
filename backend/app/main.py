import os
import json
import time
import secrets
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from langchain_core.messages import HumanMessage, ToolMessage

from app.orchestrator import fde_agent, AGENT_LLM_SETTING
from app.audit import write_audit_log, fetch_audit_logs

# ==========================================
# 1. APP & CORS SETUP
# ==========================================
app_dir = Path(__file__).resolve().parent
project_root = app_dir.parents[1]
load_dotenv(project_root / ".env")

app = FastAPI(title="FDE Supply Chain Dispatch API")

allowed_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://localhost:3000"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simple in-memory admin token store (valid for 1 hour, works with --workers 1)
ACTIVE_ADMIN_TOKENS: dict[str, dict] = {}
TOKEN_TTL_SECONDS = 3600


# ==========================================
# 2. REQUEST SCHEMAS
# ==========================================
class ChatRequest(BaseModel):
    message: str
    thread_id: str


class AdminLoginRequest(BaseModel):
    username: str
    password: str


# ==========================================
# 3. AUTH HELPER
# ==========================================
def verify_admin_token(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = authorization.split(" ", 1)[1].strip()
    session = ACTIVE_ADMIN_TOKENS.get(token)

    if not session or session["expires_at"] < time.time():
        ACTIVE_ADMIN_TOKENS.pop(token, None)
        raise HTTPException(status_code=401, detail="Session expired or unauthorized")

    return session


# ==========================================
# 4. ENDPOINTS
# ==========================================
@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/config")
def get_config():
    return {
        "agent_llm": AGENT_LLM_SETTING,
        "embeddings_model": os.getenv("Embeddings_model", "LOCAL").strip().upper(),
    }


def _sse_format(event_type: str, payload: dict) -> str:
    return f"event: {event_type}\ndata: {json.dumps(payload)}\n\n"


@app.post("/api/chat/stream")
def stream_chat(req: ChatRequest):
    thread_config = {
        "configurable": {"thread_id": req.thread_id},
        "recursion_limit": 12,
    }

    def event_generator():
        try:
            yield _sse_format("status", {"label": "Initializing Core Reasoner Node..."})

            events = fde_agent.stream(
                {"messages": [HumanMessage(content=req.message)]},
                config=thread_config,
                stream_mode="updates",
            )

            final_response = ""

            for event in events:
                for node_name, node_state in event.items():
                    if node_name == "reasoner":
                        latest_msg = node_state["messages"][-1]

                        # Record exact API call & token usage ONCE per reasoner step
                        usage = getattr(latest_msg, "usage_metadata", None) or {}
                        if not usage:
                            resp_usage = (
                                getattr(latest_msg, "response_metadata", None) or {}
                            ).get("token_usage", {})
                            usage = {
                                "input_tokens": resp_usage.get("prompt_tokens", 0),
                                "output_tokens": resp_usage.get("completion_tokens", 0),
                                "total_tokens": resp_usage.get("total_tokens", 0),
                            }

                        in_tok = int(usage.get("input_tokens", 0) or 0)
                        out_tok = int(usage.get("output_tokens", 0) or 0)
                        tot_tok = int(usage.get("total_tokens", 0) or (in_tok + out_tok))

                        write_audit_log(
                            session_id=req.thread_id,
                            node_name="llm_call",
                            tool_name=AGENT_LLM_SETTING,
                            content=f"LLM API Call | Input: {in_tok} | Output: {out_tok} | Total: {tot_tok}",
                            input_tokens=in_tok,
                            output_tokens=out_tok,
                            total_tokens=tot_tok,
                        )

                        if hasattr(latest_msg, "tool_calls") and latest_msg.tool_calls:
                            yield _sse_format("status", {"label": "Agent generated tool parameters..."})
                            for tool_call in latest_msg.tool_calls:
                                yield _sse_format(
                                    "tool_input",
                                    {"name": tool_call["name"], "args": tool_call["args"]},
                                )
                                write_audit_log(
                                    session_id=req.thread_id,
                                    node_name="reasoner",
                                    tool_name=tool_call["name"],
                                    content=json.dumps(tool_call["args"]),
                                )

                        if latest_msg.content:
                            final_response = latest_msg.content
                            yield _sse_format("status", {"label": "Generating Operational Resolution Report..."})
                            write_audit_log(
                                session_id=req.thread_id,
                                node_name="reasoner_final",
                                tool_name="LLM Text Synthesis",
                                content=final_response,
                            )

                    elif node_name == "tools":
                        yield _sse_format("status", {"label": "Executing Enterprise Subsystem Tools..."})
                        for msg in node_state.get("messages", []):
                            if isinstance(msg, ToolMessage):
                                yield _sse_format(
                                    "tool_output",
                                    {"name": msg.name, "content": msg.content},
                                )
                                write_audit_log(
                                    session_id=req.thread_id,
                                    node_name="tools",
                                    tool_name=msg.name,
                                    content=msg.content,
                                )

            if final_response:
                yield _sse_format("final_answer", {"content": final_response})
            else:
                yield _sse_format(
                    "error",
                    {"message": "Execution Timeout: No final response generated."},
                )

            yield _sse_format("done", {"status": "complete"})

        except Exception as e:
            yield _sse_format("error", {"message": str(e)})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Prevents Nginx from buffering SSE chunks
        },
    )


@app.post("/api/auth/login")
def admin_login(creds: AdminLoginRequest):
    expected_user = os.getenv("SQL_ADMIN_USER")
    expected_pass = os.getenv("SQL_ADMIN_PASSWORD")

    if not expected_user or not expected_pass:
        raise HTTPException(status_code=500, detail="Admin credentials not configured in .env")

    if creds.username != expected_user or creds.password != expected_pass:
        raise HTTPException(status_code=401, detail="Invalid Administrator Credentials")

    token = secrets.token_urlsafe(32)
    ACTIVE_ADMIN_TOKENS[token] = {
        "username": creds.username,
        "password": creds.password,
        "expires_at": time.time() + TOKEN_TTL_SECONDS,
    }
    return {"access_token": token, "token_type": "bearer"}


@app.get("/api/audit-logs")
def get_audit_logs(limit: int = 200, admin: dict = Depends(verify_admin_token)):
    try:
        logs = fetch_audit_logs(admin["username"], admin["password"], limit=limit)
        return {"logs": logs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database Query Failed: {str(e)}")