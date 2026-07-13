import React, { useState, useEffect } from "react";
import { ShieldAlert, Search, Filter, Clock, Eye, Trash, RefreshCw, Terminal, CheckCircle } from "lucide-react";

export interface AuditLog {
  id: string;
  user: string;
  action: string;
  table: string;
  recordId: string;
  details: string;
  timestamp: string;
  sqlStatement?: string;
  executionTimeMs?: number;
}

export default function AdminLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All");

  // Selection state for detail SQL popup
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    const fetchLogs = () => {
      const stored = localStorage.getItem("bsec_audit_logs");
      if (stored) {
        setLogs(JSON.parse(stored));
      } else {
        // Fallback seed logs
        const seeds: AuditLog[] = [
          {
            id: "log-1",
            user: "owner_nabeel",
            action: "AUTHENTICATE",
            table: "bsec_admin_users",
            recordId: "u-1",
            details: "User 'owner_nabeel' successfully authenticated session via terminal from PECHS, Karachi.",
            timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString(), // 35m ago
            sqlStatement: "SELECT * FROM bsec_admin_users WHERE username = $1 AND password_hash = $2 LIMIT 1;",
            executionTimeMs: 12
          },
          {
            id: "log-2",
            user: "admin_areeba",
            action: "UPDATE",
            table: "bsec_bundles",
            recordId: "5kw",
            details: "Modified base price of '5kW Executive Hybrid' package to Rs. 845,000.",
            timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2h ago
            sqlStatement: "UPDATE bsec_bundles SET price = $1, labor_cost = $2 WHERE id = $3 RETURNING *;",
            executionTimeMs: 24
          },
          {
            id: "log-3",
            user: "admin_areeba",
            action: "INSERT",
            table: "bsec_products",
            recordId: "prod-4",
            details: "Imported new product catalog item 'Risen 580W MonoPERC Panel' to warehouse inventory.",
            timestamp: new Date(Date.now() - 1000 * 60 * 300).toISOString(), // 5h ago
            sqlStatement: "INSERT INTO bsec_products (id, name, price, stock, category) VALUES ($1, $2, $3, $4, $5) RETURNING *;",
            executionTimeMs: 41
          }
        ];
        localStorage.setItem("bsec_audit_logs", JSON.stringify(seeds));
        setLogs(seeds);
      }
      setLoading(false);
    };
    fetchLogs();
  }, []);

  const handleClearLogs = () => {
    if (confirm("Are you sure you want to permanently clear the corporate audit log? This is irreversible.")) {
      localStorage.setItem("bsec_audit_logs", "[]");
      setLogs([]);
    }
  };

  const filteredLogs = logs.filter(l => {
    const matchesSearch = l.user.toLowerCase().includes(search.toLowerCase()) || 
                          l.details.toLowerCase().includes(search.toLowerCase()) || 
                          l.table.toLowerCase().includes(search.toLowerCase());
    
    const matchesAction = actionFilter === "All" || l.action === actionFilter;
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

        <button
          onClick={handleClearLogs}
          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold uppercase rounded cursor-pointer"
        >
          Flush Audit Trail
        </button>
      </div>

      {/* Query Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 border border-slate-200">
        <div className="relative">
          <input
            type="text"
            placeholder="Search operator username, table name or actions..."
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
            className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded text-slate-600"
          >
            <option value="All">All Transaction Types</option>
            <option value="INSERT">INSERT (Create records)</option>
            <option value="UPDATE">UPDATE (Modify records)</option>
            <option value="DELETE">DELETE (Remove records)</option>
            <option value="AUTHENTICATE">AUTHENTICATE (Login records)</option>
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
              <th className="p-3">Target table</th>
              <th className="p-3">Activity details</th>
              <th className="p-3">Latency</th>
              <th className="p-3 text-right">Debug</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-[11px] text-slate-600">
            {filteredLogs.length === 0 ? (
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
                  <td className="p-3 font-bold text-brand-navy">{log.user}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                      log.action === "INSERT" 
                        ? "bg-green-100 text-green-800" 
                        : log.action === "UPDATE" 
                        ? "bg-blue-100 text-blue-800" 
                        : log.action === "DELETE"
                        ? "bg-rose-100 text-rose-800 animate-pulse"
                        : "bg-purple-100 text-purple-800"
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3 font-semibold text-slate-500">{log.table}</td>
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
                <p><span className="text-slate-500">TARGET SCHEMA:</span> public.{selectedLog.table}</p>
                <p className="text-emerald-500"><span className="text-slate-500">EXEC TIME:</span> {selectedLog.executionTimeMs || 8} milliseconds</p>
              </div>

              {/* SQL script rendering */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-500">Prepared SQL Statement:</span>
                <pre className="p-3 bg-slate-950 border border-slate-800 rounded text-amber-300 overflow-x-auto select-all leading-relaxed font-mono">
                  {selectedLog.sqlStatement || `SELECT * FROM ${selectedLog.table} WHERE id = '${selectedLog.recordId}';`}
                </pre>
              </div>

              {/* Params and Details */}
              <div className="grid grid-cols-1 gap-2 bg-slate-950 p-3 rounded border border-slate-800 text-[11px]">
                <p><span className="text-slate-500">BOUND PARAMETERS:</span> ["{selectedLog.recordId}"]</p>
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
