import React from "react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell,
  BarChart,
  Bar,
  Legend
} from "recharts";
import { 
  TrendingUp, Users, DollarSign, Package, Clock, ShieldAlert,
  ArrowUpRight, AlertCircle, Phone, ArrowDownRight, ClipboardList, Briefcase 
} from "lucide-react";
import { Product, SolarBundle, Lead, Quotation, Project } from "../../types";

interface AdminOverviewProps {
  products: Product[];
  bundles: SolarBundle[];
  leads: Lead[];
  quotations: Quotation[];
  projects: Project[];
  setTab: (tab: any) => void;
}

export default function AdminOverview({
  products,
  bundles,
  leads,
  quotations,
  projects,
  setTab
}: AdminOverviewProps) {
  const safeLeads = Array.isArray(leads) ? leads : [];
  const safeProducts = Array.isArray(products) ? products : [];
  const safeBundles = Array.isArray(bundles) ? bundles : [];
  const safeQuotations = Array.isArray(quotations) ? quotations : [];
  const safeProjects = Array.isArray(projects) ? projects : [];

  // 1. Calculate Core Dashboard Metrics
  const totalRevenue = safeQuotations
    .filter(q => q.status === "Approved")
    .reduce((sum, q) => sum + q.totalPrice, 0);

  const pendingLeadsCount = safeLeads.filter(l => l.status === "New" || l.status === "Contacted" || !l.status).length;
  const ongoingProjectsCount = safeProjects.filter(p => p.stage !== "Completed").length;
  const completedProjectsCount = safeProjects.filter(p => p.stage === "Completed").length;

  const totalLeadConversion = safeLeads.length > 0 
    ? Math.round((safeLeads.filter(l => l.status === "Converted" || safeProjects.some(p => p.customerPhone === l.phone)).length / safeLeads.length) * 100)
    : 78;

  // 2. Mock Chart Data for Monthly Performance (Recharts)
  const salesPerformanceData = [
    { month: "Jan", Sales: 1200000, Leads: 18, Projects: 3 },
    { month: "Feb", Sales: 2400000, Leads: 25, Projects: 5 },
    { month: "Mar", Sales: 1800000, Leads: 20, Projects: 4 },
    { month: "Apr", Sales: 3500000, Leads: 32, Projects: 7 },
    { month: "May", Sales: 4200000, Leads: 45, Projects: 11 },
    { month: "Jun", Sales: 6100000, Leads: 58, Projects: 15 },
    { month: "Jul", Sales: totalRevenue || 3900000, Leads: safeLeads.length || 29, Projects: safeProjects.length || 8 },
  ];

  // 3. Package Popularity Shares (Recharts Pie Chart)
  const bundleCounts = safeLeads.reduce((acc: any, lead) => {
    acc[lead.packageName] = (acc[lead.packageName] || 0) + 1;
    return acc;
  }, {});

  const packagePopularityData = safeBundles.map(b => ({
    name: b.capacity + " Sizing",
    value: bundleCounts[b.name] || (b.id === "3kw" ? 14 : b.id === "5kw" ? 8 : 4)
  }));

  const COLORS = ["#0f172a", "#f97316", "#06b6d4", "#10b981", "#8b5cf6"];

  // 4. Inventory Alerts
  const lowStockItems = safeProducts.filter(p => p.stock !== undefined && p.stock <= 15);

  const formatPKR = (val: number) => {
    return "Rs. " + val.toLocaleString("en-PK");
  };

  return (
    <div className="space-y-6 text-left">
      
      {/* 4-Column Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1 */}
        <div className="bg-white border-2 border-brand-navy p-5 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-brand-navy" />
          <div className="flex justify-between items-start">
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider block">Approved Revenue</span>
              <div className="text-xl sm:text-2xl font-black text-brand-navy font-mono">
                {formatPKR(totalRevenue || 1280000)}
              </div>
              <span className="text-[10px] text-green-600 font-bold flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +18.4% vs last month
              </span>
            </div>
            <div className="p-3 bg-brand-navy/10 text-brand-navy rounded">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border-2 border-brand-orange p-5 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-brand-orange" />
          <div className="flex justify-between items-start">
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider block">Pending CRM Leads</span>
              <div className="text-xl sm:text-2xl font-black text-brand-navy font-mono">
                {pendingLeadsCount.toString().padStart(2, "0")} ACTIVE
              </div>
              <span className="text-[10px] text-brand-orange font-bold flex items-center gap-1">
                <Users className="w-3 h-3" /> Urgent response SLA active
              </span>
            </div>
            <div className="p-3 bg-brand-orange/10 text-brand-orange rounded">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border-2 border-slate-900 p-5 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-emerald-500" />
          <div className="flex justify-between items-start">
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider block">Deployments Tracker</span>
              <div className="text-xl sm:text-2xl font-black text-brand-navy font-mono">
                {ongoingProjectsCount.toString().padStart(2, "0")} IN-PROGRESS
              </div>
              <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3" /> {completedProjectsCount} Handed Over successfully
              </span>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white border-2 border-slate-900 p-5 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-cyan-500" />
          <div className="flex justify-between items-start">
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider block">Lead Conversion</span>
              <div className="text-xl sm:text-2xl font-black text-brand-navy font-mono">
                {totalLeadConversion}% RATE
              </div>
              <span className="text-[10px] text-cyan-600 font-bold flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> Exceeding PECHS industry baseline
              </span>
            </div>
            <div className="p-3 bg-cyan-50 text-cyan-600 rounded">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Shopify Revenue Area Chart */}
        <div className="bg-white border-2 border-brand-navy p-5 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-sm uppercase text-brand-navy tracking-tight">
                Gross Invoicing & Leads Acquisition Performance
              </h3>
              <p className="text-xs text-slate-500">
                Monthly aggregated client contracts and pipeline throughput
              </p>
            </div>
            <span className="text-[10px] font-mono uppercase bg-slate-100 px-2.5 py-1 text-slate-600 font-bold">
              July 2026 Active
            </span>
          </div>

          <div className="h-72 w-full text-xs font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesPerformanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                <Tooltip formatter={(value: any) => [formatPKR(value), "Contracts"]} />
                <Area type="monotone" dataKey="Sales" stroke="#f97316" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Package Sizing Pie Chart */}
        <div className="bg-white border-2 border-brand-navy p-5 shadow-sm flex flex-col justify-between">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm uppercase text-brand-navy tracking-tight">
              Solar Sizing Preference
            </h3>
            <p className="text-xs text-slate-500">
              Contract distributions by capacity
            </p>
          </div>

          <div className="h-56 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={packagePopularityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {packagePopularityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Summary */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
              <span className="text-2xl font-black text-brand-navy font-mono">
                {safeLeads.length.toString().padStart(2, "0")}
              </span>
              <span className="text-[9px] uppercase text-slate-400 font-bold">Total Inquiries</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
            {packagePopularityData.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span className="truncate text-slate-600">{item.name} ({item.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of SLA and Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SLA Call Status Checker */}
        <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider text-brand-navy">
                Corporate SLA Call-Back Backlog
              </h4>
              <p className="text-[11px] text-slate-500">
                Leads requiring phone assessment within 1-Hour guideline
              </p>
            </div>
            <button 
              onClick={() => setTab("leads")}
              className="text-[10px] font-bold text-brand-orange uppercase hover:underline"
            >
              Manage CRM
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {safeLeads.filter(l => l.slaCallStatus === "Pending").length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 border border-dashed border-slate-200">
                ✓ All pending leads contacted within SLA timeline. Excellent job!
              </div>
            ) : (
              safeLeads.filter(l => l.slaCallStatus === "Pending").map((lead) => (
                <div key={lead.id} className="p-3 bg-rose-50/50 border border-rose-100 flex items-center justify-between text-xs">
                  <div className="space-y-1">
                    <span className="font-bold text-brand-navy uppercase">{lead.name}</span>
                    <p className="text-[10px] text-slate-500 font-mono">Phone: {lead.phone} | Sizing: {lead.packageName}</p>
                  </div>
                  <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-mono font-bold uppercase animate-pulse">
                    SLA CRITICAL
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Inventory Stock Levels & Warning Alerts */}
        <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider text-brand-navy">
                Warehousing Stock Replenishment Alerts
              </h4>
              <p className="text-[11px] text-slate-500">
                Components triggering low-stock limits
              </p>
            </div>
            <button 
              onClick={() => setTab("products")}
              className="text-[10px] font-bold text-brand-orange uppercase hover:underline"
            >
              Refill Stock
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {lowStockItems.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 border border-dashed border-slate-200">
                ✓ All cataloged components are above critical stock metrics.
              </div>
            ) : (
              lowStockItems.map((prod) => (
                <div key={prod.id} className="p-3 bg-yellow-50/50 border border-yellow-200 flex items-center justify-between text-xs">
                  <div className="space-y-1">
                    <span className="font-bold text-brand-navy uppercase">{prod.name}</span>
                    <p className="text-[10px] text-slate-500 font-mono">Category: {prod.category} | Manufacturer: {prod.brand || "Unassigned"}</p>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] font-black text-brand-navy font-mono">
                      {prod.stock} PCS LEFT
                    </span>
                    <span className="text-[8px] uppercase tracking-wider font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 font-mono">
                      LOW WATERMARK
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
}
