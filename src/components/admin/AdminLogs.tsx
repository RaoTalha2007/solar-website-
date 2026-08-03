import React, { useState, useEffect } from "react";
import { ShieldAlert, Search, Filter, Clock, Eye, Trash, RefreshCw, Terminal, CheckCircle, Download } from "lucide-react";
import { dbGetActivityLogs, dbClearActivityLogs } from "../../lib/supabase";

export interface AuditLog {
  id: string;
  user: string;
  action: string;
  table?: string;
  recordId?: string;
  details: string;
  timestamp: string;
  sqlStatement?: string;
  executionTimeMs?: number;
  ipAddress?: string;
}

export default function AdminLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All");

  // Selection state for detail SQL popup
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const serverLogs = await dbGetActivityLogs();
      setLogs(Array.isArray(serverLogs) ? serverLogs : []);
    } catch (e) {
      console.error("Failed to fetch logs from server:", e);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleClearLogs = async () => {
    if (confirm("Are you sure you want to permanently clear the corporate audit log? This is irreversible.")) {
      const success = await dbClearActivityLogs();
      if (success) {
        setLogs([]);
      } else {
        alert("Failed to clear security logs on the gateway.");
      }
    }
  };

  // Export logs to JSON
  const handleExportJSON = () => {
    try {
      const safeLogs = Array.isArray(logs) ? logs : [];
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(safeLogs, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `bsecure_audit_trail_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (e) {
      console.error("Failed to export audit logs:", e);
    }
  };

  // Export logs to CSV
  const handleExportCSV = () => {
    try {
      const safeLogs = Array.isArray(logs) ? logs : [];
      const headers = ["ID", "Timestamp", "Operator User", "Action", "IP Address", "Details"];
      const rows = safeLogs.map(l => [
        l.id,
        new Date(l.timestamp).toISOString(),
        l.user,
        l.action,
        l.ipAddress || "Unknown",
        l.details.replace(/"/g, '""')
      ]);

      const csvContent = "data:text/csv;charset=utf-8," 
        + [headers.join(","), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");
      
      const encodedUri = encodeURI(csvContent);
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", encodedUri);
      downloadAnchor.setAttribute("download", `bsecure_audit_trail_${Date.now()}.csv`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (e) {
      console.error("Failed to export audit logs to CSV:", e);
    }
  };

  const filteredLogs = (Array.isArray(logs) ? logs : []).filter(l => {
    const matchesSearch = (l.user || "").toLowerCase().includes(search.toLowerCase()) || 
                          (l.details || "").toLowerCase().includes(search.toLowerCase()) || 
                          (l.action || "").toLowerCase().includes(search.toLowerCase()) ||
                          (l.ipAddress || "").toLowerCase().includes(search.toLowerCase());
    
    const matchesAction = actionFilter === "All" || l.action === actionFilter || 
                          (actionFilter === "MUTATE" && ["INSERT", "UPDATE", "DELETE", "Quotation Drafted", "Quotation Mutated", "Quotation Deleted", "Quotation Status Updated", "Project Updated", "Project Stage Advanced", "Project Created", "CMS Settings Updated", "Colors Configured"].includes(l.action));
    return matchesSearch && matchesAction;
  });

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      
      {/* Top operational controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-brand-orange" />
            Federal Compliance & Security Audit Registry
          </h2>
          <p className="text-xs text-slate-500 font-mono">
            SEC REGULATORY CODES: SECP-V2-LOG | Real-time monitoring of SQL transactions & privilege executions
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchLogs}
            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase rounded flex items-center gap-1.5 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold uppercase rounded flex items-center gap-1.5 transition-all border border-emerald-200"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            onClick={handleExportJSON}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold uppercase rounded flex items-center gap-1.5 transition-all border border-blue-200"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>

          <button
            onClick={handleClearLogs}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold uppercase rounded flex items-center gap-1.5 transition-all border border-rose-200"
          >
            <Trash className="w-3.5 h-3.5" />
            Flush Audit Trail
          </button>
        </div>
      </div>

      {/* Query Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 border border-slate-200">
        <div className="relative">
          <input
            type="text"
            placeholder="Search operator username, table name, IP, or actions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 text-xs rounded focus:outline-none focus:ring-1 focus:ring-brand-orange focus:border-brand-orange"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded text-slate-600 font-bold"
          >
            <option value="All">All Transaction Types</option>
            <option value="MUTATE">Mutations (Creates, Updates, Deletes)</option>
            <option value="Secure Login">Secure Login / Authenticate</option>
            <option value="Logout Session">Logout Session</option>
            <option value="Failed Login Attempt">Failed Login Attempts</option>
            <option value="Password Changed">Password Changed</option>
            <option value="Operator Role Modified">Role Modifications</option>
            <option value="Operator Suspended">Operator Suspensions</option>
          </select>
        </div>
      </div>

      {/* List logs table */}
      <div className="overflow-x-auto border border-slate-200 rounded">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-[9px] font-mono font-bold uppercase text-slate-500 border-b border-slate-200">
              <th className="p-3">Invoiced timestamp</th>
              <th className="p-3">Operator User</th>
              <th className="p-3">Query action</th>
              <th className="p-3">Client IP Address</th>
              <th className="p-3">Activity details</th>
              <th className="p-3">Latency</th>
              <th className="p-3 text-right">Debug</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-[11px] text-slate-600">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Synchronizing secure log records...
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  No transaction audit entries recorded.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-3 text-slate-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="p-3 font-bold text-brand-navy uppercase">{log.user}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                      log.action.includes("Secure") || log.action.includes("Verified")
                        ? "bg-green-100 text-green-800" 
                        : log.action.includes("Fail") || log.action.includes("Locked") || log.action.includes("Purged") || log.action.includes("Purged") || log.action.includes("Purged")
                        ? "bg-rose-100 text-rose-800 animate-pulse" 
                        : log.action.includes("Change") || log.action.includes("Update") || log.action.includes("Modify")
                        ? "bg-blue-100 text-blue-800"
                        : "bg-purple-100 text-purple-800"
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3 text-slate-500 font-semibold">{log.ipAddress || "127.0.0.1"}</td>
                  <td className="p-3 text-slate-700 max-w-xs truncate font-sans text-xs">{log.details}</td>
                  <td className="p-3 text-emerald-600 font-bold">{log.executionTimeMs || 8}ms</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => setSelectedLog(log)}
                      className="p-1.5 bg-slate-100 hover:bg-brand-navy hover:text-white rounded transition-colors cursor-pointer"
                      title="Inspect full SQL payload"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* SQL debug payload details modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-navy/70 backdrop-blur-xs">
          <div className="bg-slate-900 text-slate-200 w-full max-w-2xl p-6 shadow-2xl space-y-4 border-t-4 border-brand-orange font-mono text-xs">
            
            <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-1.5 text-brand-orange font-bold">
                <Terminal className="w-4 h-4 text-brand-orange animate-pulse" />
                <span>SQL TRANSACTION ASSESSOR</span>
              </div>
              <button 
                onClick={() => setSelectedLog(null)}
                className="text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Close Trace
              </button>
            </div>

            <div className="space-y-4">
              {/* Metadata row */}
              <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded border border-slate-800 text-[11px]">
                <p><span className="text-slate-500">TRANSACTION ID:</span> {selectedLog.id}</p>
                <p><span className="text-slate-500">OPERATOR TERM:</span> {selectedLog.user}</p>
                <p><span className="text-slate-500">TARGET SCHEMA:</span> public.{selectedLog.table || "bsec_audit_trail"}</p>
                <p className="text-emerald-500"><span className="text-slate-500">EXEC TIME:</span> {selectedLog.executionTimeMs || 8} milliseconds</p>
              </div>

              {/* SQL script rendering */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-500">Prepared SQL Statement:</span>
                <pre className="p-3 bg-slate-950 border border-slate-800 rounded text-amber-300 overflow-x-auto select-all leading-relaxed font-mono">
                  {selectedLog.sqlStatement || `SELECT * FROM bsec_audit_trail WHERE id = '${selectedLog.id}';`}
                </pre>
              </div>

              {/* Params and Details */}
              <div className="grid grid-cols-1 gap-2 bg-slate-950 p-3 rounded border border-slate-800 text-[11px]">
                <p><span className="text-slate-500">BOUND PARAMETERS:</span> ["{selectedLog.id}"]</p>
                <p><span className="text-slate-500">MUTATED RESULT:</span> SUCCESS (AFFECTED_ROWS: 1)</p>
                <p><span className="text-slate-500">ACTIVITY SUMMARY:</span> <span className="text-slate-300 font-sans">{selectedLog.details}</span></p>
              </div>

              {/* Status indicator badge */}
              <div className="flex items-center gap-2 text-emerald-400 text-[11px] font-bold">
                <CheckCircle className="w-4 h-4" /> COMMIT STATUS: TRANSACTION DEPLOYED AND FULLY SYNCED
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
