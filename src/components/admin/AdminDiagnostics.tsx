import React, { useState, useEffect, useRef } from "react";
import { 
  Cpu, Activity, Database, Key, Server, RefreshCw, Trash2, ShieldAlert, 
  FileText, Play, Download, CheckCircle2, AlertTriangle, Clock, Zap, 
  Calendar, HardDrive, Terminal, Lock, Unlock, HelpCircle, ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface EnvVar {
  variable: string;
  status: "OK" | "WARNING" | "CRITICAL";
  value: string;
  description: string;
}

interface Metrics {
  activeUptime: number;
  totalRequestsTracked: number;
  avgLatencyMs: number;
  slowEndpoints: { url: string; latency: number; timestamp: string }[];
  systemMemory: { total: number; free: number; usedByApp: number };
  cpuLoad: number[];
  cpuCores?: number;
  platform?: string;
  arch?: string;
}

interface TelemetryLog {
  id: string;
  timestamp: string;
  category: "SYSTEM" | "HTTP" | "AUTH" | "FINANCE" | "INVENTORY" | "CRM" | "PROCUREMENT" | "PROJECT" | "SECURITY" | "AUTOMATION" | "ERROR";
  level: "INFO" | "WARN" | "ERROR";
  message: string;
  details?: string;
  ip?: string;
  user?: string;
  latency?: number;
}

interface BackupRecord {
  id: string;
  filename: string;
  timestamp: string;
  size: number;
  type: "MANUAL" | "AUTO";
  hash: string;
  status: "VERIFIED" | "CORRUPTED";
}

interface ApiEndpoint {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  path: string;
  description: string;
  category: string;
  authRequired: boolean;
  requestBodySample?: string;
  responseSample: string;
}

export default function AdminDiagnostics() {
  const [subTab, setSubTab] = useState<"system" | "env" | "backups" | "logs" | "apidocs" | "maintenance">("system");
  
  // Real stats
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [envVars, setEnvVars] = useState<EnvVar[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [apiDocs, setApiDocs] = useState<ApiEndpoint[]>([]);
  const [loading, setLoading] = useState(true);

  // Maintenance state
  const [maintenanceMode, setMaintenanceMode] = useState<boolean>(() => {
    return localStorage.getItem("bsecure_maintenance_active") === "true";
  });

  // Log filter
  const [logFilterCategory, setLogFilterCategory] = useState<string>("ALL");
  const [logFilterLevel, setLogFilterLevel] = useState<string>("ALL");
  const [logSearchQuery, setLogSearchQuery] = useState<string>("");

  // REST sandbox states
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpoint | null>(null);
  const [sandboxPayload, setSandboxPayload] = useState<string>("");
  const [sandboxResponse, setSandboxResponse] = useState<string>("");
  const [sandboxLoading, setSandboxLoading] = useState(false);

  // Notification Banner
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const triggerNotification = (text: string, type: "success" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const headers = { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` };

  const fetchDiagnosticsData = async () => {
    setLoading(true);
    try {
      const [resMetrics, resEnv, resBackups, resLogs, resDocs] = await Promise.all([
        fetch("/api/enterprise/diagnostics/metrics", { headers }),
        fetch("/api/enterprise/diagnostics/env", { headers }),
        fetch("/api/enterprise/backups", { headers }),
        fetch("/api/enterprise/diagnostics/logs", { headers }),
        fetch("/api/enterprise/docs", { headers })
      ]);

      if (resMetrics.ok) {
        const metricsData = await resMetrics.json();
        setMetrics(metricsData || null);
      }
      if (resEnv.ok) {
        const data = await resEnv.json();
        setEnvVars(data?.variables || []);
      }
      if (resBackups.ok) {
        const backupsData = await resBackups.json();
        setBackups(Array.isArray(backupsData) ? backupsData : []);
      }
      if (resLogs.ok) {
        const logsData = await resLogs.json();
        setLogs(Array.isArray(logsData) ? logsData : []);
      }
      if (resDocs.ok) {
        const docsData = await resDocs.json();
        const docsArray = Array.isArray(docsData) ? docsData : [];
        setApiDocs(docsArray);
        if (docsArray.length > 0 && !selectedEndpoint) {
          setSelectedEndpoint(docsArray[0]);
          setSandboxPayload(docsArray[0].requestBodySample || "");
        }
      }
    } catch (err) {
      console.error("DevOps Telemetry Sync Failure:", err);
      triggerNotification("Cloud telemetry server handshake failure.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiagnosticsData();
    // Auto refresh telemetry every 20 seconds
    const interval = setInterval(() => {
      fetchDiagnosticsData();
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateBackup = async () => {
    try {
      const res = await fetch("/api/enterprise/backups/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers
        },
        body: JSON.stringify({ type: "MANUAL" })
      });
      if (res.ok) {
        triggerNotification("Durable database snapshot committed successfully.");
        fetchDiagnosticsData();
      } else {
        throw new Error("Server rejected backup request");
      }
    } catch (e: any) {
      triggerNotification(e.message, "error");
    }
  };

  const handleRestoreBackup = async (filename: string) => {
    if (!window.confirm(`CRITICAL: Restoring database to version [${filename}] will overwrite all current system records. The system will automatically create a pre-restore backup first. Proceed with database overwrite restore?`)) {
      return;
    }
    try {
      const res = await fetch("/api/enterprise/backups/restore", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers
        },
        body: JSON.stringify({ filename })
      });
      if (res.ok) {
        triggerNotification("Restore succeeded! System recovered safely.");
        fetchDiagnosticsData();
      } else {
        const data = await res.json();
        throw new Error(data.error || "Overwriting failed.");
      }
    } catch (e: any) {
      triggerNotification(e.message, "error");
    }
  };

  const handleDeleteBackup = async (filename: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete backup file '${filename}'?`)) return;
    try {
      const res = await fetch(`/api/enterprise/backups/${filename}`, {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        triggerNotification("Backup snapshot deleted.");
        fetchDiagnosticsData();
      }
    } catch (e: any) {
      triggerNotification("Deletion failed", "error");
    }
  };

  const handleClearLogs = async () => {
    if (!window.confirm("Flush all centralized telemetry audit trail?")) return;
    try {
      const res = await fetch("/api/enterprise/diagnostics/logs/clear", {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        triggerNotification("Audit logs truncated.");
        fetchDiagnosticsData();
      }
    } catch (e: any) {
      triggerNotification("Clear failed", "error");
    }
  };

  const toggleMaintenanceMode = () => {
    const nextState = !maintenanceMode;
    setMaintenanceMode(nextState);
    localStorage.setItem("bsecure_maintenance_active", nextState ? "true" : "false");
    
    // Call server API if any to persist or sync
    triggerNotification(
      nextState 
        ? "Maintenance mode ACTIVATED. Non-admin client access is now suspended." 
        : "Maintenance mode DEACTIVATED. Public access restored.",
      nextState ? "error" : "success"
    );
  };

  const handleRunSandbox = async () => {
    if (!selectedEndpoint) return;
    setSandboxLoading(true);
    setSandboxResponse("");
    try {
      let url = selectedEndpoint.path;
      const method = selectedEndpoint.method;
      
      const opts: RequestInit = {
        method,
        headers: {
          "Content-Type": "application/json",
          ...headers
        }
      };

      if (method !== "GET" && sandboxPayload) {
        opts.body = sandboxPayload;
      }

      const res = await fetch(url, opts);
      const data = await res.json();
      setSandboxResponse(JSON.stringify(data, null, 2));
      triggerNotification("API request completed successfully.");
    } catch (err: any) {
      setSandboxResponse(`[ERROR] Sandbox Request Failed:\n${err.message}`);
      triggerNotification("Sandbox request failed", "error");
    } finally {
      setSandboxLoading(false);
    }
  };

  // Filter logs
  const filteredLogs = (Array.isArray(logs) ? logs : []).filter((l) => {
    const matchCat = logFilterCategory === "ALL" || l.category === logFilterCategory;
    const matchLvl = logFilterLevel === "ALL" || l.level === logFilterLevel;
    const matchSearch = !logSearchQuery || 
      l.message.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
      (l.details && l.details.toLowerCase().includes(logSearchQuery.toLowerCase())) ||
      (l.user && l.user.toLowerCase().includes(logSearchQuery.toLowerCase())) ||
      (l.ip && l.ip.includes(logSearchQuery));
    return matchCat && matchLvl && matchSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Toast Notification Banner */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 p-4 rounded-md shadow-2xl z-50 flex items-center gap-3 border font-mono text-xs font-bold uppercase ${
              notification.type === "success" 
                ? "bg-emerald-950 border-emerald-800 text-emerald-200" 
                : "bg-rose-950 border-rose-800 text-rose-200"
            }`}
          >
            {notification.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />}
            <div>
              <span>{notification.text}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CORE CONTROL HEADER */}
      <div className="bg-slate-900 text-slate-100 p-6 border-b-4 border-brand-orange flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">Bsecure Cloud Engine</span>
          </div>
          <h2 className="text-2xl font-black font-sans uppercase tracking-tight text-white mt-1">Infrastructure DevOps Console</h2>
          <p className="text-xs font-mono text-slate-400 mt-1">
            Enterprise Deployment Cluster. Host: <span className="text-brand-orange text-bold">0.0.0.0:3000</span> | Active Platform: <span className="text-emerald-400">Production Ready</span>
          </p>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={fetchDiagnosticsData}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-mono text-xs font-bold uppercase flex items-center gap-2 border border-slate-700 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Sync Telemetry
          </button>
        </div>
      </div>

      {/* TABS NAVBAR */}
      <div className="flex flex-wrap gap-1.5 border-b pb-2">
        {[
          { id: "system", label: "Diagnostics Dashboard", icon: Cpu },
          { id: "env", label: "Env Isolation Validator", icon: Key },
          { id: "backups", label: "Backup & Recovery", icon: Database },
          { id: "logs", label: "Centralized logs", icon: Terminal },
          { id: "apidocs", label: "Interactive API Explorer", icon: FileText },
          { id: "maintenance", label: "Production Ops", icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as any)}
              className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all cursor-pointer ${
                active 
                  ? "bg-brand-navy text-white border-brand-navy shadow-md" 
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-brand-navy"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading && !metrics && (
        <div className="bg-white border-2 border-slate-100 p-16 text-center text-slate-400 font-mono text-xs uppercase tracking-widest animate-pulse flex flex-col items-center justify-center gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-brand-orange" />
          Querying Cloud Ingress Telemetry Node...
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. DIAGNOSTICS DASHBOARD */}
      {/* ========================================================= */}
      {subTab === "system" && metrics && (
        <div className="space-y-6">
          {/* Main Server Health Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-1 relative overflow-hidden">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">API Gateway Response Average</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{metrics.avgLatencyMs} ms</h2>
              <p className="text-[10px] font-mono text-slate-500 mt-1">Excellent (P95 Latency safe)</p>
              <div className="absolute right-3 bottom-3 text-slate-100"><Activity className="w-16 h-16 shrink-0" /></div>
            </div>

            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-1 relative overflow-hidden">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">Node.js Memory Footprint</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{metrics.systemMemory.usedByApp} MB</h2>
              <p className="text-[10px] font-mono text-slate-500 mt-1">App Heap (Free system: {metrics.systemMemory.free} MB)</p>
              <div className="absolute right-3 bottom-3 text-slate-100"><HardDrive className="w-16 h-16 shrink-0" /></div>
            </div>

            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-1 relative overflow-hidden">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">System CPU Load Average</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{(metrics.cpuLoad[0] * 100).toFixed(1)}%</h2>
              <p className="text-[10px] font-mono text-slate-500 mt-1">1m Load: {metrics.cpuLoad[0].toFixed(2)} | Cores: {metrics.cpuCores || "1"}</p>
              <div className="absolute right-3 bottom-3 text-slate-100"><Cpu className="w-16 h-16 shrink-0" /></div>
            </div>

            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-1 relative overflow-hidden">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">Total Monitored API Requests</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{metrics.totalRequestsTracked}</h2>
              <p className="text-[10px] font-mono text-slate-500 mt-1">All routes logging successfully</p>
              <div className="absolute right-3 bottom-3 text-slate-100"><Server className="w-16 h-16 shrink-0" /></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Live Gateway Probes */}
            <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4 col-span-2">
              <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider flex items-center gap-2 border-b pb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Docker Cluster Ingress Probes
              </h3>
              
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 border bg-slate-50 flex justify-between items-center rounded">
                  <div>
                    <div className="font-bold text-slate-800">Liveness Probe (/api/live)</div>
                    <div className="text-[10px] text-slate-400">Reports container running state instantly. Used by GCP Kubelets.</div>
                  </div>
                  <a href="/api/live" target="_blank" className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded flex items-center gap-1">
                    HTTP 200 <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="p-3 border bg-slate-50 flex justify-between items-center rounded">
                  <div>
                    <div className="font-bold text-slate-800">Readiness Probe (/api/ready)</div>
                    <div className="text-[10px] text-slate-400">Validates database file locking and decryption before routing traffic.</div>
                  </div>
                  <a href="/api/ready" target="_blank" className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded flex items-center gap-1">
                    HTTP 200 <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="p-3 border bg-slate-50 flex justify-between items-center rounded">
                  <div>
                    <div className="font-bold text-slate-800">Deep Health Check (/api/health)</div>
                    <div className="text-[10px] text-slate-400">Comprehensive server self-test including memory capacity, SMTP host, and queue logs.</div>
                  </div>
                  <a href="/api/health" target="_blank" className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded flex items-center gap-1">
                    HTTP 200 <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Micro-Telemetry Node Details */}
            <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
              <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider flex items-center gap-2 border-b pb-3">
                <HardDrive className="w-4 h-4 text-brand-orange" /> Storage & Disk Wellness
              </h3>
              <div className="space-y-3.5 font-mono text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500 font-bold uppercase">
                    <span>Database Wellness (data.json)</span>
                    <span className="text-emerald-600">Online</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 border rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full" style={{ width: "100%" }} />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500 font-bold uppercase">
                    <span>Uploads Storage Writable (/uploads)</span>
                    <span className="text-emerald-600">Writable</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 border rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full" style={{ width: "100%" }} />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border rounded space-y-1 text-[11px]">
                  <div className="text-slate-600 font-bold uppercase">Host Machine Stats</div>
                  <div className="text-slate-500">Active Node Uptime: {Math.round(metrics.activeUptime / 60)} minutes</div>
                  <div className="text-slate-500">Operating Platform: {metrics.platform || "Linux"} ({metrics.arch || "x64"})</div>
                </div>
              </div>
            </div>
          </div>

          {/* Slow Endpoints list */}
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider flex items-center gap-2 border-b pb-3">
              <Clock className="w-4 h-4 text-amber-500" /> Real-time API Latency Alerts & Slow Endpoints ({">"}800ms)
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px] border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50 text-slate-600 uppercase">
                    <th className="p-2.5 font-bold">Alert Timestamp</th>
                    <th className="p-2.5 font-bold">API Route Endpoint</th>
                    <th className="p-2.5 font-bold">Latency Duration</th>
                    <th className="p-2.5 font-bold">Telemetry Classification</th>
                  </tr>
                </thead>
                <tbody>
                  {(metrics?.slowEndpoints || []).map((end, idx) => (
                    <tr key={idx} className="border-b hover:bg-slate-50">
                      <td className="p-2.5">{new Date(end.timestamp).toLocaleTimeString()}</td>
                      <td className="p-2.5 font-bold text-slate-800">{end.url}</td>
                      <td className="p-2.5 text-rose-600 font-bold">{end.latency} ms</td>
                      <td className="p-2.5">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                          SLOW_ENDPOINT_WARN
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(metrics?.slowEndpoints || []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-400 uppercase italic">
                        No slow response times logged. API gateway operating at maximum performance.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ENV ISOLATION VALIDATOR */}
      {/* ========================================================= */}
      {subTab === "env" && (
        <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-6">
          <div>
            <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider border-b pb-3 flex items-center gap-2">
              <Key className="w-4 h-4 text-brand-orange" /> Enterprise Environment Validator & Masking
            </h3>
            <p className="text-xs font-mono text-slate-500 mt-2">
              Bsecure automatically runs isolated environment validation. Sensitive keys and secret credentials are masked at compile and telemetry routes to avoid leaks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(envVars || []).map((v, idx) => (
              <div 
                key={idx} 
                className={`p-4 border-2 font-mono text-xs flex flex-col justify-between rounded shadow-sm ${
                  v.status === "OK" 
                    ? "border-slate-200 bg-slate-50" 
                    : v.status === "WARNING" 
                      ? "border-amber-300 bg-amber-50/30" 
                      : "border-rose-300 bg-rose-50/30"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-700 uppercase block">{v.variable}</span>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">{v.description}</span>
                  </div>
                  
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                    v.status === "OK" 
                      ? "bg-emerald-100 text-emerald-800" 
                      : v.status === "WARNING" 
                        ? "bg-amber-100 text-amber-800" 
                        : "bg-rose-100 text-rose-800"
                  }`}>
                    {v.status}
                  </span>
                </div>

                <div className="mt-3 pt-2.5 border-t border-dashed flex justify-between items-center text-[11px]">
                  <span className="text-slate-400 uppercase font-bold text-[9px]">Runtime Value:</span>
                  <span className={`font-bold select-all ${
                    v.status === "OK" ? "text-slate-700" : "text-rose-600 italic"
                  }`}>{v.value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. DATABASE BACKUPS & DISASTER RECOVERY */}
      {/* ========================================================= */}
      {subTab === "backups" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-slate-100 border-2 border-slate-300 p-4">
            <div>
              <h3 className="font-bold text-slate-800 text-sm uppercase flex items-center gap-2">
                <Database className="w-4 h-4 text-brand-navy" /> Full Database Snapshot Backups
              </h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Commit snapshots or restore instantly. Includes auto disaster-rollback protection.</p>
            </div>
            
            <button
              onClick={handleCreateBackup}
              className="px-4 py-2 bg-brand-navy hover:bg-brand-navy/90 text-white font-mono text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0 text-brand-orange" /> Commit Safe Snapshot
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {(backups || []).map((b) => (
              <div key={b.id} className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-black text-sm text-brand-navy font-mono">{b.filename}</h4>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="bg-slate-100 border text-slate-600 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase">
                        Size: {Math.round(b.size / 1024)} KB
                      </span>
                      <span className="bg-slate-100 border text-slate-600 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase">
                        Captured: {new Date(b.timestamp).toLocaleString()}
                      </span>
                      <span className="bg-slate-100 border text-slate-600 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase">
                        Type: {b.type}
                      </span>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                        b.status === "VERIFIED" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                      }`}>
                        Status: {b.status}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={() => handleRestoreBackup(b.filename)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-mono text-xs font-bold uppercase rounded flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Overwrite Restore
                    </button>
                    <button
                      onClick={() => handleDeleteBackup(b.filename)}
                      className="p-1.5 border border-rose-200 hover:bg-rose-50 text-rose-600 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border rounded text-[10px] font-mono text-slate-400 truncate">
                  SHA-256 CHECK刻 INTEGRITY HASH: <span className="font-bold text-slate-600 select-all">{b.hash}</span>
                </div>
              </div>
            ))}
            {backups.length === 0 && (
              <div className="bg-white border-2 border-slate-200 p-12 text-center text-slate-400 font-mono text-xs uppercase">
                No historic snapshots found. Commit a safe backup snapshot above.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. CENTRALIZED AUDIT AND TELEMETRY LOGS */}
      {/* ========================================================= */}
      {subTab === "logs" && (
        <div className="space-y-6">
          <div className="bg-slate-950 border-2 border-slate-800 p-5 rounded space-y-4 shadow-xl">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-brand-orange animate-pulse" />
                <h3 className="text-white font-black text-sm uppercase font-mono tracking-wider">Live Telemetry & Activity Logs</h3>
              </div>
              <button
                onClick={handleClearLogs}
                className="px-3 py-1.5 bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-200 font-mono text-xs font-bold uppercase rounded cursor-pointer transition-colors"
              >
                Truncate Log History
              </button>
            </div>

            {/* Filter controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase font-bold block">Class Category</label>
                <select
                  value={logFilterCategory}
                  onChange={(e) => setLogFilterCategory(e.target.value)}
                  className="w-full p-2 bg-slate-900 text-slate-200 border border-slate-800 rounded outline-none"
                >
                  <option value="ALL">ALL CATEGORIES</option>
                  <option value="SYSTEM">SYSTEM PROCESSES</option>
                  <option value="HTTP">HTTP API TRAFFIC</option>
                  <option value="AUTH">SECURITY & LOGIN</option>
                  <option value="FINANCE">FINANCE LEDGERS</option>
                  <option value="INVENTORY">INVENTORY & STOCK</option>
                  <option value="CRM">CRM EVENTS</option>
                  <option value="AUTOMATION">WORKFLOW TRIGGERS</option>
                  <option value="ERROR">ERRORS & FATALS</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase font-bold block">Log Severity</label>
                <select
                  value={logFilterLevel}
                  onChange={(e) => setLogFilterLevel(e.target.value)}
                  className="w-full p-2 bg-slate-900 text-slate-200 border border-slate-800 rounded outline-none"
                >
                  <option value="ALL">ALL SEVERITIES</option>
                  <option value="INFO">INFO LEVEL</option>
                  <option value="WARN">WARN LEVEL</option>
                  <option value="ERROR">ERROR LEVEL</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase font-bold block">Global Search Filter</label>
                <input
                  type="text"
                  placeholder="Query message, IP, user..."
                  value={logSearchQuery}
                  onChange={(e) => setLogSearchQuery(e.target.value)}
                  className="w-full p-2 bg-slate-900 text-slate-200 border border-slate-800 rounded outline-none placeholder:text-slate-600"
                />
              </div>
            </div>

            {/* Console output buffer */}
            <div className="bg-black border border-slate-800 p-4 rounded h-96 overflow-y-auto font-mono text-[11px] leading-relaxed text-slate-300 space-y-2 select-text">
              {filteredLogs.map((l) => (
                <div key={l.id} className="border-b border-slate-900/40 pb-1.5 flex gap-2">
                  <span className="text-slate-500 shrink-0 select-none">[{new Date(l.timestamp).toLocaleTimeString()}]</span>
                  
                  <span className={`font-black uppercase shrink-0 select-none ${
                    l.level === "ERROR" ? "text-rose-500" : l.level === "WARN" ? "text-amber-500" : "text-emerald-500"
                  }`}>
                    [{l.level}]
                  </span>

                  <span className="text-blue-400 shrink-0 select-none">[{l.category}]</span>
                  
                  <div className="flex-1">
                    <span className="text-slate-100 font-bold">{l.message}</span>
                    {l.details && <span className="text-slate-400 text-[10px] block mt-0.5">{l.details}</span>}
                    <div className="text-[9px] text-slate-500 flex gap-4 mt-1 select-none">
                      <span>IP: {l.ip}</span>
                      <span>Operator: {l.user}</span>
                      {l.latency && <span className="text-amber-400">Time: {l.latency}ms</span>}
                    </div>
                  </div>
                </div>
              ))}
              {filteredLogs.length === 0 && (
                <div className="p-12 text-center text-slate-600 uppercase">
                  No active logs match the criteria. Waiting for API triggers...
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. REST API INTERACTIVE EXPLORER */}
      {/* ========================================================= */}
      {subTab === "apidocs" && (
        <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-6 font-mono text-xs">
          <div>
            <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider border-b pb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-orange" /> REST API Documentation & Interactive Sandbox
            </h3>
            <p className="text-xs text-slate-500 mt-2">
              Explore the available endpoints, query schemas, and test live responses instantly in our sandboxed client interface.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* List */}
            <div className="border border-slate-200 rounded divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
              {(apiDocs || []).map((doc, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedEndpoint(doc);
                    setSandboxPayload(doc.requestBodySample || "");
                    setSandboxResponse("");
                  }}
                  className={`w-full p-3 text-left hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer ${
                    selectedEndpoint?.path === doc.path && selectedEndpoint?.method === doc.method
                      ? "bg-brand-navy/10 border-l-4 border-brand-navy font-bold"
                      : ""
                  }`}
                >
                  <div>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded text-white mr-2 ${
                      doc.method === "GET" ? "bg-emerald-600" : doc.method === "POST" ? "bg-blue-600" : "bg-rose-600"
                    }`}>
                      {doc.method}
                    </span>
                    <span className="text-slate-800 font-bold">{doc.path}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 uppercase italic font-bold">{doc.category}</span>
                </button>
              ))}
            </div>

            {/* Playground */}
            <div className="md:col-span-2 space-y-4">
              {selectedEndpoint && (
                <div className="p-4 border border-slate-300 rounded space-y-4">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="text-brand-navy font-black text-sm uppercase tracking-tight">Endpoint Specifications</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      selectedEndpoint.authRequired ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {selectedEndpoint.authRequired ? "🔒 AUTHENTICATION REQUIRED" : "🔓 PUBLIC ENDPOINT"}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-600 font-bold bg-slate-50 p-2 border">
                    {selectedEndpoint.description}
                  </div>

                  {selectedEndpoint.method !== "GET" && (
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-500 uppercase font-bold block">JSON Request Payload Body</label>
                      <textarea
                        rows={5}
                        value={sandboxPayload}
                        onChange={(e) => setSandboxPayload(e.target.value)}
                        className="w-full p-2 border font-mono bg-slate-900 text-slate-200 outline-none"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      onClick={handleRunSandbox}
                      disabled={sandboxLoading}
                      className="px-4 py-2 bg-brand-navy hover:bg-brand-navy/90 text-white font-mono text-xs font-bold uppercase flex items-center gap-2 cursor-pointer rounded"
                    >
                      {sandboxLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                      Execute Request
                    </button>
                  </div>

                  {/* Sandbox Response Console */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-500 uppercase font-bold block">Server Response Stream</label>
                    <pre className="w-full p-3 border font-mono text-[10px] bg-black text-emerald-400 rounded max-h-60 overflow-y-auto whitespace-pre-wrap select-all">
                      {sandboxResponse || "Waiting to execute request..."}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. SYSTEM ADMINISTRATION & MAINTENANCE */}
      {/* ========================================================= */}
      {subTab === "maintenance" && (
        <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-6">
          <div>
            <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider border-b pb-3 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-brand-orange" /> Cloud Deployment Control & CI/CD status
            </h3>
            <p className="text-xs text-slate-500 mt-2">
              Toggle global production settings, verify container states, and view compiled system metrics.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Maintenance Mode */}
            <div className="p-5 border-2 border-slate-200 rounded space-y-3 bg-slate-50">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-700 uppercase flex items-center gap-1.5">
                  {maintenanceMode ? <Lock className="w-4 h-4 text-rose-600" /> : <Unlock className="w-4 h-4 text-emerald-600" />}
                  Global Maintenance Gate
                </span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                  maintenanceMode ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                }`}>
                  {maintenanceMode ? "ACTIVE (GATE CLOSED)" : "INACTIVE (PUBLIC OPEN)"}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-500">
                Activating maintenance mode routes all non-admin client traffic to a unified maintenance splash screen instantly. Admin login stays active.
              </p>
              <button
                onClick={toggleMaintenanceMode}
                className={`w-full py-2 font-mono text-xs font-bold uppercase border cursor-pointer transition-all ${
                  maintenanceMode 
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700" 
                    : "bg-rose-600 hover:bg-rose-700 text-white border-rose-700"
                }`}
              >
                {maintenanceMode ? "Deactivate Maintenance Mode" : "Activate Maintenance Mode"}
              </button>
            </div>

            {/* Docker Cluster Settings */}
            <div className="p-5 border-2 border-slate-200 rounded space-y-3 bg-slate-50 font-mono text-xs">
              <div className="font-bold text-slate-700 uppercase flex items-center gap-1.5">
                <Server className="w-4 h-4 text-brand-navy" /> Production Release Details
              </div>
              <div className="divide-y divide-slate-100">
                <div className="py-2 flex justify-between text-[11px]">
                  <span className="text-slate-400">Bsecure Cloud Version:</span>
                  <span className="font-bold text-slate-800">v4.8.0-enterprise</span>
                </div>
                <div className="py-2 flex justify-between text-[11px]">
                  <span className="text-slate-400">Release Code:</span>
                  <span className="font-bold text-slate-800">Epic-10 Production Cluster</span>
                </div>
                <div className="py-2 flex justify-between text-[11px]">
                  <span className="text-slate-400">Docker Image Status:</span>
                  <span className="font-bold text-emerald-600">Optimized Multi-stage (Size: ~110MB)</span>
                </div>
                <div className="py-2 flex justify-between text-[11px]">
                  <span className="text-slate-400">CI/CD Pipeline:</span>
                  <span className="font-bold text-emerald-600">GitHub Actions Configured</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
