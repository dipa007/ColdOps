export type AppMode = "dispatch" | "audit";

export interface BackendConfig {
  agent_llm: string;
  embeddings_model: string;
}

export interface ToolInputTrace {
  type: "tool_input";
  name: string;
  args: Record<string, unknown>;
}

export interface ToolOutputTrace {
  type: "tool_output";
  name: string;
  content: string;
}

export type TraceItem = ToolInputTrace | ToolOutputTrace;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  traces?: TraceItem[];
  statusLabel?: string;
  isStreaming?: boolean;
  error?: string;
}

export interface AuditLogEntry {
  LogID: number;
  Timestamp: string;
  SessionID: string;
  NodeExecuted: string;
  ToolName: string;
  Content: string;
}

export interface AuditLogEntry {
  LogID: number;
  Timestamp: string;
  SessionID: string;
  NodeExecuted: string;
  ToolName: string;
  Content: string;
  InputTokens?: number | null;
  OutputTokens?: number | null;
  TotalTokens?: number | null;
}