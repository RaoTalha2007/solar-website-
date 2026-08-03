import React, { useState } from "react";
import { 
  Users, Search, Filter, ClipboardList, Phone, FileSpreadsheet, 
  Trash, ArrowRight, Clock, MapPin, ChevronLeft, ChevronRight, UserPlus,
  Package, X, Calendar, Info
} from "lucide-react";
import { Lead, Product, Warehouse, StockReservation } from "../../types";
import { 
  dbGetProducts, dbGetWarehouses, dbGetReservations, 
  dbCreateReservation, dbCancelReservation, dbGetWarehouseLocations 
} from "../../lib/supabase";

interface AdminLeadsProps {
  leads: Lead[];
  onUpdateLeadSLA: (id: string, field: "slaCallStatus" | "slaSiteVisitStatus", value: string) => void;
  onUpdateFullLead?: (lead: Lead) => void;
  onConvertToQuotation?: (lead: Lead) => void;
  onDeleteLead?: (id: string) => void;
}

export default function AdminLeads({
  leads = [],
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

  // Stock Reservation states
  const [selectedLeadForReservation, setSelectedLeadForReservation] = useState<Lead | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allWarehouses, setAllWarehouses] = useState<Warehouse[]>([]);
  const [allReservations, setAllReservations] = useState<StockReservation[]>([]);
  const [allLocations, setAllLocations] = useState<any[]>([]);
  const [loadingResData, setLoadingResData] = useState(false);

  const [resProductId, setResProductId] = useState("");
  const [resWarehouseId, setResWarehouseId] = useState("");
  const [resQty, setResQty] = useState(1);
  const [resNotes, setResNotes] = useState("");
  const [resExpiryDate, setResExpiryDate] = useState("");
  const [resError, setResError] = useState<string | null>(null);
  const [resSuccess, setResSuccess] = useState<string | null>(null);

  // Handle SLA Update
  const handleSLAStatusChange = (leadId: string, field: "slaCallStatus" | "slaSiteVisitStatus", val: string) => {
    onUpdateLeadSLA(leadId, field, val);
  };

  const openReservationModal = async (lead: Lead) => {
    setSelectedLeadForReservation(lead);
    setResError(null);
    setResSuccess(null);
    setLoadingResData(true);
    try {
      const [prods, whs, resvs, locs] = await Promise.all([
        dbGetProducts(),
        dbGetWarehouses(),
        dbGetReservations(),
        dbGetWarehouseLocations()
      ]);
      setAllProducts(prods);
      setAllWarehouses(whs);
      setAllReservations(resvs);
      setAllLocations(locs);
      
      // Auto-select first product and warehouse if available
      if (prods.length > 0) setResProductId(prods[0].id);
      if (whs.length > 0) setResWarehouseId(whs[0].id);
      
      // Default expiry date (14 days from now)
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + 14);
      setResExpiryDate(expiry.toISOString().split("T")[0]);
      
      // Reset qty and notes
      setResQty(1);
      setResNotes("");
    } catch (err) {
      console.error("Failed to load reservation modal data", err);
      setResError("Failed to fetch products or warehouses.");
    } finally {
      setLoadingResData(false);
    }
  };

  const getAvailableStock = () => {
    const totalMapped = allLocations
      .filter((l: any) => l.warehouseId === resWarehouseId && l.productId === resProductId)
      .reduce((sum: number, l: any) => sum + (l.qty || 0), 0);

    const activeRes = allReservations
      .filter((r: any) => r.warehouseId === resWarehouseId && r.productId === resProductId && r.status === "Active")
      .reduce((sum: number, r: any) => sum + (r.qty || 0), 0);

    return {
      total: totalMapped,
      reserved: activeRes,
      available: Math.max(0, totalMapped - activeRes)
    };
  };

  const handleCreateReservationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeadForReservation) return;
    setResError(null);
    setResSuccess(null);
    
    const { available } = getAvailableStock();
    if (resQty > available) {
      setResError(`Insufficient unreserved stock. Requested: ${resQty}, Available: ${available}`);
      return;
    }

    try {
      const payload = {
        productId: resProductId,
        warehouseId: resWarehouseId,
        qty: Number(resQty),
        reservedFor: `Lead ${selectedLeadForReservation.quotationNo} (${selectedLeadForReservation.name})`,
        notes: resNotes,
        expires_at: resExpiryDate ? new Date(resExpiryDate).toISOString() : undefined
      };
      
      const newRes = await dbCreateReservation(payload);
      if (newRes && newRes.id) {
        setResSuccess("Reservation created successfully!");
        // Refresh reservations and locations list
        const [resvs, locs] = await Promise.all([
          dbGetReservations(),
          dbGetWarehouseLocations()
        ]);
        setAllReservations(resvs);
        setAllLocations(locs);
        setResQty(1);
        setResNotes("");
      } else {
        setResError("Failed to create reservation. Check parameters.");
      }
    } catch (err: any) {
      setResError(err.message || "Failed to save reservation.");
    }
  };

  const handleCancelReservation = async (id: string) => {
    setResError(null);
    setResSuccess(null);
    try {
      const success = await dbCancelReservation(id);
      if (success) {
        setResSuccess("Reservation cancelled successfully.");
        // Refresh reservations and locations
        const [resvs, locs] = await Promise.all([
          dbGetReservations(),
          dbGetWarehouseLocations()
        ]);
        setAllReservations(resvs);
        setAllLocations(locs);
      } else {
        setResError("Could not cancel reservation.");
      }
    } catch (err: any) {
      setResError(err.message || "Failed to cancel reservation.");
    }
  };

  const leadReservations = allReservations.filter((r: any) => 
    selectedLeadForReservation && 
    (r.reservedFor.includes(selectedLeadForReservation.quotationNo) || 
     r.reservedFor.includes(selectedLeadForReservation.name))
  );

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
    const safeLeads = Array.isArray(leads) ? leads : [];
    const headers = ["Quotation No", "Customer Name", "Phone", "Email", "Monthly Bill (PKR)", "Sizing Sough", "Call SLA", "Visit SLA", "Assigned Employee", "Status", "Date Captured"];
    const csvRows = [headers.join(",")];

    safeLeads.forEach(l => {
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
  const safeLeads = Array.isArray(leads) ? leads : [];
  const filteredLeads = safeLeads.filter(l => {
    const matchesSearch = (l.name || "").toLowerCase().includes(query.toLowerCase()) || 
                          (l.phone || "").includes(query) || 
                          (l.quotationNo || "").toLowerCase().includes(query.toLowerCase());
    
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
                        <button
                          onClick={() => openReservationModal(lead)}
                          className="px-2 py-1 bg-slate-850 hover:bg-slate-900 text-slate-800 hover:text-white text-[9px] font-bold uppercase rounded flex items-center gap-1 cursor-pointer border border-slate-300 hover:border-slate-800"
                          title="Manage inventory stock reservation for this lead"
                        >
                          <Package className="w-3 h-3 text-brand-orange" /> Reserve
                        </button>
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

      {/* ---------------- STOCK RESERVATION MODAL ---------------- */}
      {selectedLeadForReservation && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in text-slate-800">
          <div className="bg-white border-2 border-brand-navy w-full max-w-2xl shadow-xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-brand-navy text-white p-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-brand-orange" />
                <div>
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-brand-orange">CRM Stock Reservation Manager</h3>
                  <p className="text-[10px] text-slate-300 font-sans mt-0.5">Reserve physical equipment for: {selectedLeadForReservation.name} ({selectedLeadForReservation.quotationNo})</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedLeadForReservation(null)}
                className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {loadingResData ? (
                <div className="p-12 text-center text-slate-500 font-mono text-xs">
                  Loading catalog inventory specs and current active reservations...
                </div>
              ) : (
                <>
                  {resError && (
                    <div className="bg-rose-50 text-rose-700 p-3 border border-rose-200 text-xs font-mono font-bold">
                      ⚠️ ERROR: {resError}
                    </div>
                  )}
                  {resSuccess && (
                    <div className="bg-emerald-50 text-emerald-700 p-3 border border-emerald-200 text-xs font-mono font-bold">
                      ✅ SUCCESS: {resSuccess}
                    </div>
                  )}

                  {/* Create Reservation Section */}
                  <form onSubmit={handleCreateReservationSubmit} className="bg-slate-50 p-4 border border-slate-200 rounded space-y-4">
                    <h4 className="text-[10px] font-bold uppercase text-brand-navy border-b border-slate-200 pb-1.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-brand-orange" />
                      Issue New Stock Reservation Allocation
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Product Selection */}
                      <div className="space-y-1 bg-white p-2 border border-slate-200 rounded">
                        <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Inventory Product Item</label>
                        <select
                          value={resProductId}
                          onChange={(e) => setResProductId(e.target.value)}
                          className="w-full bg-white px-2 py-1.5 border border-slate-300 text-xs rounded font-medium text-slate-700"
                          required
                        >
                          <option value="">Select Product</option>
                          {allProducts.map(p => (
                            <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                          ))}
                        </select>
                      </div>

                      {/* Warehouse Selection */}
                      <div className="space-y-1 bg-white p-2 border border-slate-200 rounded">
                        <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Source Warehouse</label>
                        <select
                          value={resWarehouseId}
                          onChange={(e) => setResWarehouseId(e.target.value)}
                          className="w-full bg-white px-2 py-1.5 border border-slate-300 text-xs rounded font-medium text-slate-700"
                          required
                        >
                          <option value="">Select Warehouse</option>
                          {allWarehouses.map(w => (
                            <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Stock Availability display */}
                    {resProductId && resWarehouseId && (
                      <div className="bg-white p-3 border border-slate-200 rounded flex flex-col sm:flex-row gap-2 justify-between sm:items-center font-mono text-[10px]">
                        <span className="text-slate-500 uppercase font-bold">Current Warehouse Footprint:</span>
                        <div className="space-y-1 sm:space-y-0 sm:space-x-4">
                          <span className="text-slate-600 block sm:inline">Total Stock: <b className="text-brand-navy">{getAvailableStock().total}</b></span>
                          <span className="text-amber-600 block sm:inline font-bold">Active Reservations: <b className="text-amber-700">{getAvailableStock().reserved}</b></span>
                          <span className={`px-1.5 py-0.5 rounded font-bold inline-block ${getAvailableStock().available > 0 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>
                            Unreserved Available: {getAvailableStock().available}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Qty */}
                      <div className="space-y-1 bg-white p-2 border border-slate-200 rounded">
                        <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Reserved Allocation Qty</label>
                        <input
                          type="number"
                          min={1}
                          value={resQty}
                          onChange={(e) => setResQty(Number(e.target.value))}
                          className="w-full bg-white px-2 py-1.5 border border-slate-300 text-xs rounded font-mono"
                          required
                        />
                      </div>

                      {/* Expiry */}
                      <div className="space-y-1 bg-white p-2 border border-slate-200 rounded">
                        <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Reservation Expiry Date</label>
                        <input
                          type="date"
                          value={resExpiryDate}
                          onChange={(e) => setResExpiryDate(e.target.value)}
                          className="w-full bg-white px-2 py-1.5 border border-slate-300 text-xs rounded font-mono"
                          required
                        />
                      </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-1 bg-white p-2 border border-slate-200 rounded">
                      <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Reservation Purpose / Notes</label>
                      <input
                        type="text"
                        placeholder="e.g. Reserving panels for solar contract design"
                        value={resNotes}
                        onChange={(e) => setResNotes(e.target.value)}
                        className="w-full bg-white px-2 py-1.5 border border-slate-300 text-xs rounded"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={getAvailableStock().available <= 0}
                      className="w-full py-2.5 bg-brand-navy hover:bg-brand-navy-light disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer transition-colors"
                    >
                      Lock Stock Reservation Allocation
                    </button>
                  </form>

                  {/* Active Reservations for this lead */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-bold uppercase text-brand-navy border-b border-slate-200 pb-1.5 flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 text-brand-orange" />
                      Active Reservations Log for {selectedLeadForReservation.name}
                    </h4>

                    {leadReservations.length === 0 ? (
                      <p className="text-[11px] text-slate-400 font-mono italic text-center py-4 bg-slate-50 border border-slate-100">
                        No active stock allocations currently reserved under this customer profile.
                      </p>
                    ) : (
                      <div className="border border-slate-200 rounded overflow-hidden">
                        <table className="w-full text-[10px] text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-100 font-mono font-bold uppercase text-slate-500 border-b border-slate-200">
                              <th className="p-2.5">ID</th>
                              <th className="p-2.5">Product</th>
                              <th className="p-2.5">Warehouse</th>
                              <th className="p-2.5">Qty</th>
                              <th className="p-2.5">Status</th>
                              <th className="p-2.5">Expires</th>
                              <th className="p-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono">
                            {leadReservations.map((r: any) => (
                              <tr key={r.id} className="hover:bg-slate-50/50">
                                <td className="p-2.5 font-bold text-brand-navy">{r.id}</td>
                                <td className="p-2.5 font-sans font-bold text-slate-700">{r.productName}</td>
                                <td className="p-2.5 font-sans text-slate-600">{r.warehouseName}</td>
                                <td className="p-2.5 font-bold text-slate-900">{r.qty}</td>
                                <td className="p-2.5">
                                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${r.status === "Active" ? "bg-amber-50 text-amber-700 border border-amber-200" : r.status === "Fulfilled" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500"}`}>
                                    {r.status}
                                  </span>
                                </td>
                                <td className="p-2.5 text-slate-500">{r.expires_at.split("T")[0]}</td>
                                <td className="p-2.5 text-right">
                                  {r.status === "Active" && (
                                    <button
                                      type="button"
                                      onClick={() => handleCancelReservation(r.id)}
                                      className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[9px] font-bold uppercase rounded cursor-pointer border border-rose-200"
                                    >
                                      Cancel
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 text-right">
              <button
                type="button"
                onClick={() => setSelectedLeadForReservation(null)}
                className="px-4 py-2 border-2 border-brand-navy hover:bg-slate-100 text-brand-navy text-xs font-bold uppercase tracking-wider rounded cursor-pointer"
              >
                Close Manager
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
