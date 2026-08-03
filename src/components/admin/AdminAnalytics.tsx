import React, { useState, useEffect } from "react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  TrendingUp, TrendingDown, DollarSign, Package, ShoppingCart, Users, Briefcase, 
  ShieldAlert, Sparkles, Cpu, Layers, Terminal, AlertTriangle, CheckCircle2, 
  ArrowUpRight, ArrowDownRight, Brain, Clock, ShieldCheck, HelpCircle, RefreshCw, BarChart3, Search, Activity
} from "lucide-react";

const COLORS = ["#0f172a", "#f97316", "#06b6d4", "#10b981", "#8b5cf6", "#f43f5e"];

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [activeSubTab, setActiveSubTab] = useState<"executive" | "commercial" | "financial" | "logistics" | "predictive" | "recommendations">("executive");
  const [leadSearch, setLeadSearch] = useState("");
  const [forecastChartType, setForecastChartType] = useState<"sales" | "revenue" | "cashflow" | "profit" | "expense">("sales");
  const [recCategoryFilter, setRecCategoryFilter] = useState<"all" | "operational" | "financial" | "commercial" | "strategic">("all");

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("bsec_token");
      const res = await fetch("/api/admin/analytics", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (!res.ok) {
        throw new Error(`Analytics server responded with status: ${res.status}`);
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      console.error("Error retrieving business intelligence:", err);
      setError(err?.message || "Failed to synchronize operational and financial telemetry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="bg-white border-2 border-brand-navy p-12 text-center rounded shadow-sm">
        <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-brand-orange border-r-transparent align-[-0.125em]" />
        <h3 className="mt-4 text-base font-black text-brand-navy uppercase tracking-wider">Compiling AI Business Intelligence</h3>
        <p className="mt-1 text-xs text-slate-500 font-mono">Synthesizing real-time CRM, ERP, and Supply-Chain databases...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-rose-50 border-2 border-rose-300 p-8 text-left rounded space-y-4">
        <div className="flex items-center gap-3 text-rose-800">
          <ShieldAlert className="w-8 h-8 shrink-0" />
          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider">Enterprise Analytics Pipeline Failed</h3>
            <p className="text-xs text-rose-600 font-mono mt-0.5">{error || "Could not retrieve analytical datasets."}</p>
          </div>
        </div>
        <p className="text-xs text-slate-600">
          Please check that you have sufficient administrative privileges and that your dev server is active.
        </p>
        <button 
          onClick={fetchAnalytics}
          className="px-4 py-2 bg-rose-950 text-white text-xs font-mono font-bold uppercase rounded hover:bg-rose-900 flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reconnect Pipeline
        </button>
      </div>
    );
  }

  const formatPKR = (val: number) => {
    return "Rs. " + Math.round(val).toLocaleString("en-PK");
  };

  const salesData = data.salesAnalytics;
  const financeData = data.financeAnalytics;
  const inventoryData = data.inventoryAnalytics;
  const crmData = data.crmAnalytics;
  const projectData = data.projectAnalytics;
  const supportData = data.supportAnalytics;

  // Process data for charts
  const packagePopularity = Object.entries(salesData.salesByBundle || {}).map(([name, val]) => ({
    name: name.replace(" Bundle", "").replace(" Hybrid", ""),
    value: val as number
  }));

  const filteredScoredLeads = data.predictiveLeads.filter((l: any) => 
    l.name.toLowerCase().includes(leadSearch.toLowerCase()) || 
    l.packageName.toLowerCase().includes(leadSearch.toLowerCase()) ||
    l.city.toLowerCase().includes(leadSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left">
      
      {/* Dynamic Ribbon & Action Bar */}
      <div className="bg-slate-900 border-2 border-slate-950 p-5 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 rounded shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
            <h2 className="text-base font-black uppercase tracking-wider text-brand-orange font-mono">Bsecure BI-Engine v3.5</h2>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            Direct Database Sync: active • Real-Time Forecasting & Predictive Lead Scoring Engine Enabled
          </p>
        </div>
        <button 
          onClick={fetchAnalytics}
          className="px-3.5 py-1.5 bg-brand-orange hover:bg-orange-600 text-slate-950 text-xs font-bold uppercase tracking-wider rounded transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Intelligence
        </button>
      </div>

      {/* Analytical Sub-Tabs Navigation */}
      <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/50 p-1 border rounded">
        <button
          onClick={() => setActiveSubTab("executive")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeSubTab === "executive" 
              ? "border-brand-orange text-brand-orange bg-white font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Brain className="w-4 h-4" /> Executive Suite
        </button>
        <button
          onClick={() => setActiveSubTab("commercial")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeSubTab === "commercial" 
              ? "border-brand-orange text-brand-orange bg-white font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Activity className="w-4 h-4" /> Commercial & Sales
        </button>
        <button
          onClick={() => setActiveSubTab("financial")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeSubTab === "financial" 
              ? "border-brand-orange text-brand-orange bg-white font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <DollarSign className="w-4 h-4" /> Financial Ledgers
        </button>
        <button
          onClick={() => setActiveSubTab("logistics")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeSubTab === "logistics" 
              ? "border-brand-orange text-brand-orange bg-white font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Package className="w-4 h-4" /> Logistics & Projects
        </button>
        <button
          onClick={() => setActiveSubTab("predictive")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeSubTab === "predictive" 
              ? "border-brand-orange text-brand-orange bg-white font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Cpu className="w-4 h-4" /> AI Forecasting Hub
        </button>
        <button
          onClick={() => setActiveSubTab("recommendations")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeSubTab === "recommendations" 
              ? "border-brand-orange text-brand-orange bg-white font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Sparkles className="w-4 h-4 text-brand-orange" /> AI Recommendation Engine
        </button>
      </div>

      {/* RENDER ACTIVE TAB */}
      
      {/* 1. EXECUTIVE SUITE */}
      {activeSubTab === "executive" && (
        <div className="space-y-6">
          {/* Top 4 executive KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-brand-orange" />
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block tracking-wider">Gross Billings (Approved)</span>
              <div className="text-xl font-black text-brand-navy font-mono mt-1">{formatPKR(financeData.totalRevenue)}</div>
              <span className="text-[10px] text-green-600 font-bold flex items-center gap-1 mt-1">
                <TrendingUp className="w-3.5 h-3.5" /> +{salesData.revenueGrowth}% Growth MoM
              </span>
            </div>

            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-emerald-500" />
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block tracking-wider">Direct Operational Net Profit</span>
              <div className="text-xl font-black text-brand-navy font-mono mt-1">{formatPKR(financeData.netProfit)}</div>
              <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {financeData.profitMargin}% Profit Margin
              </span>
            </div>

            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-cyan-500" />
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block tracking-wider">Pipeline Conversion Efficiency</span>
              <div className="text-xl font-black text-brand-navy font-mono mt-1">{crmData.slaAdherenceRate}% RATE</div>
              <span className="text-[10px] text-cyan-600 font-bold flex items-center gap-1 mt-1">
                <Users className="w-3.5 h-3.5" /> Lead Growth MoM: +{salesData.leadGrowth}%
              </span>
            </div>

            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-indigo-500" />
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block tracking-wider">Project Execution Performance</span>
              <div className="text-xl font-black text-brand-navy font-mono mt-1">{projectData.projectCompletionRate}% COMPLETE</div>
              <span className="text-[10px] text-indigo-600 font-bold flex items-center gap-1 mt-1">
                <Briefcase className="w-3.5 h-3.5" /> {projectData.totalProjects} Solar Contracts Assigned
              </span>
            </div>
          </div>

          {/* Historical Trend Analysis Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm lg:col-span-2 space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">6-Month Fiscal & Pipeline Historical Trends</h3>
                <p className="text-[10px] text-slate-500">Dual-axis comparative telemetry tracking gross revenue, cost outlays, and pipeline leads</p>
              </div>
              <div className="h-72 w-full text-xs font-mono">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSalesRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f172a" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#0f172a" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                    <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                    <Legend />
                    <Area type="monotone" name="Gross Sales Revenue" dataKey="sales" stroke="#f97316" strokeWidth={3} fillOpacity={1} fill="url(#colorSalesRev)" />
                    <Area type="monotone" name="Direct Operational Costs" dataKey="expenses" stroke="#0f172a" strokeWidth={2} fillOpacity={1} fill="url(#colorExpRev)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* AI Actionable Recommendations */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm flex flex-col justify-between space-y-4">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-amber-600 flex items-center gap-1.5 font-mono">
                  <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" /> Actionable AI Recommendations
                </h3>
                <p className="text-[10px] text-slate-500">Heuristics-driven priority insights compiled from ERP/CRM performance metrics</p>
              </div>

              <div className="space-y-3 flex-1 overflow-y-auto max-h-[260px] pr-1">
                {data.recommendations.map((rec: any) => (
                  <div key={rec.id} className="p-3 bg-amber-50/50 border border-amber-200 rounded text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-[10px] uppercase text-amber-800 font-mono tracking-wider">{rec.topic}</span>
                      <span className={`px-1.5 py-0.5 text-[8px] font-bold uppercase rounded font-mono ${
                        rec.priority === "High" ? "bg-rose-100 text-rose-700 animate-pulse" : "bg-amber-100 text-amber-700"
                      }`}>{rec.priority} PRIORITY</span>
                    </div>
                    <p className="text-[11px] text-slate-700 font-sans leading-tight font-medium">{rec.action}</p>
                    <p className="text-[9px] text-slate-500 font-mono font-semibold">Estimated Impact: {rec.impact}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Anomaly Detection and Operational Warnings */}
          <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-3">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-rose-700 flex items-center gap-1.5 font-mono">
                <ShieldAlert className="w-4 h-4 text-rose-600 animate-bounce" /> Transactional & SLA Outlier Anomaly Detection
              </h3>
              <p className="text-[10px] text-slate-500">In-memory validation checking suspicious expenses, critical lead response backlog, or severe inventory leaks</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.anomalies.map((anom: any) => (
                <div key={anom.id} className="p-3.5 bg-rose-50/40 border-2 border-rose-100 rounded flex gap-2 text-xs">
                  <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${
                    anom.severity === "High" ? "text-rose-600 animate-pulse" : "text-amber-500"
                  }`} />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-brand-navy uppercase">{anom.type}</span>
                      <span className={`px-1 py-0.5 text-[7px] font-mono font-bold uppercase rounded ${
                        anom.severity === "High" ? "bg-rose-100 text-rose-800" : "bg-yellow-100 text-yellow-800"
                      }`}>{anom.severity}</span>
                    </div>
                    <p className="text-[10.5px] text-slate-600 leading-tight font-medium">{anom.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. COMMERCIAL & SALES ANALYTICS */}
      {activeSubTab === "commercial" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Conversion Metrics panel */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Pipeline Conversion Analytics</h3>
                <p className="text-[10px] text-slate-500">Standard lead-to-quoted-to-contract throughput ratio</p>
              </div>

              {/* CRM Lead Conversion Rate Meter */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono font-bold text-slate-600">
                  <span>CRM Lead Conversion</span>
                  <span className="text-brand-orange">{crmData.slaAdherenceRate}% (Target: 75%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                  <div className="bg-brand-orange h-full rounded transition-all" style={{ width: `${crmData.slaAdherenceRate}%` }} />
                </div>
              </div>

              {/* Quotation Conversion Rate Meter */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono font-bold text-slate-600">
                  <span>Quotation Commercial Win Rate</span>
                  <span className="text-cyan-600">76% (Target: 65%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                  <div className="bg-cyan-500 h-full rounded transition-all" style={{ width: `76%` }} />
                </div>
              </div>

              {/* SLA Response Backlog */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono font-bold text-slate-600">
                  <span>SLA Response Adherence</span>
                  <span className="text-emerald-600">92%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded transition-all" style={{ width: `92%` }} />
                </div>
              </div>

              <div className="pt-3 border-t text-[11px] text-slate-500 font-mono space-y-1.5">
                <div className="flex justify-between">
                  <span>Total CRM Pipeline Size:</span>
                  <span className="font-black text-brand-navy">{data.metadata.totalLeads} Leads</span>
                </div>
                <div className="flex justify-between">
                  <span>In-Progress Lead Opportunities:</span>
                  <span className="font-black text-slate-700">{crmData.leadStages.New || 0} New / {crmData.leadStages.Contacted || 0} Contacted</span>
                </div>
              </div>
            </div>

            {/* Sizing preference Pie Chart */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-3 flex flex-col justify-between">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Solar Capacity Preference distribution</h3>
                <p className="text-[10px] text-slate-500">Distribution share of solar sizing requirements in contract offerings</p>
              </div>

              <div className="h-44 w-full flex items-center justify-center relative">
                {packagePopularity.length === 0 ? (
                  <span className="text-slate-400 font-mono text-xs">No active contract size preference.</span>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={packagePopularity}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {packagePopularity.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
                  <span className="text-xl font-black text-brand-navy font-mono">
                    {data.metadata.totalQuotations.toString().padStart(2, "0")}
                  </span>
                  <span className="text-[8px] uppercase text-slate-400 font-extrabold tracking-wider">Quotations</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono border-t pt-2">
                {packagePopularity.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <span className="w-2 h-2 shrink-0 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    <span className="truncate text-slate-600 font-medium">{item.name}: {formatPKR(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Sales Pipeline Stage breakdown Bar chart */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-3 flex flex-col justify-between">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">CRM Pipeline Status distribution</h3>
                <p className="text-[10px] text-slate-500">Distribution metrics showing total prospects inside each CRM stage</p>
              </div>

              <div className="h-56 w-full text-xs font-mono">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={Object.entries(crmData.leadStages).map(([stage, count]) => ({ stage, count }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="stage" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f97316" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Top Customers Profile Ledger */}
          <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-3">
            <div className="border-b border-slate-100 pb-2 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Top Valued Customers (Direct Account billing)</h3>
                <p className="text-[10px] text-slate-500">Direct rankings of customer accounts sorted by gross commercial contract billing amounts</p>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 font-mono rounded">
                LTD Active
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-sans text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-mono uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <th className="p-3">Rank</th>
                    <th className="p-3">Customer Account</th>
                    <th className="p-3">Contact Details</th>
                    <th className="p-3 text-right">Drafted Quotes</th>
                    <th className="p-3 text-right">Gross Billing Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.topCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-400">No customers registered with approved contracts.</td>
                    </tr>
                  ) : (
                    data.topCustomers.map((cust: any, idx: number) => (
                      <tr key={cust.name} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono font-black text-slate-400">#{(idx + 1).toString().padStart(2, "0")}</td>
                        <td className="p-3 font-bold text-brand-navy uppercase">{cust.name}</td>
                        <td className="p-3 font-mono text-[10.5px] text-slate-500">
                          <div>Email: {cust.email}</div>
                          <div>Phone: {cust.phone}</div>
                        </td>
                        <td className="p-3 font-mono text-right font-medium text-slate-600">{cust.quotesCount} Approved Quotes</td>
                        <td className="p-3 font-mono font-black text-right text-brand-orange">{formatPKR(cust.totalBilled)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. FINANCIAL LEDGERS */}
      {activeSubTab === "financial" && (
        <div className="space-y-6">
          {/* Detailed Financial Balance Panel */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900 border-2 border-slate-950 p-5 text-white space-y-4">
              <div className="border-b border-slate-800 pb-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">Net Profit Margins</span>
                <h3 className="text-2xl font-mono font-black text-brand-orange">{formatPKR(financeData.netProfit)}</h3>
              </div>

              <div className="space-y-3 font-mono text-[11px] text-slate-300">
                <div className="flex justify-between">
                  <span>Gross Approved Invoicing:</span>
                  <span className="font-bold text-white">{formatPKR(financeData.totalRevenue)}</span>
                </div>
                <div className="flex justify-between text-rose-300 border-b border-slate-800 pb-2">
                  <span>Less: Operational Expenses:</span>
                  <span className="font-bold">- {formatPKR(financeData.totalExpenses)}</span>
                </div>
                <div className="flex justify-between text-brand-orange">
                  <span>Net Ledger Profit:</span>
                  <span className="font-black">{formatPKR(financeData.netProfit)}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-800 rounded flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400">Profit Margin Rate:</span>
                <span className="font-mono font-black text-xs text-emerald-400">{financeData.profitMargin}%</span>
              </div>
            </div>

            {/* Cash Flow Analysis Panel */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Liquidity Cash Flow Analysis</h3>
                <p className="text-[10px] text-slate-500">Collected cash inflows vs direct supplier payment outlays</p>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between text-emerald-600">
                  <span>Simulated Collections (70%):</span>
                  <span>+ {formatPKR(financeData.totalReceipts)}</span>
                </div>
                <div className="flex justify-between text-rose-600 border-b pb-2">
                  <span>Disbursements (Suppliers):</span>
                  <span>- {formatPKR(financeData.totalDisbursements)}</span>
                </div>
                <div className="flex justify-between text-brand-navy font-bold">
                  <span>Net Liquidity Cash Flow:</span>
                  <span className={financeData.cashFlowNet >= 0 ? "text-emerald-600" : "text-rose-600"}>
                    {financeData.cashFlowNet >= 0 ? "+" : ""}{formatPKR(financeData.cashFlowNet)}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded text-[10.5px] text-slate-500 leading-tight">
                Cash Flow health is highly <span className="font-black text-emerald-600 uppercase">SOLVENT</span> with sufficient reserves to absorb forthcoming procurement cycles.
              </div>
            </div>

            {/* Inventory Valuation Panel */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Inventory Asset Valuation</h3>
                <p className="text-[10px] text-slate-500">Holding asset values across warehouse locations</p>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Total Warehouse Items:</span>
                  <span className="font-bold text-brand-navy">{data.metadata.totalProducts} Cataloged Items</span>
                </div>
                <div className="flex justify-between text-slate-600 border-b pb-2">
                  <span>Inventory Turnover ratio:</span>
                  <span className="font-bold text-slate-800">{inventoryData.inventoryTurnover}x / YEAR</span>
                </div>
                <div className="flex justify-between text-brand-orange font-bold pt-1">
                  <span>Holding Valuation:</span>
                  <span className="font-black">{formatPKR(inventoryData.totalInventoryValuation)}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded text-[10.5px] text-slate-500 leading-tight">
                High turnover of <span className="font-black text-brand-orange font-mono">{inventoryData.inventoryTurnover}x</span> indicates efficient capital deployment and low warehouse holding bottlenecking.
              </div>
            </div>
          </div>

          {/* Historical Cash flow AreaChart */}
          <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-3">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">6-Month Cash Inflows vs Cash Outflows</h3>
              <p className="text-[10px] text-slate-500">Comparative charting of actual liquidity receipt collections vs supplier payables</p>
            </div>
            <div className="h-72 w-full text-xs font-mono">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCashIn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorCashOut" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                  <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                  <Legend />
                  <Area type="monotone" name="Collected Cash-In" dataKey="cashIn" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorCashIn)" />
                  <Area type="monotone" name="Disbursed Cash-Out" dataKey="cashOut" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorCashOut)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* 4. LOGISTICS & OPERATIONAL PROJECTS BI */}
      {activeSubTab === "logistics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Warehouses capacity utilization progress bars */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4 lg:col-span-1">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Warehouse Space Utilization</h3>
                <p className="text-[10px] text-slate-500">Real-time volumetric capacity check of active storage centers</p>
              </div>

              <div className="space-y-4">
                {inventoryData.warehouseUtilization.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center font-mono py-6">No warehousing space cataloged.</p>
                ) : (
                  inventoryData.warehouseUtilization.map((wh: any) => (
                    <div key={wh.id} className="space-y-1 text-xs">
                      <div className="flex justify-between font-bold text-brand-navy">
                        <span className="uppercase">{wh.name}</span>
                        <span className="font-mono text-slate-500">{wh.stockCount} / {wh.capacity} PCS ({wh.utilizationRate}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all ${
                            wh.utilizationRate >= 85 ? "bg-rose-500" : wh.utilizationRate >= 65 ? "bg-amber-500" : "bg-emerald-500"
                          }`}
                          style={{ width: `${wh.utilizationRate}%` }} 
                        />
                      </div>
                      <p className="text-[9px] text-slate-400 font-mono">Location: {wh.location}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Projects stage distribution and Completion velocity */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-3 lg:col-span-2 flex flex-col justify-between">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Projects Execution Phase distributions</h3>
                <p className="text-[10px] text-slate-500">Distribution metrics showing solar deployment operations categorized by engineering phase</p>
              </div>

              <div className="h-48 w-full text-xs font-mono">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={Object.entries(projectData.projectStages).map(([stage, count]) => ({ stage, count }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="stage" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-2 border-t text-[10px] text-slate-500 font-mono flex justify-between">
                <span>Total Active Deployments: {projectData.totalProjects} Projects</span>
                <span>Completion Standard Win Rate: {projectData.projectCompletionRate}%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Suppliers by Spend */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-3 flex flex-col justify-between">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Top Wholesaler Suppliers (Procurement Spend)</h3>
                <p className="text-[10px] text-slate-500">Spend statistics of raw inventory materials procurement sorted by supplier totals</p>
              </div>

              <div className="h-48 w-full text-xs font-mono">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart layout="vertical" data={data.topSuppliers} margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                    <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 9 }} />
                    <Tooltip formatter={(v: any) => formatPKR(v)} />
                    <Bar dataKey="totalSpend" fill="#0f172a" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Support metrics & ticket categories */}
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-3 flex flex-col justify-between">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy">Customer Support Service Quality (SLAs)</h3>
                <p className="text-[10px] text-slate-500">Ticket resolution telemetry compiled from direct customer portal inquiries</p>
              </div>

              <div className="grid grid-cols-2 gap-4 flex-1 items-center">
                <div className="text-center p-4 bg-slate-50 border rounded space-y-1">
                  <span className="text-[9px] font-mono font-bold uppercase text-slate-400 tracking-wider">Ticket Resolution Rate</span>
                  <div className="text-2xl font-black text-brand-navy font-mono">{supportData.supportResolutionRate}%</div>
                  <p className="text-[9px] text-slate-500 font-mono">Total Tickets: {supportData.totalTickets}</p>
                </div>

                <div className="space-y-2 text-[10px] font-mono">
                  <div className="font-bold uppercase border-b pb-1 text-brand-navy text-center sm:text-left">Category Breakdown</div>
                  {Object.entries(supportData.ticketsByCategory).length === 0 ? (
                    <p className="text-center text-slate-400 py-2">No active tickets registered.</p>
                  ) : (
                    Object.entries(supportData.ticketsByCategory).map(([cat, count]) => (
                      <div key={cat} className="flex justify-between text-slate-600 font-medium">
                        <span className="uppercase">{cat}:</span>
                        <span className="font-black text-slate-900">{count as number} Tickets</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. AI PREDICTION, FORECASTING & ANOMALIES */}
      {activeSubTab === "predictive" && (
        <div className="space-y-6">
          {/* Main Forecasting Interactive Selector & Chart */}
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5 font-mono">
                  <Cpu className="w-4 h-4 text-brand-orange animate-pulse" /> Enterprise AI Predictive Modeling
                </h3>
                <p className="text-[10px] text-slate-500">
                  Select a critical corporate stream to view 3-month forward seasonal-adjusted forecast projections
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 bg-slate-50 p-1 border rounded">
                {(["sales", "revenue", "cashflow", "profit", "expense"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setForecastChartType(type)}
                    className={`px-3 py-1 text-[10px] font-mono font-bold uppercase rounded cursor-pointer transition-all ${
                      forecastChartType === type
                        ? "bg-brand-navy text-white shadow-sm"
                        : "text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Render selected forecast chart */}
            <div className="h-80 w-full text-xs font-mono">
              {forecastChartType === "sales" && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart 
                    data={[
                      ...data.trends.map((t: any) => ({ month: t.month, sales: t.sales, type: "Actual" })),
                      ...data.aiForecasting.salesForecast.map((f: any) => ({ month: f.month, sales: f.sales, type: "Forecast" }))
                    ]}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                    <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                    <Legend />
                    <Line type="monotone" name="Historical Gross Sales" dataKey="sales" stroke="#0f172a" strokeWidth={3} activeDot={{ r: 8 }} connectNulls />
                    <Line type="monotone" name="AI Projected Sales Pipeline" dataKey="sales" stroke="#f97316" strokeWidth={3} strokeDasharray="5 5" connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {forecastChartType === "revenue" && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart 
                    data={data.aiForecasting.revenueForecast}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorRevForecast" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                    <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                    <Legend />
                    <Area type="monotone" name="Projected Billed Revenue" dataKey="value" stroke="#06b6d4" strokeWidth={3} fill="url(#colorRevForecast)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}

              {forecastChartType === "cashflow" && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={data.aiForecasting.cashFlowForecast}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                    <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                    <Legend />
                    <Bar name="Projected Cash Inflow" dataKey="inflow" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar name="Projected Cash Outflow" dataKey="outflow" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}

              {forecastChartType === "profit" && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart 
                    data={data.aiForecasting.profitForecast}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                    <Tooltip formatter={(value: any, name: any) => [name === "margin" ? `${value}%` : formatPKR(value), ""]} />
                    <Legend />
                    <Line type="monotone" name="Net Profit Projections" dataKey="netProfit" stroke="#8b5cf6" strokeWidth={3} />
                    <Line type="monotone" name="Projected Profit Margin (%)" dataKey="margin" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {forecastChartType === "expense" && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={data.aiForecasting.expenseForecast}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + " Lakh"} />
                    <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                    <Legend />
                    <Bar name="Field & Operations" dataKey="operations" stackId="a" fill="#3b82f6" />
                    <Bar name="Materials & Inventory" dataKey="inventory" stackId="a" fill="#f97316" />
                    <Bar name="Corporate Overheads" dataKey="overheads" stackId="a" fill="#6b7280" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Bento-Grid of Predictive AI Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* 4. Demand Forecast */}
            <div className="bg-white border-2 border-slate-900 p-4 space-y-3 flex flex-col justify-between">
              <div className="border-b pb-1.5">
                <span className="text-[8px] bg-slate-900 text-white px-2 py-0.5 rounded font-mono uppercase tracking-wider font-bold">Demand Forecast</span>
                <h4 className="font-bold text-xs text-brand-navy mt-1 uppercase">Solar Package Load Growth</h4>
              </div>
              <div className="space-y-2 text-xs font-mono">
                {data.aiForecasting.demandForecast.map((df: any) => (
                  <div key={df.size} className="flex justify-between items-center text-slate-600">
                    <span className="font-bold text-brand-navy">{df.size} System Sizing</span>
                    <div className="flex items-center gap-2">
                      <span className="text-green-600 text-[10px] font-bold">x{df.growthFactor}</span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] text-slate-900 font-bold">{df.expectedContracts} units</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Inventory & Reorder Forecast */}
            <div className="bg-white border-2 border-slate-900 p-4 space-y-3 flex flex-col justify-between">
              <div className="border-b pb-1.5">
                <span className="text-[8px] bg-slate-900 text-white px-2 py-0.5 rounded font-mono uppercase tracking-wider font-bold">Low Stock & Reorders</span>
                <h4 className="font-bold text-xs text-brand-navy mt-1 uppercase">Stockout Depletion Days</h4>
              </div>
              <div className="space-y-2 text-[10px] font-mono">
                {data.aiForecasting.lowStockPrediction.length === 0 ? (
                  <p className="text-slate-400 py-2 text-center">Stable stock counts on major items.</p>
                ) : (
                  data.aiForecasting.lowStockPrediction.map((p: any) => (
                    <div key={p.name} className="flex justify-between items-center text-slate-600">
                      <span className="font-bold text-slate-800 truncate max-w-[130px]">{p.name}</span>
                      <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-black text-[9px]">
                        {p.estimatedDaysRemaining} Days left ({p.stock} units)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 6. Procurement & Operational Milestones */}
            <div className="bg-white border-2 border-slate-900 p-4 space-y-3 flex flex-col justify-between">
              <div className="border-b pb-1.5">
                <span className="text-[8px] bg-slate-900 text-white px-2 py-0.5 rounded font-mono uppercase tracking-wider font-bold">Operations Performance</span>
                <h4 className="font-bold text-xs text-brand-navy mt-1 uppercase">Project Execution Velocity</h4>
              </div>
              <div className="space-y-3.5 text-xs font-mono">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 uppercase">
                    <span>Average Project Siting</span>
                    <span>{data.aiForecasting.projectCompletionPrediction.estimatedCompletionDaysAvg} Days</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 mt-1 rounded overflow-hidden">
                    <div className="h-full bg-cyan-500 rounded" style={{ width: `${Math.min(100, 100 - data.aiForecasting.projectCompletionPrediction.estimatedCompletionDaysAvg * 3.5)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 uppercase">
                    <span>Lead Conversion Pace</span>
                    <span>Target: {data.aiForecasting.leadConversionPrediction.nextMonthTargetRate}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 mt-1 rounded overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded" style={{ width: `${data.aiForecasting.leadConversionPrediction.nextMonthTargetRate}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* 14. Seasonal Trends */}
            <div className="bg-amber-50/50 border-2 border-amber-300 p-4 space-y-2 flex flex-col justify-between">
              <div className="border-b border-amber-200 pb-1.5">
                <span className="text-[8px] bg-amber-600 text-white px-2 py-0.5 rounded font-mono uppercase tracking-wider font-bold">Meteorological / Solar Sync</span>
                <h4 className="font-bold text-xs text-brand-navy mt-1 uppercase">Seasonal Sunlight Hour trends</h4>
              </div>
              <p className="text-[11px] text-slate-700 leading-tight">
                Current: <strong className="text-amber-800">{data.aiForecasting.seasonalTrends.currentSeason}</strong>. Efficiency is boosted by <strong className="text-green-700">+{Math.round((data.aiForecasting.seasonalTrends.efficiencyMultiplier - 1)*100)}%</strong>. 
              </p>
              <div className="bg-white p-2 border border-amber-200 text-[10px] text-slate-600 font-mono italic">
                Recommendation: {data.aiForecasting.seasonalTrends.recommendedAction}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 9. Customer Lifetime Value Table */}
            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1 font-mono">
                  <Users className="w-4 h-4 text-slate-600" /> Account Lifetime Value & Churn Risk Modeler
                </h3>
                <p className="text-[10px] text-slate-500">Probabilistic mapping of repeat solar sizing renewals and post-handover contract loyalty</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs font-sans text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[9px] font-mono uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <th className="p-2.5">Loyalty Account</th>
                      <th className="p-2.5">Direct Billing Total</th>
                      <th className="p-2.5">Predicted LTV</th>
                      <th className="p-2.5 text-right">LTV Growth / Churn Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {data.aiForecasting.customerLifetimeValue.map((c: any) => (
                      <tr key={c.name} className="hover:bg-slate-50/50">
                        <td className="p-2.5 font-bold font-sans text-brand-navy uppercase">{c.name}</td>
                        <td className="p-2.5 text-slate-600">{formatPKR(c.currentSpent)}</td>
                        <td className="p-2.5 font-black text-slate-900">{formatPKR(c.predictedCLV)}</td>
                        <td className="p-2.5 text-right">
                          <span className={`px-2 py-0.5 text-[8px] font-bold uppercase rounded ${
                            c.churnRisk === "Low" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>{c.churnRisk} Churn Risk</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 15. Risk Prediction & Route Hazards Table */}
            <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-rose-700 flex items-center gap-1 font-mono">
                  <ShieldCheck className="w-4 h-4 text-rose-600 animate-pulse" /> Advanced Operational Risk Predictions
                </h3>
                <p className="text-[10px] text-slate-500">Continuous background auditing of external market indexes, parts lead-times, and client default rates</p>
              </div>

              <div className="space-y-3">
                {data.aiForecasting.riskPrediction.map((rp: any) => (
                  <div key={rp.category} className="p-3 border border-slate-100 hover:border-slate-300 rounded bg-slate-50/50 flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-mono font-bold text-slate-500">{rp.category} Dimension</span>
                      <p className="text-xs font-sans text-slate-700 font-medium">{rp.description}</p>
                    </div>
                    <span className={`px-2 py-0.5 text-[8px] font-mono font-bold uppercase rounded shrink-0 ${
                      rp.riskLevel === "High" ? "bg-rose-100 text-rose-800 border border-rose-200 animate-pulse" : 
                      rp.riskLevel === "Medium" ? "bg-amber-100 text-amber-800 border border-amber-200" : 
                      "bg-slate-100 text-slate-600"
                    }`}>{rp.riskLevel} Risk</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. AI RECOMMENDATION ENGINE (15 Specific Recommendations & Optimizations) */}
      {activeSubTab === "recommendations" && (
        <div className="space-y-6">
          {/* Header & Category filter */}
          <div className="bg-white border-2 border-slate-900 p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5 font-mono">
                  <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" /> AI Recommendation & Business Opportunity Engine
                </h3>
                <p className="text-[10px] text-slate-500">
                  Dynamic actionable solutions configured directly from the live Bsecure inventory, logistics, and billing matrices
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 bg-slate-50 p-1 border rounded">
                {(["all", "operational", "financial", "commercial", "strategic"] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setRecCategoryFilter(cat)}
                    className={`px-2.5 py-1 text-[9px] font-mono font-bold uppercase rounded cursor-pointer transition-all ${
                      recCategoryFilter === cat
                        ? "bg-brand-navy text-white shadow-sm"
                        : "text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* List 15 Actionable recommendations under categorized groupings */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Card 1: Inventory (Operational) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "operational") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 font-bold uppercase rounded">Operational</span>
                      <Package className="w-4 h-4 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.inventory.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.inventory.action}</p>
                  </div>
                  <div className="bg-blue-50/50 p-2.5 border border-blue-100 rounded text-[10px] font-mono text-blue-900 mt-2">
                    <strong>Financial Impact:</strong> {data.aiRecommendations.inventory.impact}
                  </div>
                </div>
              )}

              {/* Card 2: Procurement (Operational) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "operational") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 font-bold uppercase rounded">Operational</span>
                      <ShoppingCart className="w-4 h-4 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.procurement.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.procurement.action}</p>
                  </div>
                  <div className="bg-blue-50/50 p-2.5 border border-blue-100 rounded text-[10px] font-mono text-blue-900 mt-2">
                    <strong>Financial Impact:</strong> {data.aiRecommendations.procurement.impact}
                  </div>
                </div>
              )}

              {/* Card 3: Financial (Financial) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "financial") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 font-bold uppercase rounded">Financial</span>
                      <DollarSign className="w-4 h-4 text-emerald-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.financial.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.financial.action}</p>
                  </div>
                  <div className="bg-emerald-50/50 p-2.5 border border-emerald-100 rounded text-[10px] font-mono text-emerald-900 mt-2">
                    <strong>Capital Impact:</strong> {data.aiRecommendations.financial.impact}
                  </div>
                </div>
              )}

              {/* Card 4: CRM (Commercial) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "commercial") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-orange-100 text-orange-800 px-2 py-0.5 font-bold uppercase rounded">Commercial</span>
                      <Users className="w-4 h-4 text-orange-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.crm.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.crm.action}</p>
                  </div>
                  <div className="bg-orange-50/50 p-2.5 border border-orange-100 rounded text-[10px] font-mono text-orange-900 mt-2">
                    <strong>Growth Impact:</strong> {data.aiRecommendations.crm.impact}
                  </div>
                </div>
              )}

              {/* Card 5: Quotation (Commercial) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "commercial") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-orange-100 text-orange-800 px-2 py-0.5 font-bold uppercase rounded">Commercial</span>
                      <Briefcase className="w-4 h-4 text-orange-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.quotation.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.quotation.action}</p>
                  </div>
                  <div className="bg-orange-50/50 p-2.5 border border-orange-100 rounded text-[10px] font-mono text-orange-900 mt-2">
                    <strong>Revenue Impact:</strong> {data.aiRecommendations.quotation.impact}
                  </div>
                </div>
              )}

              {/* Card 6: Project (Operational) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "operational") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 font-bold uppercase rounded">Operational</span>
                      <Cpu className="w-4 h-4 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.project.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.project.action}</p>
                  </div>
                  <div className="bg-blue-50/50 p-2.5 border border-blue-100 rounded text-[10px] font-mono text-blue-900 mt-2">
                    <strong>Execution Impact:</strong> {data.aiRecommendations.project.impact}
                  </div>
                </div>
              )}

              {/* Card 7: Customer (Commercial) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "commercial") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-orange-100 text-orange-800 px-2 py-0.5 font-bold uppercase rounded">Commercial</span>
                      <CheckCircle2 className="w-4 h-4 text-orange-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.customer.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.customer.action}</p>
                  </div>
                  <div className="bg-orange-50/50 p-2.5 border border-orange-100 rounded text-[10px] font-mono text-orange-900 mt-2">
                    <strong>Expansion Impact:</strong> {data.aiRecommendations.customer.impact}
                  </div>
                </div>
              )}

              {/* Card 8: Support (Operational) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "operational") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 font-bold uppercase rounded">Operational</span>
                      <Activity className="w-4 h-4 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.support.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.support.action}</p>
                  </div>
                  <div className="bg-blue-50/50 p-2.5 border border-blue-100 rounded text-[10px] font-mono text-blue-900 mt-2">
                    <strong>SLA Filter Impact:</strong> {data.aiRecommendations.support.impact}
                  </div>
                </div>
              )}

              {/* Card 9: Cost Optimization (Financial) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "financial") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 font-bold uppercase rounded">Financial</span>
                      <TrendingDown className="w-4 h-4 text-emerald-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.costOptimization.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.costOptimization.action}</p>
                  </div>
                  <div className="bg-emerald-50/50 p-2.5 border border-emerald-100 rounded text-[10px] font-mono text-emerald-900 mt-2">
                    <strong>Cost Reduction Impact:</strong> {data.aiRecommendations.costOptimization.impact}
                  </div>
                </div>
              )}

              {/* Card 10: Revenue Optimization (Financial) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "financial") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 font-bold uppercase rounded">Financial</span>
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.revenueOptimization.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.revenueOptimization.action}</p>
                  </div>
                  <div className="bg-emerald-50/50 p-2.5 border border-emerald-100 rounded text-[10px] font-mono text-emerald-900 mt-2">
                    <strong>Liquidity Impact:</strong> {data.aiRecommendations.revenueOptimization.impact}
                  </div>
                </div>
              )}

              {/* Card 11: Profit Optimization (Financial) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "financial") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 font-bold uppercase rounded">Financial</span>
                      <DollarSign className="w-4 h-4 text-emerald-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.profitOptimization.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.profitOptimization.action}</p>
                  </div>
                  <div className="bg-emerald-50/50 p-2.5 border border-emerald-100 rounded text-[10px] font-mono text-emerald-900 mt-2">
                    <strong>Margin Growth Impact:</strong> {data.aiRecommendations.profitOptimization.impact}
                  </div>
                </div>
              )}

              {/* Card 12: Resource Optimization (Operational) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "operational") && (
                <div className="bg-white border-2 border-slate-900 p-4 flex flex-col justify-between space-y-3 rounded hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 font-bold uppercase rounded">Operational</span>
                      <Clock className="w-4 h-4 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-xs text-brand-navy uppercase">{data.aiRecommendations.resourceOptimization.title}</h4>
                    <p className="text-[11px] text-slate-600 font-sans leading-tight">{data.aiRecommendations.resourceOptimization.action}</p>
                  </div>
                  <div className="bg-blue-50/50 p-2.5 border border-blue-100 rounded text-[10px] font-mono text-blue-900 mt-2">
                    <strong>Labor Efficiency Impact:</strong> {data.aiRecommendations.resourceOptimization.impact}
                  </div>
                </div>
              )}

              {/* Card 13: Risk Detection (Strategic) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "strategic") && (
                <div className="bg-white border-2 border-rose-900 p-4 flex flex-col justify-between space-y-3 rounded bg-rose-50/10 hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-rose-100 text-rose-800 px-2 py-0.5 font-bold uppercase rounded">Strategic Risk</span>
                      <AlertTriangle className="w-4 h-4 text-rose-600 animate-pulse" />
                    </div>
                    <h4 className="font-bold text-xs text-rose-950 uppercase">{data.aiRecommendations.riskDetection.title}</h4>
                    <p className="text-[11px] text-slate-700 font-sans leading-tight">{data.aiRecommendations.riskDetection.action}</p>
                  </div>
                  <div className="bg-rose-50/50 p-2.5 border border-rose-100 rounded text-[10px] font-mono text-rose-900 mt-2">
                    <strong>Failure Prevention Impact:</strong> {data.aiRecommendations.riskDetection.impact}
                  </div>
                </div>
              )}

              {/* Card 14: Business Opportunities (Strategic) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "strategic") && (
                <div className="bg-white border-2 border-indigo-900 p-4 flex flex-col justify-between space-y-3 rounded bg-indigo-50/10 hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-indigo-100 text-indigo-800 px-2 py-0.5 font-bold uppercase rounded">Strategic Opportunity</span>
                      <ArrowUpRight className="w-4 h-4 text-indigo-600" />
                    </div>
                    <h4 className="font-bold text-xs text-indigo-950 uppercase">{data.aiRecommendations.businessOpportunities.title}</h4>
                    <p className="text-[11px] text-slate-700 font-sans leading-tight">{data.aiRecommendations.businessOpportunities.action}</p>
                  </div>
                  <div className="bg-indigo-50/50 p-2.5 border border-indigo-100 rounded text-[10px] font-mono text-indigo-900 mt-2">
                    <strong>Enterprise Growth Impact:</strong> {data.aiRecommendations.businessOpportunities.impact}
                  </div>
                </div>
              )}

              {/* Card 15: Executive Recommendations (Strategic) */}
              {(recCategoryFilter === "all" || recCategoryFilter === "strategic") && (
                <div className="bg-white border-2 border-indigo-900 p-4 flex flex-col justify-between space-y-3 rounded bg-indigo-50/10 hover:shadow transition-shadow">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono bg-indigo-100 text-indigo-800 px-2 py-0.5 font-bold uppercase rounded">Strategic Opportunity</span>
                      <Brain className="w-4 h-4 text-indigo-600" />
                    </div>
                    <h4 className="font-bold text-xs text-indigo-950 uppercase">{data.aiRecommendations.executiveRecommendations.title}</h4>
                    <p className="text-[11px] text-slate-700 font-sans leading-tight">{data.aiRecommendations.executiveRecommendations.action}</p>
                  </div>
                  <div className="bg-indigo-50/50 p-2.5 border border-indigo-100 rounded text-[10px] font-mono text-indigo-900 mt-2">
                    <strong>Market Penetration Impact:</strong> {data.aiRecommendations.executiveRecommendations.impact}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
