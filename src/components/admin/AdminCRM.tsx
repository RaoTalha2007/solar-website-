import React, { useState, useEffect } from "react";
import { 
  Users, MapPin, Phone, Mail, Clock, Plus, Trash, 
  Layers, Settings, FileText, CheckCircle2, ChevronRight, Activity, Calendar 
} from "lucide-react";
import { Lead, Project, Quotation } from "../../types";

interface AdminCRMProps {
  leads: Lead[];
  projects: Project[];
  quotations: Quotation[];
}

interface ClientTimelineLog {
  id: string;
  leadId: string;
  date: string;
  message: string;
}

export default function AdminCRM({ leads = [], projects = [], quotations = [] }: AdminCRMProps) {
  const safeLeads = Array.isArray(leads) ? leads : [];
  const safeProjects = Array.isArray(projects) ? projects : [];
  const safeQuotations = Array.isArray(quotations) ? quotations : [];
  const [selectedClient, setSelectedClient] = useState<Lead | null>(null);
  
  // Custom timeline logs stored in localStorage
  const [timelineLogs, setTimelineLogs] = useState<ClientTimelineLog[]>([]);
  const [newLogText, setNewLogText] = useState("");

  useEffect(() => {
    // Seed timeline logs or load from local
    const stored = localStorage.getItem("bsec_crm_timeline_logs");
    if (stored) {
      setTimelineLogs(JSON.parse(stored));
    } else {
      // Default initial seed timelines
      const initialLogs: ClientTimelineLog[] = [];
      safeLeads.forEach((l) => {
        initialLogs.push(
          {
            id: `log-${l.id}-1`,
            leadId: l.id,
            date: "07-07-2026",
            message: "Phone Assessment Complete. Technical parameters logged."
          },
          {
            id: `log-${l.id}-2`,
            leadId: l.id,
            date: "08-07-2026",
            message: "Structural roof survey complete. Galvanized structure blueprints finalized."
          },
          {
            id: `log-${l.id}-3`,
            leadId: l.id,
            date: "10-07-2026",
            message: "Installation phase activated. Hardware dispatched from Korangi warehouse."
          }
        );
      });
      localStorage.setItem("bsec_crm_timeline_logs", JSON.stringify(initialLogs));
      setTimelineLogs(initialLogs);
    }
  }, [safeLeads]);

  useEffect(() => {
    // Select first lead by default if none selected
    if (safeLeads.length > 0 && !selectedClient) {
      setSelectedClient(safeLeads[0]);
    }
  }, [safeLeads, selectedClient]);

  const handleAddTimelineLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !newLogText.trim()) return;

    const todayStr = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).replace(/\//g, "-");

    const newLog: ClientTimelineLog = {
      id: "time-log-" + Date.now(),
      leadId: selectedClient.id,
      date: todayStr,
      message: newLogText
    };

    const updated = [...timelineLogs, newLog];
    setTimelineLogs(updated);
    localStorage.setItem("bsec_crm_timeline_logs", JSON.stringify(updated));
    setNewLogText("");
  };

  const handleDeleteLog = (id: string) => {
    const updated = timelineLogs.filter(t => t.id !== id);
    setTimelineLogs(updated);
    localStorage.setItem("bsec_crm_timeline_logs", JSON.stringify(updated));
  };

  if (safeLeads.length === 0) {
    return (
      <div className="bg-white border-2 border-brand-navy p-12 text-center text-slate-400 font-mono text-sm">
        No leads registered in database. Inquire on the public website to instantiate a CRM Profile.
      </div>
    );
  }

  // Related information for selected client
  const clientQuotations = safeQuotations.filter(q => q.leadId === selectedClient?.id || q.customerPhone === selectedClient?.phone);
  const clientProject = safeProjects.find(p => p.customerPhone === selectedClient?.phone || p.quotationNo === selectedClient?.quotationNo);
  const clientTimelines = timelineLogs.filter(t => t.leadId === selectedClient?.id);

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left grid grid-cols-1 lg:grid-cols-4 gap-6">
      
      {/* 1. Client Selection Sidebar List */}
      <div className="lg:col-span-1 border-r border-slate-100 pr-4 space-y-4">
        <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
          Registered Client Files
        </h3>

        <div className="space-y-1 max-h-96 overflow-y-auto">
          {safeLeads.map((lead) => (
            <button
              key={lead.id}
              onClick={() => setSelectedClient(lead)}
              className={`w-full p-2.5 text-xs text-left transition-all border rounded flex items-center justify-between cursor-pointer ${
                selectedClient?.id === lead.id 
                  ? "bg-brand-navy text-white border-brand-navy font-bold" 
                  : "bg-white text-slate-600 border-slate-200 hover:border-brand-orange hover:text-brand-orange"
              }`}
            >
              <div>
                <span className="uppercase block font-bold truncate max-w-[130px]">{lead.name}</span>
                <span className="text-[10px] opacity-75 font-mono">{lead.packageName}</span>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* 2. Client Profile Details */}
      {selectedClient && (
        <div className="lg:col-span-3 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] font-mono font-bold text-brand-orange uppercase">Active Portfolio Coordinates</span>
              <h2 className="text-xl font-black text-brand-navy uppercase">{selectedClient.name}</h2>
            </div>
            <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 uppercase">
              ID: {selectedClient.id}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Box 1: Core details */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded text-xs space-y-1.5">
              <span className="font-black text-[9px] uppercase tracking-wider text-slate-400 block">Contact Information</span>
              <p className="flex items-center gap-1.5 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> {selectedClient.phone}
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> {selectedClient.email || "no-email@bsecure.com"}
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-slate-400" /> {clientProject?.customerAddress || "PECHS, Karachi, Pakistan"}
              </p>
            </div>

            {/* Box 2: System Status */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded text-xs space-y-1.5">
              <span className="font-black text-[9px] uppercase tracking-wider text-slate-400 block">System Deployment Status</span>
              <p className="font-bold text-brand-navy">
                PACKAGE: <span className="text-slate-700">{selectedClient.packageName}</span>
              </p>
              <p className="font-bold text-brand-navy">
                CURRENT STAGE: <span className="text-slate-700 uppercase font-mono">{clientProject?.stage || "Pending Initial Assessment"}</span>
              </p>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden mt-1">
                <div 
                  className="h-full bg-brand-orange" 
                  style={{ 
                    width: clientProject?.stage === "Completed" ? "100%" : clientProject?.stage === "Testing" ? "85%" : clientProject?.stage === "Installation" ? "60%" : "30%" 
                  }}
                />
              </div>
            </div>

            {/* Box 3: Financial status */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded text-xs space-y-1.5">
              <span className="font-black text-[9px] uppercase tracking-wider text-slate-400 block">Invoicing History</span>
              {clientQuotations.length === 0 ? (
                <p className="text-slate-400 italic">No formal quotation drafted.</p>
              ) : (
                clientQuotations.map(q => (
                  <div key={q.id} className="flex justify-between items-baseline font-mono text-[11px] text-slate-600 border-b border-slate-100 pb-0.5">
                    <span>{q.quotationNo}:</span>
                    <span className="font-bold text-brand-navy">Rs. {q.totalPrice.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Interactive Chronological Milestone Timeline Logs */}
            <div className="space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
                Chronological Milestone Logs
              </h3>

              <div className="space-y-3.5 pl-3 border-l-2 border-slate-100 relative">
                {clientTimelines.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No milestones registered on this client yet.</p>
                ) : (
                  clientTimelines.map((log) => (
                    <div key={log.id} className="relative space-y-1 text-xs">
                      {/* Timeline dot */}
                      <span className="absolute -left-5 top-1.5 w-3.5 h-3.5 rounded-full bg-brand-orange border-2 border-white shadow" />
                      
                      <div className="flex justify-between items-baseline">
                        <span className="font-mono text-[10px] font-bold text-brand-navy bg-orange-50 px-1.5 py-0.5">
                          {log.date}
                        </span>
                        <button
                          onClick={() => handleDeleteLog(log.id)}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Delete Milestone log"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-slate-600 leading-relaxed font-medium">
                        {log.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Custom Milestone */}
              <form onSubmit={handleAddTimelineLog} className="pt-3 border-t border-dashed border-slate-100 flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="e.g. 12-07-2026: Roof structures mounted securely..."
                  value={newLogText}
                  onChange={(e) => setNewLogText(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 text-xs rounded focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3 bg-brand-navy hover:bg-brand-navy/90 text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer shrink-0"
                >
                  Log Event
                </button>
              </form>
            </div>

            {/* Site Photos & Structural blueprints box */}
            <div className="space-y-4 bg-slate-50 p-4 border border-slate-200 rounded">
              <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
                Engineering Drawings & Surveys
              </h3>

              <div className="space-y-3 text-xs">
                {/* Simulated site photos */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-28 bg-slate-200 border relative group overflow-hidden">
                    <img 
                      src="https://images.unsplash.com/photo-1509391366360-2e959784a276?w=200&auto=format&fit=crop&q=60" 
                      alt="Site Photo Roof" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-1 left-1 bg-brand-navy/70 text-white font-mono text-[9px] px-1 font-bold">ROOF SITE PHOTO</span>
                  </div>
                  <div className="h-28 bg-slate-200 border relative group overflow-hidden">
                    <img 
                      src="https://images.unsplash.com/photo-1620027131802-aa40237dd53c?w=200&auto=format&fit=crop&q=60" 
                      alt="Site Photo DB" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-1 left-1 bg-brand-navy/70 text-white font-mono text-[9px] px-1 font-bold">DB BREAKER SURVEY</span>
                  </div>
                </div>

                <div className="space-y-1 bg-white p-2.5 border font-mono text-[10px] text-slate-500 leading-relaxed">
                  <span className="font-bold text-brand-navy uppercase block">Surveyor Log Parameters</span>
                  <p>Roof Azimuth: 180° South facing optimal</p>
                  <p>Roof Area Measured: 480 Sq. Ft</p>
                  <p>Mounting Material Code: L-Angle Iron Galvanized HDG</p>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}
      
    </div>
  );
}
