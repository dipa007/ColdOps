import { useState } from "react";
import { ChevronDown, ChevronRight, Zap, Terminal } from "lucide-react";
import type { TraceItem } from "../types";

interface TraceAccordionProps {
  traces: TraceItem[];
}

function SingleTrace({ trace }: { trace: TraceItem }) {
  const [open, setOpen] = useState(false);
  const isInput = trace.type === "tool_input";

  return (
    <div className="rounded-md border border-[#1E293B] bg-[#0B0E14]/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3 py-2 text-xs text-slate-300 hover:bg-slate-800/50 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 font-medium">
          {isInput ? (
            <Zap className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          )}
          <span>
            {isInput ? "Generated Input" : "Raw Output"}:{" "}
            <code className="px-1.5 py-0.5 rounded bg-[#1E293B] text-[#38BDF8]">
              {trace.name}
            </code>
          </span>
        </span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="border-t border-[#1E293B] p-3 overflow-x-auto max-h-64 overflow-y-auto">
          <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap wrap-break-word">
            {isInput
              ? JSON.stringify(trace.args, null, 2)
              : trace.content}
          </pre>
        </div>
      )}
    </div>
  );
}

export function TraceAccordion({ traces }: TraceAccordionProps) {
  if (!traces.length) return null;

  return (
    <div className="space-y-1.5 mb-3">
      {traces.map((trace, idx) => (
        <SingleTrace key={`${trace.type}-${trace.name}-${idx}`} trace={trace} />
      ))}
    </div>
  );
}