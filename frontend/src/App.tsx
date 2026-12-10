import { useEffect, useRef, useState } from "react";
import { checkHealth, getConfig, streamChat } from "./api/client";
import { Sidebar } from "./components/Sidebar";
import { DispatchConsole } from "./components/DispatchConsole";
import { AuditLogsView } from "./components/AuditLogsView";
import type { AppMode, BackendConfig, ChatMessage } from "./types";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function App() {
  const [appMode, setAppMode] = useState<AppMode>("dispatch");
  const [threadId, setThreadId] = useState<string>(() => generateId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const [config, setConfig] = useState<BackendConfig | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    checkHealth().then(setApiOnline);
    getConfig()
      .then(setConfig)
      .catch(() => {});
  }, []);

  const handlePurgeSession = () => {
    abortRef.current?.abort();
    setMessages([]);
    setThreadId(generateId());
    setIsStreaming(false);
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
  };

  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: generateId(),
      role: "user",
      content: text,
    };

    const assistantId = generateId();
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      traces: [],
      statusLabel: "Initializing Core Reasoner Node...",
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const updateAssistant = (
      updater: (msg: ChatMessage) => ChatMessage
    ) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? updater(m) : m))
      );
    };

    try {
      await streamChat(
        text,
        threadId,
        {
          onStatus: (label) =>
            updateAssistant((m) => ({ ...m, statusLabel: label })),
          onToolInput: (name, args) =>
            updateAssistant((m) => ({
              ...m,
              traces: [...(m.traces ?? []), { type: "tool_input", name, args }],
            })),
          onToolOutput: (name, content) =>
            updateAssistant((m) => ({
              ...m,
              traces: [
                ...(m.traces ?? []),
                { type: "tool_output", name, content },
              ],
            })),
          onFinalAnswer: (content) =>
            updateAssistant((m) => ({
              ...m,
              content,
              statusLabel: "Incident Matrix Evaluation Complete",
            })),
          onError: (message) =>
            updateAssistant((m) => ({
              ...m,
              error: message,
              statusLabel: "Execution Error",
              isStreaming: false,
            })),
          onDone: () =>
            updateAssistant((m) => ({
              ...m,
              isStreaming: false,
              statusLabel:
                m.statusLabel === "Execution Error"
                  ? m.statusLabel
                  : "Incident Matrix Evaluation Complete",
            })),
        },
        controller.signal
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        updateAssistant((m) => ({
          ...m,
          statusLabel: "Stopped by operator",
          isStreaming: false,
        }));
      } else {
        updateAssistant((m) => ({
          ...m,
          error:
            err instanceof Error
              ? err.message
              : "Failed to connect to backend API",
          statusLabel: "Connection Error",
          isStreaming: false,
        }));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-[#0B0E14] text-[#E2E8F0]">
      <Sidebar
        appMode={appMode}
        onModeChange={setAppMode}
        threadId={threadId}
        config={config}
        apiOnline={apiOnline}
        onPurgeSession={handlePurgeSession}
        isStreaming={isStreaming}
      />

      <main className="flex-1 min-w-0 h-full overflow-hidden">
        {appMode === "dispatch" ? (
          <DispatchConsole
            messages={messages}
            isStreaming={isStreaming}
            onSendMessage={handleSendMessage}
            onStopStream={handleStopStream}
          />
        ) : (
          <AuditLogsView />
        )}
      </main>
    </div>
  );
}