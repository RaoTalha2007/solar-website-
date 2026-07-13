import React, { useState } from "react";
import { 
  Users, Search, Filter, ClipboardList, Phone, FileSpreadsheet, 
  Trash, ArrowRight, Clock, MapPin, ChevronLeft, ChevronRight, UserPlus 
} from "lucide-react";
import { Lead } from "../../types";

interface AdminLeadsProps {
  leads: Lead[];
  onUpdateLeadSLA: (id: string, field: "slaCallStatus" | "slaSiteVisitStatus", value: string) => void;
  onUpdateFullLead?: (lead: Lead) => void;
  onConvertToQuotation?: (lead: Lead) => void;
  onDeleteLead?: (id: string) => void;
}

export default function AdminLeads({
  leads,
  onUpdateLeadSLA,
  onUpdateFullLead,
  onConvertToQuotation,
  onDeleteLead
}: AdminLeadsProps) {
  // Search / Filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [capacityFilter, setCapacityFilter] = useState("All");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Employees lists
  const employees = ["Nabeel Qureshi", "Areeba Jamil", "Engr. Tahir Shah", "Muhammad Sameer"];

  // Handle SLA Update
  const handleSLAStatusChange = (leadId: string, field: "slaCallStatus" | "slaSiteVisitStatus", val: string) => {
    onUpdateLeadSLA(leadId, field, val);
  };

  const handleAssignEmployee = (lead: Lead, empName: string) => {
    if (onUpdateFullLead) {
      onUpdateFullLead({ ...lead, assignedEmployee: empName });
    } else {
      // Direct write fallback
      const localLeads = JSON.parse(localStorage.getItem("bsec_leads") || "[]") as Lead[];
      const idx = localLeads.findIndex(l => l.id === lead.id);
      if (idx >= 0) {
        localLeads[idx].assignedEmployee = empName;
        localStorage.setItem("bsec_leads", JSON.stringify(localLeads));
      }
    }
  };

  const handleUpdateStatus = (lead: Lead, status: string) => {
    if (onUpdateFullLead) {
      onUpdateFullLead({ ...lead, status: status as any });
    } else {
      // Direct write
      const localLeads = JSON.parse(localStorage.getItem("bsec_leads") || "[]") as Lead[];
      const idx = localLeads.findIndex(l => l.id === lead.id);
      if (idx >= 0) {
        localLeads[idx].status = status as any;
        localStorage.setItem("bsec_leads", JSON.stringify(localLeads));
      }
    }
  };

  // CSV Exporter
  const handleExportCSV = () => {
    const headers = ["Quotation No", "Customer Name", "Phone", "Email", "Monthly Bill (PKR)", "Sizing Sough", "Call SLA", "Visit SLA", "Assigned Employee", "Status", "Date Captured"];
    const csvRows = [headers.join(",")];

    leads.forEach(l => {
      const row = [
        l.quotationNo,
        `"${l.name.replace(/"/g, '""')}"`,
        l.phone,
        l.email,
        l.monthlyBill,
        `"${l.packageName}"`,
        l.slaCallStatus,
        l.slaSiteVisitStatus,
        l.assignedEmployee || "Unassigned",
        l.status || "New",
        new Date(l.timestamp).toLocaleDateString()
      ];
      csvRows.push(row.join(","));
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Bsecure_Leads_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtering
  const filteredLeads = leads.filter(l => {
    const matchesSearch = l.name.toLowerCase().includes(query.toLowerCase()) || 
                          l.phone.includes(query) || 
                          l.quotationNo.toLowerCase().includes(query.toLowerCase());
    
    const leadStatus = l.status || "New";
    const matchesStatus = statusFilter === "All" || leadStatus === statusFilter;
    const matchesCapacity = capacityFilter === "All" || l.packageId === capacityFilter;

    return matchesSearch && matchesStatus && matchesCapacity;
  });

  // Paginated chunk
  const totalPages = Math.ceil(filteredLeads.length / itemsPerPage) || 1;
  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      
      {/* Header operations row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-brand-orange" />
            Active Sales CRM Pipeline
          </h2>
          <p className="text-xs text-slate-500">
            Track solar assessment leads, measure Call/Site SLA progress, assign staff, and generate commercial offers.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-2 shadow"
        >
          <FileSpreadsheet className="w-4 h-4 text-brand-orange" /> Export CRM CSV Report
        </button>
      </div>

      {/* Query Filters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 border border-slate-200">
        <div className="relative">
          <input
            type="text"
            placeholder="Search customer, phone or quote #..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 text-xs rounded focus:outline-none focus:ring-1 focus:ring-brand-orange focus:border-brand-orange"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
          >
            <option value="All">All Pipelines Statuses</option>
            <option value="New">New Lead</option>
            <option value="Contacted">Contacted / Call Completed</option>
            <option value="Survey Scheduled">Survey Scheduled</option>
            <option value="Quoted">Quoted / Invoiced</option>
            <option value="Converted">Converted to Contract</option>
          </select>
        </div>

        <div>
          <select
            value={capacityFilter}
            onChange={(e) => { setCapacityFilter(e.target.value); setCurrentPage(1); }}
            className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
          >
            <option value="All">All Sizing Capacities</option>
            <option value="2kw">2kW Sizing</option>
            <option value="3kw">3kW Sizing</option>
            <option value="5kw">5kW Sizing</option>
          </select>
        </div>
      </div>

      {/* Table listing */}
      <div className="overflow-x-auto border border-slate-200 rounded">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-[9px] font-mono font-bold uppercase text-slate-500 border-b border-slate-200">
              <th className="p-3">Reference No</th>
              <th className="p-3">Customer Identity</th>
              <th className="p-3">Monthly Bill</th>
              <th className="p-3">Sizing Sough</th>
              <th className="p-3">Call SLA</th>
              <th className="p-3">Site SLA</th>
              <th className="p-3">Assigned Agent</th>
              <th className="p-3">Workflow State</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedLeads.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-400 font-mono">
                  No active sales leads found matching query parameters.
                </td>
              </tr>
            ) : (
              paginatedLeads.map((lead) => {
                const leadStatus = lead.status || "New";
                return (
                  <tr key={lead.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3 font-mono font-bold text-brand-navy">{lead.quotationNo}</td>
                    <td className="p-3 space-y-0.5">
                      <span className="font-bold text-slate-800 uppercase block">{lead.name}</span>
                      <span className="text-[10px] text-slate-500 block font-mono">Ph: {lead.phone}</span>
                    </td>
                    <td className="p-3 font-mono text-slate-700">Rs. {lead.monthlyBill.toLocaleString()}</td>
                    <td className="p-3 font-semibold text-slate-600">{lead.packageName}</td>
                    
                    {/* Call SLA Dropdown */}
                    <td className="p-3">
                      <select
                        value={lead.slaCallStatus}
                        onChange={(e) => handleSLAStatusChange(lead.id, "slaCallStatus", e.target.value)}
                        className={`px-2 py-1 text-[9px] font-bold rounded uppercase border ${
                          lead.slaCallStatus === "Contacted" 
                            ? "bg-green-50 text-green-700 border-green-200" 
                            : "bg-rose-50 text-rose-700 border-rose-200 font-black animate-pulse"
                        }`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Contacted">Contacted</option>
                      </select>
                    </td>

                    {/* Site SLA Dropdown */}
                    <td className="p-3">
                      <select
                        value={lead.slaSiteVisitStatus}
                        onChange={(e) => handleSLAStatusChange(lead.id, "slaSiteVisitStatus", e.target.value)}
                        className={`px-2 py-1 text-[9px] font-bold rounded uppercase border ${
                          lead.slaSiteVisitStatus === "Completed" 
                            ? "bg-green-50 text-green-700 border-green-200" 
                            : lead.slaSiteVisitStatus === "Scheduled" 
                            ? "bg-sky-50 text-sky-700 border-sky-200" 
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>

                    {/* Assign Agent Dropdown */}
                    <td className="p-3">
                      <select
                        value={lead.assignedEmployee || ""}
                        onChange={(e) => handleAssignEmployee(lead, e.target.value)}
                        className="p-1 border border-slate-200 text-[10px] bg-white rounded text-slate-600"
                      >
                        <option value="">Choose Agent</option>
                        {employees.map(emp => (
                          <option key={emp} value={emp}>{emp}</option>
                        ))}
                      </select>
                    </td>

                    {/* Workflow State */}
                    <td className="p-3">
                      <select
                        value={leadStatus}
                        onChange={(e) => handleUpdateStatus(lead, e.target.value)}
                        className={`p-1 border border-slate-200 text-[10px] font-bold uppercase rounded ${
                          leadStatus === "Converted" 
                            ? "bg-green-50 text-green-700" 
                            : leadStatus === "New" 
                            ? "bg-rose-50 text-rose-700" 
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Survey Scheduled">Survey Scheduled</option>
                        <option value="Quoted">Quoted</option>
                        <option value="Converted">Converted</option>
                        <option value="Lost">Lost</option>
                      </select>
                    </td>

                    {/* Actions */}
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {onConvertToQuotation && leadStatus !== "Converted" && (
                          <button
                            onClick={() => onConvertToQuotation(lead)}
                            className="px-2 py-1 bg-brand-orange hover:bg-brand-orange-hover text-white text-[9px] font-bold uppercase rounded flex items-center gap-1 cursor-pointer"
                            title="Generate commercial contract offer"
                          >
                            Quote <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {onDeleteLead && (
                          <button
                            onClick={() => onDeleteLead(lead.id)}
                            className="p-1 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 text-slate-400 rounded cursor-pointer"
                            title="Purge CRM item"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination component */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <span className="font-mono text-slate-500">
          Showing <b>{paginatedLeads.length}</b> of <b>{filteredLeads.length}</b> records sorted by newest
        </span>

        <div className="inline-flex items-center gap-1">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-1.5 border border-slate-200 rounded disabled:opacity-30 cursor-pointer text-slate-600 hover:bg-slate-50"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-mono font-bold px-3">Page {currentPage} of {totalPages}</span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-1.5 border border-slate-200 rounded disabled:opacity-30 cursor-pointer text-slate-600 hover:bg-slate-50"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
