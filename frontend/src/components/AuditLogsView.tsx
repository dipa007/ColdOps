import { useEffect, useState } from "react";
import {
  ShieldCheck,
  RefreshCw,
  LogOut,
  Search,
  Lock,
  Loader2,
} from "lucide-react";
import { adminLogin, getAuditLogs } from "../api/client";
import type { AuditLogEntry } from "../types";

export function AuditLogsView() {
  const [token, setToken] = useState<string | null>(() =>
    sessionStorage.getItem("fde_admin_token")
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [search, setSearch] = useState("");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  const loadLogs = async (activeToken: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const data = await getAuditLogs(activeToken);
      setLogs(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load logs";
      if (message === "UNAUTHORIZED") {
        sessionStorage.removeItem("fde_admin_token");
        setToken(null);
        setAuthError("Admin session expired. Please authenticate again.");
      } else {
        setAuthError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadLogs(token);
    }
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    try {
      const accessToken = await adminLogin(username.trim(), password);
      sessionStorage.setItem("fde_admin_token", accessToken);
      setToken(accessToken);
      setPassword("");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Invalid Administrator Credentials"
      );
      setLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("fde_admin_token");
    setToken(null);
    setLogs([]);
  };

  const filteredLogs = logs.filter((row) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      row.SessionID.toLowerCase().includes(q) ||
      row.NodeExecuted.toLowerCase().includes(q) ||
      row.ToolName.toLowerCase().includes(q) ||
      (row.Content || "").toLowerCase().includes(q)
    );
  });

  const usageStats = filteredLogs.reduce(
    (acc, row) => {
      if (row.NodeExecuted === "llm_call") {
        acc.apiCalls += 1;
        acc.inputTokens += row.InputTokens ?? 0;
        acc.outputTokens += row.OutputTokens ?? 0;
        acc.totalTokens += row.TotalTokens ?? 0;
      }
      return acc;
    },
    { apiCalls: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0 }
  );

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString();
  };

  return (
    <div className="flex flex-col h-full">
      <header className="px-6 py-4 border-b border-[#1E293B] bg-[#0B0E14] flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-sky-400" />
            Enterprise Agent Audit Trail
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Secure database inspection of FDE_VIEWS.AgentAuditLog
          </p>
        </div>

        {token && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadLogs(token)}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-[#111622] hover:bg-slate-800 border border-[#1E293B] text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        {!token ? (
          <div className="max-w-lg mx-auto mt-10 bg-[#111622] border border-[#1E293B] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Lock className="h-5 w-5 text-sky-400" />
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  Database Authorization Gate
                </h3>
                <p className="text-xs text-slate-400">
                  Enter administrative credentials (SQL_ADMIN_USER) to query
                  audit logs.
                </p>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Admin Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-[#1E293B] focus:outline-none focus:border-sky-500 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Admin Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-[#1E293B] focus:outline-none focus:border-sky-500 text-sm text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Authenticate &amp; Load Logs
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            {authError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {authError}
              </div>
            )}

            {/* LLM Usage Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-[#1E293B] bg-[#111622] p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  LLM API Calls
                </p>
                <p className="text-2xl font-bold text-sky-400 mt-1">
                  {usageStats.apiCalls.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl border border-[#1E293B] bg-[#111622] p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Total Tokens Burnt
                </p>
                <p className="text-2xl font-bold text-amber-400 mt-1">
                  {usageStats.totalTokens.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl border border-[#1E293B] bg-[#111622] p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Input Tokens
                </p>
                <p className="text-2xl font-bold text-slate-200 mt-1">
                  {usageStats.inputTokens.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl border border-[#1E293B] bg-[#111622] p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Output Tokens
                </p>
                <p className="text-2xl font-bold text-emerald-400 mt-1">
                  {usageStats.outputTokens.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by session, node, tool, or payload..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111622] border border-[#1E293B] focus:outline-none focus:border-sky-500 text-xs text-slate-200 placeholder-slate-500"
                />
              </div>
              <span className="text-xs text-slate-400">
                Showing {filteredLogs.length} of {logs.length} records
              </span>
            </div>

            {/* Table */}
            <div className="rounded-xl border border-[#1E293B] bg-[#111622] overflow-x-auto">
              {loading && logs.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                  Loading audit logs...
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400">
                  No audit logs found. Run a query in the Dispatch Console
                  first.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#1E293B]/60 text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">ID</th>
                      <th className="px-3 py-2.5 font-semibold">
                        Execution Time
                      </th>
                      <th className="px-3 py-2.5 font-semibold">
                        Session Token
                      </th>
                      <th className="px-3 py-2.5 font-semibold">Graph Node</th>
                      <th className="px-3 py-2.5 font-semibold">
                        Tool Triggered
                      </th>
                      <th className="px-3 py-2.5 font-semibold">Tokens</th>
                      <th className="px-3 py-2.5 font-semibold">
                        Raw Payload Data
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E293B]/70">
                    {filteredLogs.map((row) => {
                      const isExpanded = expandedRow === row.LogID;
                      return (
                        <tr
                          key={row.LogID}
                          onClick={() =>
                            setExpandedRow(isExpanded ? null : row.LogID)
                          }
                          className="hover:bg-slate-800/40 cursor-pointer align-top"
                        >
                          <td className="px-3 py-2.5 font-mono text-slate-400">
                            {row.LogID}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap text-slate-300">
                            {formatDate(row.Timestamp)}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-sky-300">
                            {row.SessionID.slice(0, 8)}...
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded font-mono ${
                                row.NodeExecuted === "llm_call"
                                  ? "bg-sky-500/15 text-sky-300"
                                  : "bg-slate-800 text-slate-200"
                              }`}
                            >
                              {row.NodeExecuted}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-amber-300">
                            {row.ToolName}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-300">
                            {row.TotalTokens != null ? (
                              <span className="text-amber-300">
                                {row.TotalTokens.toLocaleString()}{" "}
                                <span className="text-slate-500">
                                  ({(row.InputTokens ?? 0).toLocaleString()} in /{" "}
                                  {(row.OutputTokens ?? 0).toLocaleString()} out)
                                </span>
                              </span>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 max-w-md">
                            <pre
                              className={`font-mono text-slate-300 whitespace-pre-wrap wrap-break-word ${
                                isExpanded ? "" : "line-clamp-2"
                              }`}
                            >
                              {row.Content}
                            </pre>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Tip: Click any row to expand or collapse full payload text.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}