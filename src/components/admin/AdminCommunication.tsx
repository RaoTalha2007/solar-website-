import React, { useState, useEffect } from "react";
import { 
  MessageSquare, Settings, FileText, Send, Play, RefreshCw, Trash2, 
  CheckCircle2, AlertTriangle, Clock, BarChart3, Plus, Edit, ShieldCheck, 
  Zap, Calendar, HelpCircle, Activity, Mail, Phone, Database
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CommTemplate {
  id: string;
  name: string;
  type: "email" | "whatsapp" | "sms";
  subject?: string;
  body: string;
  created_at: string;
}

interface WorkflowCondition {
  field: string;
  operator: "equals" | "contains" | "greater_than" | "less_than";
  value: string;
}

interface WorkflowAction {
  id: string;
  type: "email" | "whatsapp" | "sms";
  templateId?: string;
  recipient?: string; // empty means dynamic
  subject?: string;
  body?: string;
}

interface Workflow {
  id: string;
  name: string;
  trigger: "lead_created" | "quotation_approved" | "payment_received" | "low_stock" | "leave_approved" | "project_completed" | "ticket_created";
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  active: boolean;
  created_at: string;
}

interface QueueItem {
  id: string;
  type: "email" | "whatsapp" | "sms";
  recipient: string;
  subject?: string;
  body: string;
  status: "pending" | "processing" | "completed" | "failed";
  attempts: number;
  maxAttempts: number;
  scheduledFor: string;
  error?: string;
  created_at: string;
}

interface CommLog {
  id: string;
  type: "email" | "whatsapp" | "sms";
  recipient: string;
  subject?: string;
  body: string;
  status: "sent" | "failed";
  provider: string;
  error?: string;
  timestamp: string;
  latency?: number;
}

interface SchedulerJob {
  id: string;
  name: string;
  description: string;
  type: "daily" | "weekly" | "monthly";
  targetModule: string;
  lastRun?: string;
  nextRun?: string;
  active: boolean;
}

interface CommStats {
  totalSent: number;
  emailDelivered: number;
  emailFailed: number;
  whatsappDelivered: number;
  whatsappFailed: number;
  queuedJobs: number;
  queuedFailedJobs: number;
  workflowCount: number;
  activeWorkflowCount: number;
  templateCount: number;
  chartData: { date: string; email: number; whatsapp: number; failed: number }[];
}

export default function AdminCommunication() {
  const [activeSubTab, setActiveSubTab] = useState<"dashboard" | "workflows" | "templates" | "queue" | "scheduler" | "logs">("dashboard");
  const [stats, setStats] = useState<CommStats | null>(null);
  const [templates, setTemplates] = useState<CommTemplate[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [scheduler, setScheduler] = useState<SchedulerJob[]>([]);
  const [logs, setLogs] = useState<CommLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals / Editors state
  const [editingTemplate, setEditingTemplate] = useState<Partial<CommTemplate> | null>(null);
  const [editingWorkflow, setEditingWorkflow] = useState<Partial<Workflow> | null>(null);
  const [simulationContext, setSimulationContext] = useState<Record<string, string>>({});
  const [simulatingWorkflowId, setSimulatingWorkflowId] = useState<string | null>(null);
  
  // Notification Banner
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const triggerNotification = (text: string, type: "success" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const headers = { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` };
      
      const [resStats, resTpl, resWf, resQ, resSch, resLogs] = await Promise.all([
        fetch("/api/communication/stats", { headers }),
        fetch("/api/communication/templates", { headers }),
        fetch("/api/communication/workflows", { headers }),
        fetch("/api/communication/queue", { headers }),
        fetch("/api/communication/scheduler", { headers }),
        fetch("/api/communication/logs", { headers })
      ]);

      if (resStats.ok) setStats(await resStats.json());
      if (resTpl.ok) setTemplates(await resTpl.json());
      if (resWf.ok) setWorkflows(await resWf.json());
      if (resQ.ok) setQueue(await resQ.json());
      if (resSch.ok) setScheduler(await resSch.json());
      if (resLogs.ok) setLogs(await resLogs.json());

    } catch (err: any) {
      console.error("Failed to fetch communication data:", err);
      triggerNotification("Failed to synchronize with server", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [activeSubTab]);

  // Templates CRUD
  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate || !editingTemplate.name || !editingTemplate.type || !editingTemplate.body) {
      triggerNotification("Please fill in all template requirements.", "error");
      return;
    }

    try {
      const res = await fetch("/api/communication/templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("bsec_token")}`
        },
        body: JSON.stringify(editingTemplate)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save template.");
      }

      triggerNotification(`Template '${editingTemplate.name}' saved successfully!`);
      setEditingTemplate(null);
      fetchAllData();
    } catch (err: any) {
      triggerNotification(err.message, "error");
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this communication template?")) return;
    try {
      const res = await fetch(`/api/communication/templates/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` }
      });
      if (res.ok) {
        triggerNotification("Template removed successfully.");
        fetchAllData();
      }
    } catch (err: any) {
      triggerNotification("Delete failed", "error");
    }
  };

  // Workflows CRUD
  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkflow || !editingWorkflow.name || !editingWorkflow.trigger) {
      triggerNotification("Please fill in workflow name and core trigger.", "error");
      return;
    }

    try {
      const res = await fetch("/api/communication/workflows", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("bsec_token")}`
        },
        body: JSON.stringify(editingWorkflow)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save workflow.");
      }

      triggerNotification(`Workflow '${editingWorkflow.name}' updated!`);
      setEditingWorkflow(null);
      fetchAllData();
    } catch (err: any) {
      triggerNotification(err.message, "error");
    }
  };

  const handleDeleteWorkflow = async (id: string) => {
    if (!window.confirm("Delete this automated campaign workflow?")) return;
    try {
      const res = await fetch(`/api/communication/workflows/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` }
      });
      if (res.ok) {
        triggerNotification("Workflow deleted.");
        fetchAllData();
      }
    } catch (err: any) {
      triggerNotification("Delete failed", "error");
    }
  };

  // Workflow Trigger Simulation
  const handleSimulateWorkflow = async (id: string) => {
    try {
      const res = await fetch(`/api/communication/workflows/${id}/trigger`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("bsec_token")}`
        },
        body: JSON.stringify(simulationContext)
      });

      if (res.ok) {
        const data = await res.json();
        triggerNotification(data.message || "Workflow simulated successfully!");
        setSimulatingWorkflowId(null);
        setSimulationContext({});
        fetchAllData();
      } else {
        const err = await res.json();
        throw new Error(err.error || "Trigger simulation failed.");
      }
    } catch (err: any) {
      triggerNotification(err.message, "error");
    }
  };

  // Queue Controls
  const handleRetryQueueItem = async (id: string) => {
    try {
      const res = await fetch(`/api/communication/queue/${id}/retry`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` }
      });
      if (res.ok) {
        triggerNotification("Re-dispatched item to real-time sender.");
        fetchAllData();
      }
    } catch (err: any) {
      triggerNotification("Retry failed", "error");
    }
  };

  const handleDeleteQueueItem = async (id: string) => {
    try {
      const res = await fetch(`/api/communication/queue/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` }
      });
      if (res.ok) {
        triggerNotification("Queue record deleted.");
        fetchAllData();
      }
    } catch (err: any) {
      triggerNotification("Delete failed", "error");
    }
  };

  // Scheduler Controls
  const handleToggleSchedulerJob = async (id: string) => {
    try {
      const res = await fetch(`/api/communication/scheduler/${id}/toggle`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` }
      });
      if (res.ok) {
        triggerNotification("Scheduler state synced.");
        fetchAllData();
      }
    } catch (err: any) {
      triggerNotification("Toggle failed", "error");
    }
  };

  const handleRunSchedulerJobNow = async (id: string) => {
    try {
      const res = await fetch(`/api/communication/scheduler/${id}/run`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` }
      });
      if (res.ok) {
        const data = await res.json();
        triggerNotification(data.message);
        fetchAllData();
      }
    } catch (err: any) {
      triggerNotification("Forced run failed", "error");
    }
  };

  // Clear Audit Logs
  const handleClearLogs = async () => {
    if (!window.confirm("Flush all historic delivery audits? This is non-reversible.")) return;
    try {
      const res = await fetch("/api/communication/logs/clear", {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${localStorage.getItem("bsec_token")}` }
      });
      if (res.ok) {
        triggerNotification("Logs cleared.");
        fetchAllData();
      }
    } catch (err: any) {
      triggerNotification("Clear failed", "error");
    }
  };

  const totalLogsCount = stats?.totalSent || 0;
  const emailSuccess = stats?.emailDelivered || 0;
  const emailFailed = stats?.emailFailed || 0;
  const whatsappSuccess = stats?.whatsappDelivered || 0;
  const whatsappFailed = stats?.whatsappFailed || 0;

  const emailRate = emailSuccess + emailFailed > 0 
    ? Math.round((emailSuccess / (emailSuccess + emailFailed)) * 100) 
    : 100;
  const whatsappRate = whatsappSuccess + whatsappFailed > 0 
    ? Math.round((whatsappSuccess / (whatsappSuccess + whatsappFailed)) * 100) 
    : 100;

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

      {/* CORE CONTROL NAVBAR */}
      <div className="bg-white border-2 border-brand-navy p-4 shadow-sm flex flex-wrap gap-2 justify-between items-center">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "dashboard", label: "Overview", icon: BarChart3 },
            { id: "workflows", label: "Automated Workflows", icon: Zap },
            { id: "templates", label: "Templates", icon: FileText },
            { id: "queue", label: "Realtime Queue", icon: Clock },
            { id: "scheduler", label: "Scheduler Jobs", icon: Calendar },
            { id: "logs", label: "Delivery Audits", icon: Activity },
          ].map((sub) => {
            const Icon = sub.icon;
            const active = activeSubTab === sub.id;
            return (
              <button
                key={sub.id}
                onClick={() => setActiveSubTab(sub.id as any)}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all cursor-pointer ${
                  active 
                    ? "bg-brand-navy text-white border-brand-navy" 
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-brand-navy"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {sub.label}
              </button>
            );
          })}
        </div>
        
        <button 
          onClick={fetchAllData}
          className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Sync State
        </button>
      </div>

      {loading && !stats && (
        <div className="bg-white border-2 border-slate-200 p-12 text-center text-slate-500 font-mono text-xs uppercase tracking-widest animate-pulse flex flex-col items-center justify-center gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-brand-orange" />
          Federal Telemetry Syncing...
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. TELEMETRY & ANALYTICS DASHBOARD */}
      {/* ========================================================= */}
      {activeSubTab === "dashboard" && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-1 relative overflow-hidden">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">Total Dispatched Messages</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{stats.totalSent}</h2>
              <div className="absolute right-3 bottom-3 text-slate-100"><Mail className="w-16 h-16 shrink-0" /></div>
            </div>
            
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-1 relative">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">SMTP Gateway Health</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{emailRate}%</h2>
              <div className="text-[10px] font-mono text-slate-500 mt-2 flex justify-between">
                <span className="text-emerald-600">DELIVERED: {emailSuccess}</span>
                <span className="text-rose-600">FAILED: {emailFailed}</span>
              </div>
            </div>

            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-1 relative">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">WhatsApp Meta Health</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{whatsappRate}%</h2>
              <div className="text-[10px] font-mono text-slate-500 mt-2 flex justify-between">
                <span className="text-emerald-600">DELIVERED: {whatsappSuccess}</span>
                <span className="text-rose-600">FAILED: {whatsappFailed}</span>
              </div>
            </div>

            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-1 relative">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase block">Realtime Queue Backlog</span>
              <h2 className="text-3xl font-black text-brand-navy font-mono">{stats.queuedJobs}</h2>
              <div className="text-[10px] font-mono text-slate-500 mt-2 flex justify-between">
                <span className="text-amber-600">PENDING QUEUE: {stats.queuedJobs}</span>
                <span className="text-rose-600">FAILOUT: {stats.queuedFailedJobs}</span>
              </div>
            </div>
          </div>

          {/* Core visual integrations footprint */}
          <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
            <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider flex items-center gap-2 border-b pb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Active Transceiver Gateways Status
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              <div className="p-4 border rounded bg-slate-50 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-700 uppercase flex items-center gap-1.5"><Mail className="w-4 h-4 text-brand-orange" /> Nodemailer SMTP</span>
                  <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded uppercase">Connected</span>
                </div>
                <div className="space-y-1 text-slate-500 text-[11px]">
                  <div>SMTP Provider: Standard SMTP Gateway Handler</div>
                  <div>Security Handshake: SSL/TLS Connection Enabled</div>
                </div>
              </div>

              <div className="p-4 border rounded bg-slate-50 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-700 uppercase flex items-center gap-1.5"><Phone className="w-4 h-4 text-emerald-600" /> Meta Cloud WhatsApp</span>
                  <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded uppercase">Connected</span>
                </div>
                <div className="space-y-1 text-slate-500 text-[11px]">
                  <div>Meta API Version: Graph API v18.0</div>
                  <div>Template Status: Approved for Solar Client Billing</div>
                </div>
              </div>
            </div>
          </div>

          {/* Mini-Audit History Trail */}
          <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
            <h3 className="font-black text-xs text-brand-navy uppercase tracking-wider border-b pb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-orange" /> Real-time Delivery Audits & Latency Telemetry
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px] border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50 text-slate-600 uppercase">
                    <th className="p-2.5 font-bold">Timestamp</th>
                    <th className="p-2.5 font-bold">Type</th>
                    <th className="p-2.5 font-bold">Recipient</th>
                    <th className="p-2.5 font-bold">Subject / Action</th>
                    <th className="p-2.5 font-bold">Delivery Provider</th>
                    <th className="p-2.5 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 5).map((log) => (
                    <tr key={log.id} className="border-b hover:bg-slate-50">
                      <td className="p-2.5">{new Date(log.timestamp).toLocaleTimeString()}</td>
                      <td className="p-2.5">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          log.type === "email" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"
                        }`}>{log.type}</span>
                      </td>
                      <td className="p-2.5 font-bold text-slate-800">{log.recipient}</td>
                      <td className="p-2.5 max-w-xs truncate">{log.subject || log.body}</td>
                      <td className="p-2.5 text-slate-500">{log.provider}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded font-black uppercase text-[9px] ${
                          log.status === "sent" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                        }`}>{log.status}</span>
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 uppercase">No historic audits logged.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. AUTOMATED WORKFLOWS BUILDER */}
      {/* ========================================================= */}
      {activeSubTab === "workflows" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-slate-100 border border-slate-300 p-4">
            <div>
              <h3 className="font-bold text-slate-800 text-sm uppercase">Active Communication & Automation Workflows</h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Define conditions, select templates, and automate triggers instantly.</p>
            </div>
            <button
              onClick={() => setEditingWorkflow({
                name: "New Automated Workflow",
                trigger: "lead_created",
                active: true,
                conditions: [],
                actions: [{ id: "act-1", type: "email", subject: "", body: "" }]
              })}
              className="px-4 py-2 bg-brand-navy hover:bg-brand-navy/90 text-white font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" /> Construct Workflow
            </button>
          </div>

          {editingWorkflow && (
            <form onSubmit={handleSaveWorkflow} className="bg-white border-2 border-brand-orange p-6 shadow-lg space-y-4">
              <h4 className="font-black text-xs text-brand-orange uppercase tracking-wider border-b pb-2">
                Workflow Architect Form
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 font-mono uppercase block">Workflow Campaign Name</label>
                  <input
                    type="text"
                    required
                    value={editingWorkflow.name || ""}
                    onChange={(e) => setEditingWorkflow({ ...editingWorkflow, name: e.target.value })}
                    className="w-full p-2 border text-xs bg-slate-50"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 font-mono uppercase block">Core System Trigger Action</label>
                  <select
                    value={editingWorkflow.trigger}
                    onChange={(e) => setEditingWorkflow({ ...editingWorkflow, trigger: e.target.value as any })}
                    className="w-full p-2 border text-xs bg-slate-50 font-mono"
                  >
                    <option value="lead_created">Customer Sizing Inquiry Created (lead_created)</option>
                    <option value="quotation_approved">Commercial Proposal Digitally Signed (quotation_approved)</option>
                    <option value="payment_received">Client Accounts Receivable Payment Cleared (payment_received)</option>
                    <option value="leave_approved">Employee Sabbatical Leaves Certified (leave_approved)</option>
                    <option value="project_completed">Field Solar Panel Deployment Completed (project_completed)</option>
                  </select>
                </div>
              </div>

              {/* Conditions Row */}
              <div className="p-4 border rounded bg-slate-50 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-slate-600 font-mono font-bold uppercase block">Conditional Rules Guards</span>
                  <button
                    type="button"
                    onClick={() => {
                      const conds = editingWorkflow.conditions || [];
                      setEditingWorkflow({
                        ...editingWorkflow,
                        conditions: [...conds, { field: "amount", operator: "equals", value: "0" }]
                      });
                    }}
                    className="text-[10px] text-brand-orange hover:underline font-mono font-bold uppercase flex items-center gap-1"
                  >
                    + Add Conditional Guard Rule
                  </button>
                </div>
                {editingWorkflow.conditions?.map((cond, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Field Name (e.g. amount)"
                      value={cond.field}
                      onChange={(e) => {
                        const copy = [...(editingWorkflow.conditions || [])];
                        copy[idx].field = e.target.value;
                        setEditingWorkflow({ ...editingWorkflow, conditions: copy });
                      }}
                      className="p-1.5 border text-xs bg-white font-mono flex-1"
                    />
                    <select
                      value={cond.operator}
                      onChange={(e) => {
                        const copy = [...(editingWorkflow.conditions || [])];
                        copy[idx].operator = e.target.value as any;
                        setEditingWorkflow({ ...editingWorkflow, conditions: copy });
                      }}
                      className="p-1.5 border text-xs bg-white font-mono shrink-0"
                    >
                      <option value="equals">Equals</option>
                      <option value="contains">Contains</option>
                      <option value="greater_than">Greater Than</option>
                      <option value="less_than">Less Than</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Value"
                      value={cond.value}
                      onChange={(e) => {
                        const copy = [...(editingWorkflow.conditions || [])];
                        copy[idx].value = e.target.value;
                        setEditingWorkflow({ ...editingWorkflow, conditions: copy });
                      }}
                      className="p-1.5 border text-xs bg-white font-mono flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const copy = editingWorkflow.conditions?.filter((_, cIdx) => cIdx !== idx) || [];
                        setEditingWorkflow({ ...editingWorkflow, conditions: copy });
                      }}
                      className="text-rose-600 p-1 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Actions builder */}
              <div className="p-4 border rounded bg-slate-50 space-y-3">
                <span className="text-[10px] text-slate-600 font-mono font-bold uppercase block">Trigger Actions Chain</span>
                {editingWorkflow.actions?.map((act, idx) => (
                  <div key={act.id} className="p-3 border bg-white rounded space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-400 font-mono uppercase block">Action Dispatch Channel</label>
                        <select
                          value={act.type}
                          onChange={(e) => {
                            const copy = [...(editingWorkflow.actions || [])];
                            copy[idx].type = e.target.value as any;
                            setEditingWorkflow({ ...editingWorkflow, actions: copy });
                          }}
                          className="w-full p-1.5 border text-xs font-mono"
                        >
                          <option value="email">SMTP Outbound Transactional Email</option>
                          <option value="whatsapp">WhatsApp Cloud API Transceiver</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-400 font-mono uppercase block">Target Template (Optional)</label>
                        <select
                          value={act.templateId || ""}
                          onChange={(e) => {
                            const copy = [...(editingWorkflow.actions || [])];
                            copy[idx].templateId = e.target.value || undefined;
                            
                            // Pre-fill body from template if selected
                            const selectedTpl = templates.find(t => t.id === e.target.value);
                            if (selectedTpl) {
                              copy[idx].body = selectedTpl.body;
                              copy[idx].subject = selectedTpl.subject || "";
                            }

                            setEditingWorkflow({ ...editingWorkflow, actions: copy });
                          }}
                          className="w-full p-1.5 border text-xs font-mono"
                        >
                          <option value="">No Template (Write Custom Body below)</option>
                          {templates.filter(t => t.type === act.type).map(t => (
                            <option key={t.id} value={t.id}>{t.name} ({t.type})</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-400 font-mono uppercase block">Static Destination Recipient (Optional)</label>
                        <input
                          type="text"
                          placeholder="Empty for Dynamic Trigger context recipient"
                          value={act.recipient || ""}
                          onChange={(e) => {
                            const copy = [...(editingWorkflow.actions || [])];
                            copy[idx].recipient = e.target.value;
                            setEditingWorkflow({ ...editingWorkflow, actions: copy });
                          }}
                          className="w-full p-1.5 border text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {act.type === "email" && (
                        <div className="space-y-1">
                          <label className="text-[9px] text-slate-400 font-mono uppercase block">Subject line</label>
                          <input
                            type="text"
                            placeholder="e.g. Bsecure Sizing Confirmation"
                            value={act.subject || ""}
                            onChange={(e) => {
                              const copy = [...(editingWorkflow.actions || [])];
                              copy[idx].subject = e.target.value;
                              setEditingWorkflow({ ...editingWorkflow, actions: copy });
                            }}
                            className="w-full p-1.5 border text-xs"
                          />
                        </div>
                      )}
                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-400 font-mono uppercase block">Action Message Body</label>
                        <textarea
                          rows={3}
                          placeholder="Supports placeholders: {{ customerName }}, {{ amount }}, {{ invoiceNumber }} etc."
                          value={act.body || ""}
                          onChange={(e) => {
                            const copy = [...(editingWorkflow.actions || [])];
                            copy[idx].body = e.target.value;
                            setEditingWorkflow({ ...editingWorkflow, actions: copy });
                          }}
                          className="w-full p-1.5 border text-xs font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingWorkflow(null)}
                  className="px-4 py-2 border bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-orange hover:bg-brand-orange/90 text-white font-bold text-xs uppercase cursor-pointer"
                >
                  Save & Validate Workflow
                </button>
              </div>
            </form>
          )}

          {/* Workflows High-density overview cards */}
          <div className="grid grid-cols-1 gap-4">
            {workflows.map((wf) => (
              <div key={wf.id} className={`bg-white border-2 p-5 shadow-sm space-y-4 ${
                wf.active ? "border-brand-navy" : "border-slate-200"
              }`}>
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${wf.active ? "bg-emerald-500" : "bg-slate-300"}`} />
                      <h4 className="font-black text-sm text-slate-800 uppercase tracking-tight">{wf.name}</h4>
                    </div>
                    <span className="text-[10px] font-mono bg-slate-100 border text-slate-500 px-2 py-0.5 rounded mt-1.5 inline-block uppercase">
                      TRIGGER: {wf.trigger}
                    </span>
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setSimulatingWorkflowId(wf.id);
                        setSimulationContext({});
                      }}
                      className="p-1.5 bg-slate-100 border text-slate-700 font-mono text-[10px] hover:bg-slate-200 flex items-center gap-1 cursor-pointer uppercase"
                    >
                      <Play className="w-3 h-3 shrink-0" /> Run Simulation
                    </button>
                    <button
                      onClick={() => setEditingWorkflow(wf)}
                      className="p-1.5 border text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteWorkflow(wf.id)}
                      className="p-1.5 border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Workflow Simulation form */}
                {simulatingWorkflowId === wf.id && (
                  <div className="p-4 border border-brand-orange bg-amber-50/50 space-y-3 font-mono text-xs">
                    <div className="font-bold uppercase text-brand-orange">Bespoke Simulation Sandbox</div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[9px] text-slate-500 uppercase block font-bold mb-1">Customer Name</label>
                        <input
                          type="text"
                          placeholder="Khurram Shahzad"
                          value={simulationContext.customerName || ""}
                          onChange={(e) => setSimulationContext({ ...simulationContext, customerName: e.target.value })}
                          className="w-full p-1 border text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-500 uppercase block font-bold mb-1">Customer Email</label>
                        <input
                          type="text"
                          placeholder="client@bsecure.com.pk"
                          value={simulationContext.customerEmail || ""}
                          onChange={(e) => setSimulationContext({ ...simulationContext, customerEmail: e.target.value })}
                          className="w-full p-1 border text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-500 uppercase block font-bold mb-1">Customer Phone</label>
                        <input
                          type="text"
                          placeholder="03001234567"
                          value={simulationContext.customerPhone || ""}
                          onChange={(e) => setSimulationContext({ ...simulationContext, customerPhone: e.target.value })}
                          className="w-full p-1 border text-xs bg-white"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setSimulatingWorkflowId(null)}
                        className="px-3 py-1 bg-white border text-[10px] font-bold uppercase"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSimulateWorkflow(wf.id)}
                        className="px-3 py-1 bg-brand-orange text-white text-[10px] font-bold uppercase"
                      >
                        Launch Simulation Outbound
                      </button>
                    </div>
                  </div>
                )}

                {/* Conditions Overview */}
                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-slate-500 uppercase font-bold">Rule Set Guards</div>
                  <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                    {wf.conditions?.map((c, i) => (
                      <span key={i} className="bg-slate-100 text-slate-700 border px-2 py-0.5 rounded">
                        IF {c.field} {c.operator.replace("_", " ")} "{c.value}"
                      </span>
                    ))}
                    {(!wf.conditions || wf.conditions.length === 0) && (
                      <span className="text-slate-400 uppercase italic">Unconditional (Always Executes)</span>
                    )}
                  </div>
                </div>

                {/* Actions overview */}
                <div className="space-y-2 font-mono text-xs">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Actions Array Chain</div>
                  <div className="space-y-2">
                    {wf.actions.map((act) => (
                      <div key={act.id} className="p-2.5 bg-slate-50 border rounded flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2">
                          {act.type === "email" ? <Mail className="w-4 h-4 text-brand-orange" /> : <Phone className="w-4 h-4 text-emerald-600" />}
                          <div>
                            <span className="font-bold uppercase text-slate-700">{act.type} dispatch</span>
                            {act.templateId && <span className="text-slate-400"> via template id {act.templateId}</span>}
                          </div>
                        </div>
                        <span className="text-slate-500 font-mono italic text-[10px]">
                          Target: {act.recipient || "Trigger Dynamic Context Recipient"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. TRANSACTIONAL TEMPLATES EDITOR */}
      {/* ========================================================= */}
      {activeSubTab === "templates" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-slate-100 border border-slate-300 p-4">
            <div>
              <h3 className="font-bold text-slate-800 text-sm uppercase">Commercial Outbound Message Templates</h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Hydrate dynamic database content with system-wide context variables.</p>
            </div>
            <button
              onClick={() => setEditingTemplate({
                name: "New Transactional Template",
                type: "email",
                subject: "Default Subject Line",
                body: "Dear {{ customerName }},\n\nProvide transaction content."
              })}
              className="px-4 py-2 bg-brand-navy hover:bg-brand-navy/90 text-white font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" /> Craft Template
            </button>
          </div>

          {editingTemplate && (
            <form onSubmit={handleSaveTemplate} className="bg-white border-2 border-brand-orange p-6 shadow-lg space-y-4 font-mono text-xs">
              <h4 className="font-black text-xs text-brand-orange uppercase tracking-wider border-b pb-2">
                Template Editor form
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase block">Template Unique Name</label>
                  <input
                    type="text"
                    required
                    value={editingTemplate.name || ""}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                    className="w-full p-2 border bg-slate-50"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase block">Channel Medium</label>
                  <select
                    value={editingTemplate.type}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, type: e.target.value as any })}
                    className="w-full p-2 border bg-slate-50"
                  >
                    <option value="email">Standard Email (SMTP Transactional)</option>
                    <option value="whatsapp">WhatsApp Message</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase block">Variables Sandbox Quick Reference</label>
                  <div className="p-2 border rounded bg-slate-100 text-[9px] text-slate-600 select-all leading-tight">
                    {"{{ customerName }} | {{ amount }} | {{ invoiceNumber }} | {{ quotationNumber }} | {{ leaveStatus }}"}
                  </div>
                </div>
              </div>

              {editingTemplate.type === "email" && (
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase block">Email Subject line</label>
                  <input
                    type="text"
                    placeholder="e.g. Sizing inquiry confirmation from Bsecure"
                    value={editingTemplate.subject || ""}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, subject: e.target.value })}
                    className="w-full p-2 border bg-slate-50 font-sans"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase block">Template Core Message Body</label>
                <textarea
                  required
                  rows={8}
                  placeholder="Insert markdown or raw pre-formatted email templates. Supports bracket fields like {{ customerName }}."
                  value={editingTemplate.body || ""}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, body: e.target.value })}
                  className="w-full p-2 border bg-slate-50"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTemplate(null)}
                  className="px-4 py-2 border bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-orange hover:bg-brand-orange/90 text-white font-bold uppercase cursor-pointer"
                >
                  Commit Template
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tpl) => (
              <div key={tpl.id} className="bg-white border-2 border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-start border-b pb-2">
                  <div>
                    <h4 className="font-black text-sm text-brand-navy uppercase tracking-tight">{tpl.name}</h4>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase inline-block mt-1 ${
                      tpl.type === "email" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"
                    }`}>{tpl.type}</span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditingTemplate(tpl)}
                      className="p-1 hover:bg-slate-100 text-slate-600 border rounded"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteTemplate(tpl.id)}
                      className="p-1 hover:bg-rose-50 text-rose-600 border border-rose-100 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1 font-mono text-[11px] text-slate-600 leading-relaxed">
                  {tpl.type === "email" && (
                    <div><strong className="text-slate-800 font-bold uppercase text-[10px]">Subject:</strong> {tpl.subject}</div>
                  )}
                  <div className="whitespace-pre-wrap bg-slate-50 p-2.5 border rounded border-slate-100 mt-2 max-h-48 overflow-y-auto">
                    {tpl.body}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. REALTIME DISPATCH QUEUE */}
      {/* ========================================================= */}
      {activeSubTab === "queue" && (
        <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <div>
              <h3 className="font-bold text-slate-800 text-sm uppercase">Outbound Real-time Communication queue Backlog</h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Inspect, purge, or manually retry pending SMTP and WhatsApp dispatches.</p>
            </div>
            <div className="text-[10px] font-mono bg-slate-100 text-slate-600 border px-3 py-1.5 uppercase rounded font-bold">
              Total Queue Depth: {queue.length}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b bg-slate-50 text-slate-600 uppercase text-[11px]">
                  <th className="p-3 font-bold">Recipient</th>
                  <th className="p-3 font-bold">Channel</th>
                  <th className="p-3 font-bold">Subject / Content Preview</th>
                  <th className="p-3 font-bold">Attempts</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((item) => (
                  <tr key={item.id} className="border-b hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-800">{item.recipient}</td>
                    <td className="p-3">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        item.type === "email" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"
                      }`}>{item.type}</span>
                    </td>
                    <td className="p-3 max-w-sm">
                      <div className="truncate font-bold text-slate-700">{item.subject || "No Subject"}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">{item.body}</div>
                      {item.error && (
                        <div className="text-[9px] text-rose-600 font-bold bg-rose-50 border border-rose-100 p-1 rounded mt-1 whitespace-pre-line leading-normal">
                          {item.error}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-slate-500">{item.attempts} / {item.maxAttempts}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded font-black text-[9px] uppercase ${
                        item.status === "completed" ? "bg-emerald-100 text-emerald-800" :
                        item.status === "failed" ? "bg-rose-100 text-rose-800" :
                        item.status === "processing" ? "bg-blue-100 text-blue-800 animate-pulse" :
                        "bg-amber-100 text-amber-800"
                      }`}>{item.status}</span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        {(item.status === "failed" || item.status === "pending") && (
                          <button
                            onClick={() => handleRetryQueueItem(item.id)}
                            className="p-1 hover:bg-slate-200 border rounded text-slate-700 flex items-center gap-1 cursor-pointer"
                            title="Retry Delivery"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteQueueItem(item.id)}
                          className="p-1 hover:bg-rose-100 border border-rose-200 rounded text-rose-600 cursor-pointer"
                          title="Purge Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {queue.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-slate-400 uppercase font-bold tracking-widest bg-slate-50">
                      Real-time queue empty. Waiting for business triggers...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. DATABASE CRON SCHEDULER JOBS */}
      {/* ========================================================= */}
      {activeSubTab === "scheduler" && (
        <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-800 text-sm uppercase">Periodic Scheduler Cron Daemons</h3>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">Simulate, inspect, or toggle automated system sweep processes (Warranty, Receivable collection checks, stock level controls).</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {scheduler.map((job) => (
              <div key={job.id} className={`p-5 border-2 rounded shadow-sm space-y-4 flex flex-col justify-between ${
                job.active ? "border-brand-navy" : "border-slate-200 bg-slate-50"
              }`}>
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase border ${
                      job.type === "daily" ? "bg-teal-50 border-teal-200 text-teal-700" :
                      job.type === "weekly" ? "bg-indigo-50 border-indigo-200 text-indigo-700" :
                      "bg-violet-50 border-violet-200 text-violet-700"
                    }`}>{job.type} sweep</span>
                    
                    <button
                      onClick={() => handleToggleSchedulerJob(job.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer border ${
                        job.active 
                          ? "bg-emerald-100 border-emerald-300 text-emerald-800 hover:bg-emerald-200" 
                          : "bg-slate-200 border-slate-300 text-slate-500 hover:bg-slate-300"
                      }`}
                    >
                      {job.active ? "Enabled" : "Disabled"}
                    </button>
                  </div>

                  <h4 className="font-black text-xs text-brand-navy uppercase tracking-wider">{job.name}</h4>
                  <p className="text-[11px] text-slate-500 font-sans leading-relaxed">{job.description}</p>
                </div>

                <div className="space-y-3 font-mono text-[10px] border-t pt-3">
                  <div className="flex justify-between">
                    <span className="text-slate-400">TARGET INSTANCE:</span>
                    <span className="font-bold text-slate-700">{job.targetModule}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">LAST SYNCED RUN:</span>
                    <span className="font-bold text-slate-700">{job.lastRun ? new Date(job.lastRun).toLocaleTimeString() : "STANDBY ACTIVE"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">NEXT DUE RUN:</span>
                    <span className="font-bold text-slate-700">{job.nextRun ? new Date(job.nextRun).toLocaleTimeString() : "AUTO"}</span>
                  </div>

                  <button
                    onClick={() => handleRunSchedulerJobNow(job.id)}
                    className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 border text-slate-700 font-black text-center text-[10px] uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3 h-3 text-brand-orange" /> Force Execution Sweep
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. Historic AUDIT REGISTRY LOGS */}
      {/* ========================================================= */}
      {activeSubTab === "logs" && (
        <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <div>
              <h3 className="font-bold text-slate-800 text-sm uppercase">Historic Dispatch Telemetry & Audits Registry</h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">High-density visual records of all automated transmissions, API handshakes, and transport latency logs.</p>
            </div>
            <button
              onClick={handleClearLogs}
              className="px-3 py-1.5 border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-rose-600 shrink-0" /> Flush Audits Log
            </button>
          </div>

          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b bg-slate-50 text-slate-600 uppercase text-[11px] sticky top-0">
                  <th className="p-3 font-bold">Execution Timestamp</th>
                  <th className="p-3 font-bold">Type</th>
                  <th className="p-3 font-bold">Recipient</th>
                  <th className="p-3 font-bold">Message Content Preview</th>
                  <th className="p-3 font-bold">Delivery Provider</th>
                  <th className="p-3 font-bold">Status / Latency</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b hover:bg-slate-50">
                    <td className="p-3 text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="p-3">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        log.type === "email" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"
                      }`}>{log.type}</span>
                    </td>
                    <td className="p-3 font-bold text-slate-800">{log.recipient}</td>
                    <td className="p-3 max-w-sm">
                      <div className="font-bold text-slate-700">{log.subject || "No Subject"}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 whitespace-pre-wrap leading-relaxed">{log.body}</div>
                      {log.error && (
                        <div className="text-[9px] text-rose-600 font-bold bg-rose-50 border border-rose-100 p-1.5 rounded mt-1.5">
                          Error Code: {log.error}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-slate-500">{log.provider}</td>
                    <td className="p-3 space-y-1">
                      <span className={`px-2 py-0.5 rounded font-black text-[9px] uppercase block w-max ${
                        log.status === "sent" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                      }`}>{log.status}</span>
                      {log.latency && (
                        <span className="text-[10px] text-slate-400 block">Latency: {log.latency}ms</span>
                      )}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-slate-400 uppercase font-bold tracking-widest bg-slate-50">
                      No transmission records found. Waiting for system events...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
