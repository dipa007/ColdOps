import { Snowflake, ShieldCheck, Trash2, Activity } from "lucide-react";
import type { AppMode, BackendConfig } from "../types";

interface SidebarProps {
  appMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  threadId: string;
  config: BackendConfig | null;
  apiOnline: boolean | null;
  onPurgeSession: () => void;
  isStreaming: boolean;
}

export function Sidebar({
  appMode,
  onModeChange,
  threadId,
  config,
  apiOnline,
  onPurgeSession,
  isStreaming,
}: SidebarProps) {
  return (
    <aside className="w-72 shrink-0 bg-[#111622] border-r border-[#1E293B] flex flex-col justify-between p-5">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Snowflake className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-100 leading-tight">
              FDE Command Center
            </h1>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-400">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiOnline === true
                    ? "bg-emerald-400"
                    : apiOnline === false
                    ? "bg-rose-500"
                    : "bg-amber-400"
                }`}
              />
              <span>
                {apiOnline === true
                  ? "API Online"
                  : apiOnline === false
                  ? "API Offline"
                  : "Connecting..."}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Mode */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            System Mode
          </p>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onModeChange("dispatch")}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                appMode === "dispatch"
                  ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                  : "text-slate-300 hover:bg-slate-800/70 border border-transparent"
              }`}
            >
              <Snowflake className="h-4 w-4" />
              Dispatch Console
            </button>

            <button
              type="button"
              onClick={() => onModeChange("audit")}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                appMode === "audit"
                  ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                  : "text-slate-300 hover:bg-slate-800/70 border border-transparent"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Security &amp; Audit Logs
            </button>
          </div>
        </div>

        {/* Session Metadata */}
        <div className="border-t border-[#1E293B] pt-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span>Session Token</span>
            <code className="px-1.5 py-0.5 rounded bg-[#1E293B] text-[#38BDF8]">
              {threadId.slice(0, 8)}...
            </code>
          </div>

          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-1">
              <Activity className="h-3.5 w-3.5" />
              Reasoner
            </span>
            <code className="px-1.5 py-0.5 rounded bg-[#1E293B] text-[#38BDF8]">
              {config?.agent_llm ?? "..."}
            </code>
          </div>

          <div className="flex items-center justify-between text-slate-400">
            <span>Embeddings</span>
            <code className="px-1.5 py-0.5 rounded bg-[#1E293B] text-[#38BDF8]">
              {config?.embeddings_model ?? "..."}
            </code>
          </div>
        </div>
      </div>

      {/* Purge Session Button */}
      <div className="border-t border-[#1E293B] pt-4">
        <button
          type="button"
          onClick={onPurgeSession}
          disabled={isStreaming}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40 text-slate-300 border border-[#1E293B] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Purge Dispatch Workspace Session
        </button>
      </div>
    </aside>
  );
}