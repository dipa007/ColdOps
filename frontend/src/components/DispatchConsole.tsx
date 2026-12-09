import { useEffect, useRef, useState } from "react";
import {
  Send,
  Square,
  User,
  Bot,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
} from "lucide-react";
import type { ChatMessage } from "../types";
import { TraceAccordion } from "./TraceAccordion";
import { MarkdownView } from "./MarkdownView";

interface DispatchConsoleProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onSendMessage: (text: string) => void;
  onStopStream: () => void;
}

const QUICK_PROMPTS = [
  "Check active fleet telemetry for any cold-chain anomalies and provide the required action plan.",
  "Identify high-risk shipments with port congestion above 7.0 and check applicable SOP rules.",
  "Summarize the latest temperature breaches and verify if weather or equipment is the root cause.",
];

export function DispatchConsole({
  messages,
  isStreaming,
  onSendMessage,
  onStopStream,
}: DispatchConsoleProps) {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    onSendMessage(trimmed);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Page Header */}
      <header className="px-6 py-4 border-b border-[#1E293B] bg-[#0B0E14]">
        <h2 className="text-xl font-bold text-slate-100">
          Cold-Chain Incident Control Dashboard
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Production Data Engineering Pipeline • Real-Time Decision Optimization
          Platform
        </p>
      </header>

      {/* Chat Timeline */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto mt-10 space-y-5">
            <div className="text-center space-y-1.5">
              <h3 className="text-base font-semibold text-slate-200">
                Dispatch Reasoner Ready
              </h3>
              <p className="text-xs text-slate-400">
                Query fleet telemetry, live corridor conditions, and SOP
                compliance thresholds.
              </p>
            </div>

            <div className="grid gap-2.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  className="text-left p-3.5 rounded-lg bg-[#111622] hover:bg-slate-800/80 border border-[#1E293B] hover:border-sky-500/40 text-xs text-slate-300 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3.5 max-w-4xl ${
                msg.role === "user" ? "ml-auto flex-row-reverse" : ""
              }`}
            >
              {/* Avatar */}
              <div
                className={`h-8 w-8 rounded-lg shrink-0 flex items-center justify-center border ${
                  msg.role === "user"
                    ? "bg-sky-500/15 border-sky-500/30 text-sky-300"
                    : "bg-[#111622] border-[#1E293B] text-emerald-400"
                }`}
              >
                {msg.role === "user" ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </div>

              {/* Message Body */}
              <div
                className={`flex-1 min-w-0 rounded-xl p-4 border ${
                  msg.role === "user"
                    ? "bg-sky-500/10 border-sky-500/25 max-w-2xl"
                    : "bg-[#111622] border-[#1E293B]"
                }`}
              >
                {msg.role === "assistant" && msg.statusLabel && (
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-3 pb-2 border-b border-[#1E293B]">
                    {msg.isStreaming ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                    ) : msg.error ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                    <span>{msg.statusLabel}</span>
                  </div>
                )}

                {msg.role === "assistant" &&
                  msg.traces &&
                  msg.traces.length > 0 && (
                    <TraceAccordion traces={msg.traces} />
                  )}

                {msg.error && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 mb-2">
                    {msg.error}
                  </div>
                )}

                {msg.content &&
                  (msg.role === "user" ? (
                    <p className="text-sm text-slate-100 whitespace-pre-wrap">
                      {msg.content}
                    </p>
                  ) : (
                    <div>
                      <MarkdownView content={msg.content} />
                      {!msg.isStreaming && (
                        <div className="mt-3 pt-2 border-t border-[#1E293B] flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy report
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Chat Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="px-6 py-4 border-t border-[#1E293B] bg-[#0B0E14]"
      >
        <div className="max-w-4xl flex gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isStreaming}
            placeholder="Query fleet telemetry, corridor updates, or compliance thresholds..."
            className="flex-1 px-4 py-2.5 rounded-lg bg-[#111622] border border-[#1E293B] focus:outline-none focus:border-sky-500 text-sm text-slate-100 placeholder-slate-500 disabled:opacity-60"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStopStream}
              className="px-4 py-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-sm font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Square className="h-4 w-4" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          )}
        </div>
      </form>
    </div>
  );
}