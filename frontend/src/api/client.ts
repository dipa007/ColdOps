import type { AuditLogEntry, BackendConfig } from "../types";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function getConfig(): Promise<BackendConfig> {
  const res = await fetch(`${API_BASE}/api/config`);
  if (!res.ok) throw new Error("Failed to load backend config");
  return res.json();
}

export async function adminLogin(
  username: string,
  password: string
): Promise<string> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Invalid Administrator Credentials");
  }

  const data = await res.json();
  return data.access_token as string;
}

export async function getAuditLogs(
  token: string,
  limit = 200
): Promise<AuditLogEntry[]> {
  const res = await fetch(`${API_BASE}/api/audit-logs?limit=${limit}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    throw new Error("UNAUTHORIZED");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Database Query Failed");
  }

  const data = await res.json();
  return data.logs as AuditLogEntry[];
}

export interface StreamCallbacks {
  onStatus: (label: string) => void;
  onToolInput: (name: string, args: Record<string, unknown>) => void;
  onToolOutput: (name: string, content: string) => void;
  onFinalAnswer: (content: string) => void;
  onError: (message: string) => void;
  onDone: () => void;
}

export async function streamChat(
  message: string,
  threadId: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, thread_id: threadId }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Server error (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    let eventType = "";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (!eventType || dataLines.length === 0) return;

    try {
      const payload = JSON.parse(dataLines.join("\n"));
      switch (eventType) {
        case "status":
          callbacks.onStatus(payload.label);
          break;
        case "tool_input":
          callbacks.onToolInput(payload.name, payload.args);
          break;
        case "tool_output":
          callbacks.onToolOutput(payload.name, payload.content);
          break;
        case "final_answer":
          callbacks.onFinalAnswer(payload.content);
          break;
        case "error":
          callbacks.onError(payload.message);
          break;
        case "done":
          callbacks.onDone();
          break;
      }
    } catch {
      // Ignore malformed SSE payload
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split(/\r?\n\r?\n/);
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      if (block.trim()) processBlock(block);
    }
  }

  if (buffer.trim()) {
    processBlock(buffer);
  }
}