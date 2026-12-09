import os
from pathlib import Path
from typing import Annotated, TypedDict
from dotenv import load_dotenv

from langchain_core.messages import BaseMessage, SystemMessage
from langgraph.graph import StateGraph, START
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition
from langgraph.checkpoint.memory import MemorySaver

from app.agent_tools import (
    query_telemetry_db,
    fetch_corridor_conditions,
    search_compliance_sop
)


# ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
# ============= 1. ENVIRONMENT & SYSTEM PROMPT LOADING =====================
# ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

app_dir = Path(__file__).resolve().parent
project_root = app_dir.parents[1]
load_dotenv(project_root / ".env")

prompt_path = app_dir / "prompts" / "system_prompt.txt"

try:
    SYSTEM_INSTRUCTIONS = prompt_path.read_text(encoding="utf-8")
except FileNotFoundError:
    print(f"⚠️ Warning: Could not find {prompt_path}, using fallback prompt.")
    SYSTEM_INSTRUCTIONS = "You are a helpful supply chain AI assistant."

SYSTEM_MESSSAGE = SystemMessage(content=SYSTEM_INSTRUCTIONS)


class AgentState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]


# +++++++++++++++++++++++++++++++++++++++++++++++++++++++++
# ============= 2. AGENT REASONER LLM =====================
# +++++++++++++++++++++++++++++++++++++++++++++++++++++++++

AGENT_LLM_SETTING = os.getenv("Agent_LLM","DEEPSEEK").strip().upper()

if AGENT_LLM_SETTING=="DEEPSEEK":
    print("🐳 Brain Mode: Utilizing DeepSeek Cloud Reasoner (deepseek-v4-flash)...")
    from langchain_openai import ChatOpenAI
    llm = ChatOpenAI(
        model="deepseek-v4-flash",
        temperature=0,
        openai_api_key=os.getenv("DEEPSEEK_API_KEY"),
        base_url="https://api.deepseek.com",
        model_kwargs={"max_tokens": 2048},
    )

elif AGENT_LLM_SETTING == "OPENAI":
    print("🤖 Brain Mode: Utilizing Cloud OpenAI Reasoner (gpt-4o)...")
    from langchain_openai import ChatOpenAI
    llm = ChatOpenAI(model="gpt-4o", temperature=0)

else:
    print("🤗 Brain Mode: Local Fallback Activated. Binding Local Ollama (qwen2.5:7b)...")
    from langchain_community.chat_models import ChatOllama
    llm = ChatOllama(model="qwen2.5:7b", temperature=0, num_predict=1024)

ag_tools = [query_telemetry_db, fetch_corridor_conditions, search_compliance_sop]
llm_with_tools = llm.bind_tools(ag_tools)


# ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
# ============= 3. GRAPH ARCHITECTURE ASSEMBLY =================
# ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

def reasoning_node(state: AgentState):
    messages = [SYSTEM_MESSSAGE] + state["messages"]
    response = llm_with_tools.invoke(messages)
    return {
        "messages"  : [response]
    }

print("⚙️ Compiling LangGraph FDE Orchestrator...")
graph_builder = StateGraph(AgentState)

graph_builder.add_node("reasoner", reasoning_node)
graph_builder.add_node("tools", ToolNode(ag_tools))

graph_builder.add_edge(START, "reasoner")
graph_builder.add_conditional_edges("reasoner",tools_condition)
graph_builder.add_edge("tools", "reasoner")

fde_agent = graph_builder.compile(checkpointer=MemorySaver())