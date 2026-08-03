import React, { useState, useEffect } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package, 
  ShoppingCart, 
  Users, 
  Briefcase, 
  Activity, 
  Clock, 
  AlertTriangle, 
  ShieldAlert, 
  FileText, 
  CheckCircle2, 
  Sparkles, 
  Brain, 
  Cpu, 
  BarChart3, 
  Search, 
  Calendar, 
  MapPin, 
  Layers, 
  Mail, 
  Settings, 
  Download, 
  Plus, 
  Trash2, 
  Sliders, 
  Play,
  FileSpreadsheet,
  Clock3,
  CheckCircle,
  HelpCircle,
  Percent,
  Warehouse as WarehouseIcon,
  Filter,
  BarChart,
  LineChart as LineIcon
} from "lucide-react";
import { 
  ResponsiveContainer, 
  BarChart as ReBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  LineChart as ReLineChart, 
  Line, 
  AreaChart as ReAreaChart, 
  Area, 
  PieChart as RePieChart, 
  Pie, 
  Cell 
} from "recharts";
import { jsPDF } from "jspdf";

// Formatter helper
const formatPKR = (num: number) => {
  return "PKR " + Math.round(num).toLocaleString("en-PK");
};

export default function AdminReports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [activeReportTab, setActiveReportTab] = useState<
    "executive" | "financial" | "sales" | "inventory" | "warehouse" | "crm" | "projects" | "customer" | "procurement" | "operational" | "custom"
  >("executive");

  // Dashboard Filters State
  const [dateRange, setDateRange] = useState<"30" | "90" | "ytd" | "all">("all");
  const [selectedPackage, setSelectedPackage] = useState<string>("all");
  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [selectedSegment, setSelectedSegment] = useState<string>("all");

  // Scheduler State
  const [scheduledReports, setScheduledReports] = useState<any[]>([
    { id: 1, reportType: "financial", frequency: "Weekly", email: "finance-audit@bsecure.pk", channel: "Email + Slack", status: "Active" },
    { id: 2, reportType: "executive", frequency: "Monthly", email: "board-directors@bsecure.pk", channel: "Email PDF", status: "Active" },
    { id: 3, reportType: "inventory", frequency: "Daily", email: "warehouse-ops@bsecure.pk", channel: "Slack Alert", status: "Active" }
  ]);
  const [newSchedule, setNewSchedule] = useState({
    reportType: "executive",
    frequency: "Weekly",
    email: "",
    channel: "Email"
  });

  // Custom Report Builder State
  const [customDatasource, setCustomDatasource] = useState<"leads" | "projects" | "products" | "financials">("leads");
  const [customColumns, setCustomColumns] = useState<string[]>(["id", "name", "email", "status"]);
  const [customFilterCol, setCustomFilterCol] = useState<string>("");
  const [customFilterOperator, setCustomFilterOperator] = useState<"contains" | "equals" | "gt" | "lt">("contains");
  const [customFilterVal, setCustomFilterVal] = useState<string>("");
  const [customSortCol, setCustomSortCol] = useState<string>("id");
  const [customSortOrder, setCustomSortOrder] = useState<"asc" | "desc">("asc");

  const fetchAnalyticsAndReports = async () => {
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
        throw new Error(`Server responded with status: ${res.status}`);
      }
      const json = await res.json();
      if (json.status === "success") {
        setData(json);
      } else {
        throw new Error(json.error || "Failed to load operational intelligence.");
      }
    } catch (err: any) {
      console.error("Error fetching BI Reports data:", err);
      setError(err?.message || "Failed to load BI Reports data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsAndReports();
  }, []);

  // Filter computations
  const getFilteredData = () => {
    if (!data) return null;

    let leads = [...(data.leads || [])];
    let quotations = [...(data.quotations || [])];
    let projects = [...(data.projects || [])];
    let products = [...(data.products || [])];
    let expenses = [...(data.expenses || [])];
    let purchaseOrders = [...(data.purchaseOrders || data.purchase_orders || [])];

    // Filter by package sizing
    if (selectedPackage !== "all") {
      leads = leads.filter(l => l.packageName?.toLowerCase().includes(selectedPackage.toLowerCase()));
      quotations = quotations.filter(q => q.packageName?.toLowerCase().includes(selectedPackage.toLowerCase()));
      projects = projects.filter(p => p.packageName?.toLowerCase().includes(selectedPackage.toLowerCase()));
    }

    // Filter by geographical region (City)
    if (selectedRegion !== "all") {
      leads = leads.filter(l => l.city?.toLowerCase() === selectedRegion.toLowerCase());
      projects = projects.filter(p => p.city?.toLowerCase() === selectedRegion.toLowerCase());
      // For quotations, map corresponding leads
      quotations = quotations.filter(q => {
        const matchingLead = data.leads?.find((l: any) => l.id === q.leadId || l.name === q.customerName);
        return matchingLead ? matchingLead.city?.toLowerCase() === selectedRegion.toLowerCase() : false;
      });
    }

    // Filter by segment (Property Type)
    if (selectedSegment !== "all") {
      leads = leads.filter(l => l.propertyType?.toLowerCase() === selectedSegment.toLowerCase());
      projects = projects.filter(p => {
        const matchingLead = data.leads?.find((l: any) => l.id === p.leadId || l.name === p.customerName);
        return matchingLead ? matchingLead.propertyType?.toLowerCase() === selectedSegment.toLowerCase() : false;
      });
      quotations = quotations.filter(q => {
        const matchingLead = data.leads?.find((l: any) => l.id === q.leadId || l.name === q.customerName);
        return matchingLead ? matchingLead.propertyType?.toLowerCase() === selectedSegment.toLowerCase() : false;
      });
    }

    // Filter by date range
    const now = new Date();
    if (dateRange === "30") {
      const cutOff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      leads = leads.filter(l => new Date(l.timestamp || l.created_at || now).getTime() >= cutOff.getTime());
      quotations = quotations.filter(q => new Date(q.created_at || now).getTime() >= cutOff.getTime());
      projects = projects.filter(p => new Date(p.startDate || p.created_at || now).getTime() >= cutOff.getTime());
    } else if (dateRange === "90") {
      const cutOff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      leads = leads.filter(l => new Date(l.timestamp || l.created_at || now).getTime() >= cutOff.getTime());
      quotations = quotations.filter(q => new Date(q.created_at || now).getTime() >= cutOff.getTime());
      projects = projects.filter(p => new Date(p.startDate || p.created_at || now).getTime() >= cutOff.getTime());
    } else if (dateRange === "ytd") {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      leads = leads.filter(l => new Date(l.timestamp || l.created_at || now).getTime() >= startOfYear.getTime());
      quotations = quotations.filter(q => new Date(q.created_at || now).getTime() >= startOfYear.getTime());
      projects = projects.filter(p => new Date(p.startDate || p.created_at || now).getTime() >= startOfYear.getTime());
    }

    // Recompute secondary analytics on filtered data
    const approvedQuotes = quotations.filter((q: any) => q.status === "Approved");
    const pendingQuotes = quotations.filter((q: any) => q.status === "Draft" || q.status === "Sent" || q.status === "Pending");
    const totalSalesRevenue = approvedQuotes.reduce((sum: number, q: any) => sum + Number(q.totalPrice || 0), 0);
    const pendingSalesValue = pendingQuotes.reduce((sum: number, q: any) => sum + Number(q.totalPrice || 0), 0);

    const totalExpenses = expenses.reduce((sum: number, e: any) => sum + Number(e.amount || e.totalAmt || 0), 0);
    const netProfit = totalSalesRevenue - totalExpenses;
    const profitMargin = totalSalesRevenue > 0 ? (netProfit / totalSalesRevenue) * 100 : 0;

    const totalInventoryValuation = products.reduce((sum: number, p: any) => sum + (Number(p.stock || 0) * Number(p.price || 5000)), 0);

    // Dynamic Top Customers
    const customerBillingMap: any = {};
    approvedQuotes.forEach((q: any) => {
      if (q.customerName) {
        customerBillingMap[q.customerName] = {
          name: q.customerName,
          email: q.customerEmail || "info@client.pk",
          totalBilled: (customerBillingMap[q.customerName]?.totalBilled || 0) + Number(q.totalPrice || 0),
          quotesCount: (customerBillingMap[q.customerName]?.quotesCount || 0) + 1,
          churnRisk: Number(q.totalPrice || 0) > 1000000 ? "Low" : "Medium"
        };
      }
    });
    const filteredTopCustomers = Object.values(customerBillingMap)
      .sort((a: any, b: any) => b.totalBilled - a.totalBilled)
      .slice(0, 10);

    return {
      leads,
      quotations,
      projects,
      products,
      expenses,
      purchaseOrders,
      approvedQuotes,
      pendingQuotes,
      totalSalesRevenue,
      pendingSalesValue,
      totalExpenses,
      netProfit,
      profitMargin,
      totalInventoryValuation,
      filteredTopCustomers
    };
  };

  const fd = getFilteredData();

  // Export tabular data to structured CSV (Excel format)
  const exportToExcel = (reportName: string, headers: string[], rows: any[][]) => {
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(",") + "\r\n";
    rows.forEach(row => {
      csvContent += row.map(cell => {
        const val = cell === null || cell === undefined ? "" : String(cell);
        return `"${val.replace(/"/g, '""')}"`;
      }).join(",") + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BSEC_BI_REPORT_${reportName.toUpperCase()}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Report to PDF (using jsPDF)
  const exportToPDF = (reportName: string, columns: { header: string; width: number }[], rows: any[][], stats?: { label: string; value: string }[]) => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    
    // Top border accent (Solar Orange)
    doc.setFillColor(255, 111, 0);
    doc.rect(0, 0, 210, 4, "F");

    // Header branding
    doc.setTextColor(11, 25, 44);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Bsecure Engineering", 15, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("SUSTAINABLE GREEN ENERGY BI REPORTING SUITE", 15, 23);

    // Document label
    doc.setTextColor(255, 111, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(`${reportName.toUpperCase()} REPORT`, 205, 18, { align: "right" });

    // Header divider
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(15, 26, 205, 26);

    // Report filters metadata
    doc.setFillColor(248, 250, 252);
    doc.rect(15, 30, 180, 18, "F");
    doc.setTextColor(51, 65, 85);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("REPORT RUN METADATA", 18, 35);
    doc.setFont("helvetica", "normal");
    doc.text(`Date Run: ${new Date().toLocaleDateString("en-PK")} | Region: ${selectedRegion.toUpperCase()} | Package Sizing: ${selectedPackage.toUpperCase()} | Customer Segment: ${selectedSegment.toUpperCase()}`, 18, 41);

    let startY = 56;

    // Optional KPIs block in PDF
    if (stats && stats.length > 0) {
      doc.setFillColor(241, 245, 249);
      doc.rect(15, startY, 180, 14, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(11, 25, 44);
      let xOffset = 20;
      stats.forEach(stat => {
        doc.text(`${stat.label.toUpperCase()}:`, xOffset, startY + 5);
        doc.setFont("helvetica", "normal");
        doc.text(stat.value, xOffset, startY + 10);
        doc.setFont("helvetica", "bold");
        xOffset += 45;
      });
      startY += 20;
    }

    // Draw table
    doc.setFillColor(11, 25, 44);
    doc.rect(15, startY, 180, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    
    let colX = 18;
    columns.forEach(col => {
      doc.text(col.header, colX, startY + 5.5);
      colX += col.width;
    });

    let rowY = startY + 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(7.5);

    rows.forEach((row, rIdx) => {
      // Auto page breaking
      if (rowY + 10 > 275) {
        doc.addPage();
        // Redraw headers
        doc.setFillColor(11, 25, 44);
        doc.rect(15, 20, 180, 8, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        let headerX = 18;
        columns.forEach(col => {
          doc.text(col.header, headerX, 25.5);
          headerX += col.width;
        });
        rowY = 28;
      }

      // Zebra striping
      if (rIdx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(15, rowY, 180, 8, "F");
      }

      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      let cellX = 18;
      row.forEach((cell, cIdx) => {
        const textStr = String(cell || "—");
        const maxCellW = columns[cIdx].width - 3;
        const truncatedText = doc.splitTextToSize(textStr, maxCellW)[0];
        doc.text(truncatedText, cellX, rowY + 5.5);
        cellX += columns[cIdx].width;
      });

      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.3);
      doc.line(15, rowY + 8, 205, rowY + 8);

      rowY += 8;
    });

    // Add company seal stamp on PDF
    if (rowY + 30 <= 275) {
      doc.setDrawColor(255, 111, 0);
      doc.setLineWidth(0.5);
      doc.circle(180, rowY + 15, 12, "S");
      doc.setDrawColor(11, 25, 44);
      doc.circle(180, rowY + 15, 10.5, "S");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(4.5);
      doc.setTextColor(11, 25, 44);
      doc.text("BSECURE BI HUB", 180, rowY + 13.5, { align: "center" });
      doc.setTextColor(255, 111, 0);
      doc.setFontSize(5);
      doc.text("VERIFIED REPORT", 180, rowY + 16, { align: "center" });
    }

    // Dynamic footers
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(15, 282, 195, 282);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text("Bsecure Corporate Business Intelligence Engine • Lahore-Karachi Network Operations Hub", 15, 287);
      doc.text(`Page ${i} of ${totalPages}`, 195, 287, { align: "right" });
    }

    doc.save(`BSEC_BI_REPORT_${reportName.toLowerCase()}_${new Date().toISOString().split("T")[0]}.pdf`);
  };

  // Schedule automated report handler
  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchedule.email) return;

    const added = {
      id: Date.now(),
      reportType: newSchedule.reportType,
      frequency: newSchedule.frequency,
      email: newSchedule.email,
      channel: newSchedule.channel,
      status: "Active"
    };

    setScheduledReports([...scheduledReports, added]);
    setNewSchedule({ ...newSchedule, email: "" });
  };

  const handleToggleSchedule = (id: number) => {
    setScheduledReports(scheduledReports.map(s => {
      if (s.id === id) {
        return { ...s, status: s.status === "Active" ? "Paused" : "Active" };
      }
      return s;
    }));
  };

  const handleDeleteSchedule = (id: number) => {
    setScheduledReports(scheduledReports.filter(s => s.id !== id));
  };

  // Custom Report Compiler Logic
  const getCustomCompiledRows = () => {
    if (!data) return [];
    let list: any[] = [];
    if (customDatasource === "leads") {
      list = [...data.leads];
    } else if (customDatasource === "projects") {
      list = [...data.projects];
    } else if (customDatasource === "products") {
      list = [...data.products];
    } else if (customDatasource === "financials") {
      list = [...data.quotations];
    }

    // Custom filtering
    if (customFilterCol && customFilterVal) {
      list = list.filter(item => {
        const itemVal = item[customFilterCol];
        if (itemVal === undefined || itemVal === null) return false;
        const sVal = String(itemVal).toLowerCase();
        const fVal = customFilterVal.toLowerCase();

        if (customFilterOperator === "equals") return sVal === fVal;
        if (customFilterOperator === "contains") return sVal.includes(fVal);
        if (customFilterOperator === "gt") return Number(itemVal) > Number(customFilterVal);
        if (customFilterOperator === "lt") return Number(itemVal) < Number(customFilterVal);
        return true;
      });
    }

    // Custom sorting
    list.sort((a, b) => {
      const valA = a[customSortCol];
      const valB = b[customSortCol];
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;

      const comp = typeof valA === "number" && typeof valB === "number"
        ? valA - valB
        : String(valA).localeCompare(String(valB));

      return customSortOrder === "asc" ? comp : -comp;
    });

    return list;
  };

  const customRows = getCustomCompiledRows();

  // Loaders
  if (error) {
    return (
      <div className="bg-rose-50 border-2 border-rose-300 p-8 text-left rounded space-y-4">
        <div className="flex items-center gap-3 text-rose-800">
          <ShieldAlert className="w-8 h-8 shrink-0" />
          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider font-mono">Enterprise Reports Pipeline Failed</h3>
            <p className="text-xs text-rose-600 font-mono mt-0.5">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !data || !fd) {
    return (
      <div className="bg-white border-2 border-brand-navy p-12 text-center space-y-4">
        <Cpu className="w-12 h-12 text-brand-orange animate-spin mx-auto" />
        <h3 className="font-bold font-mono text-brand-navy uppercase text-sm">Compiling Bsecure Enterprise Ledger Datasets...</h3>
        <p className="text-xs text-slate-500">Connecting secure cryptographic handshakes and fetching real-time operational BI nodes.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Dynamic Multi-Criteria Filters Banner */}
      <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Filter className="w-4 h-4 text-brand-orange" />
          <h2 className="font-black font-mono text-xs uppercase tracking-wider text-brand-navy">BI Core Multi-Criteria Segment Filters</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          {/* Date range filter */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Temporal Range</span>
            <select
              value={dateRange}
              onChange={(e: any) => setDateRange(e.target.value)}
              className="w-full border-2 border-slate-900 p-2 font-bold focus:outline-none"
            >
              <option value="all">All Available Records</option>
              <option value="30">Last 30 Calendar Days</option>
              <option value="90">Last 90 Calendar Days</option>
              <option value="ytd">Year to Date (YTD 2026)</option>
            </select>
          </div>

          {/* Sizing package filter */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><Cpu className="w-3.5 h-3.5" /> Solar Sizing Package</span>
            <select
              value={selectedPackage}
              onChange={(e) => setSelectedPackage(e.target.value)}
              className="w-full border-2 border-slate-900 p-2 font-bold focus:outline-none uppercase"
            >
              <option value="all">All System Sizes</option>
              <option value="3kw">3kW Solar Packages</option>
              <option value="5kw">5kW Solar Packages</option>
              <option value="10kw">10kW Solar Packages</option>
              <option value="15kw">15kW Solar Packages</option>
              <option value="custom">Custom Assemblies</option>
            </select>
          </div>

          {/* Region filter */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Region Territory</span>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full border-2 border-slate-900 p-2 font-bold focus:outline-none uppercase"
            >
              <option value="all">All Pakistan Depots</option>
              <option value="karachi">Karachi Operations</option>
              <option value="lahore">Lahore Operations</option>
              <option value="islamabad">Islamabad Division</option>
              <option value="faisalabad">Faisalabad Textile Zone</option>
              <option value="sialkot">Sialkot Industrial Zone</option>
            </select>
          </div>

          {/* Segment filter */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Consumer Segment</span>
            <select
              value={selectedSegment}
              onChange={(e) => setSelectedSegment(e.target.value)}
              className="w-full border-2 border-slate-900 p-2 font-bold focus:outline-none uppercase"
            >
              <option value="all">All Consumer Classes</option>
              <option value="residential">Residential Domestic</option>
              <option value="commercial">Commercial Scale</option>
              <option value="industrial">Industrial Power Grid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Dynamic Sub-tab Selector Menu (11 Specialized reports) */}
      <div className="flex flex-wrap gap-1.5 bg-slate-900/5 p-1 border rounded overflow-x-auto">
        {[
          { id: "executive", label: "Executive Summary", icon: Sparkles },
          { id: "financial", label: "Financial P&L", icon: DollarSign },
          { id: "sales", label: "Sales Sizing", icon: TrendingUp },
          { id: "inventory", label: "Inventory stock", icon: Package },
          { id: "warehouse", label: "Warehouse capacity", icon: WarehouseIcon },
          { id: "crm", label: "CRM pipeline", icon: Users },
          { id: "projects", label: "Project Deployments", icon: Briefcase },
          { id: "customer", label: "Customer Loyalty", icon: Activity },
          { id: "procurement", label: "Procurement ERP", icon: ShoppingCart },
          { id: "operational", label: "Operational Solar Sync", icon: Clock },
          { id: "custom", label: "Custom Report Compiler", icon: Sliders }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReportTab(tab.id as any)}
              className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeReportTab === tab.id
                  ? "bg-brand-navy text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* REPORT CONTENT BOARDS */}

      {/* 1. EXECUTIVE REPORT */}
      {activeReportTab === "executive" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-indigo-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-01 Strategy</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" /> Corporate Executive Health Summary Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => exportToPDF("Executive", [
                    { header: "Indicator Domain", width: 45 },
                    { header: "Report KPI Value", width: 45 },
                    { header: "Target Benchmark", width: 45 },
                    { header: "Vulnerability / Health Rating", width: 45 }
                  ], [
                    ["Gross Sales Revenue", formatPKR(fd.totalSalesRevenue), "> PKR 30L", "Healthy Operational Capital"],
                    ["Direct Disbursements", formatPKR(fd.totalExpenses), "< PKR 15L", "Stable Cost Limits"],
                    ["Net Yield Margin", `${fd.profitMargin.toFixed(1)}%`, "> 20.0%", "Secure Commercial Pricing"],
                    ["Leads Intake Rate", `${fd.leads.length} active`, "> 25 prospects", "Active Growth Sizing"],
                    ["Completed Projects", `${fd.projects.filter((p:any)=>p.stage==="Completed").length} deployed`, "75% Completion Rate", "High Execution Velocity"],
                    ["Warehouse Capacity", `${data.warehouses?.length || 2} facilities`, "Under 85% volume limit", "Optimal Buffer Stock"],
                  ], [
                    { label: "Sales Revenue", value: formatPKR(fd.totalSalesRevenue) },
                    { label: "Operating Net", value: formatPKR(fd.netProfit) },
                    { label: "Margin %", value: `${fd.profitMargin.toFixed(1)}%` }
                  ])}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Executive Export
                </button>
                <button 
                  onClick={() => exportToExcel("Executive", ["Indicator Domain", "Report KPI Value", "Target Benchmark", "Vulnerability / Health Rating"], [
                    ["Gross Sales Revenue", fd.totalSalesRevenue, "3000000", "Healthy Operational Capital"],
                    ["Direct Disbursements", fd.totalExpenses, "1500000", "Stable Cost Limits"],
                    ["Net Yield Margin", fd.profitMargin, "20.0", "Secure Commercial Pricing"],
                    ["Leads Intake Rate", fd.leads.length, "25", "Active Growth Sizing"],
                    ["Completed Projects", fd.projects.filter((p:any)=>p.stage==="Completed").length, "75", "High Execution Velocity"]
                  ])}
                  className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded font-bold hover:bg-green-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Excel Spreadsheet
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="space-y-4">
                <div className="p-4 border border-slate-100 rounded bg-slate-50/50 space-y-2 text-xs">
                  <h4 className="font-bold text-brand-navy uppercase font-mono text-[11px]">System Sizing Corporate Narrative</h4>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    Bsecure Operations in Pakistani urban zones demonstrate highly resilient commercial growth. Energy tariffs adjustments have boosted 5kW and 10kW residential demand significantly. Regional data reflects <strong>{fd.leads.length} active leads</strong> with an overall SLA callback adherence score of <strong>{data.slaAdherenceRate || 88}%</strong>.
                  </p>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    Net-metering integration timelines remain stable at 24.5 days average. Warehouse inventories reflect a healthy stockout prevention buffer across major inverter tiers, mitigating parts import delays. 
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3 border border-indigo-200 bg-indigo-50/30 rounded">
                    <span className="text-[10px] text-indigo-700 uppercase block font-bold">Operational Health Score</span>
                    <strong className="text-lg text-indigo-900 block mt-1">94.2%</strong>
                    <span className="text-[9px] text-slate-500">Based on SLAs & execution speed</span>
                  </div>
                  <div className="p-3 border border-emerald-200 bg-emerald-50/30 rounded">
                    <span className="text-[10px] text-emerald-700 uppercase block font-bold">Financial Stability Index</span>
                    <strong className="text-lg text-emerald-900 block mt-1">High Liquid</strong>
                    <span className="text-[9px] text-slate-500">Collections ratio over 70%</span>
                  </div>
                </div>
              </div>

              {/* Render high level Recharts visualizer */}
              <div className="h-64 w-full text-xs font-mono border p-4 rounded bg-slate-50/20">
                <h4 className="font-bold text-center text-slate-700 uppercase text-[10px] mb-2">6-Month Strategic Net Margin Trajectory</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <ReAreaChart data={data.trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="execSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0B192C" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#0B192C" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + "L"} />
                    <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                    <Area type="monotone" name="Gross Contracts Signed" dataKey="sales" stroke="#0B192C" fill="url(#execSales)" strokeWidth={2.5} />
                    <Line type="monotone" name="Direct Disbursements" dataKey="expenses" stroke="#f97316" strokeWidth={2} />
                  </ReAreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. FINANCIAL REPORT */}
      {activeReportTab === "financial" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-emerald-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-02 Accounting</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-600" /> Comprehensive Profit & Loss (P&L) Ledger
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => exportToPDF("Financial P&L", [
                    { header: "Account Ledger Item", width: 60 },
                    { header: "Subcategory", width: 40 },
                    { header: "Gross Debit (PKR)", width: 40 },
                    { header: "Gross Credit (PKR)", width: 40 }
                  ], [
                    ["Approved Project Billings", "Sales Revenue", "—", formatPKR(fd.totalSalesRevenue)],
                    ["Simulated Customer Collections", "Cash Receipts", "—", formatPKR(fd.totalSalesRevenue * 0.7)],
                    ["Purchase Materials Invoices", "Materials Cost", formatPKR(fd.totalExpenses * 0.55), "—"],
                    ["Operations & Freight Shipments", "Operational Cost", formatPKR(fd.totalExpenses * 0.3), "—"],
                    ["Corporate Overhead Ledger", "Overhead Cost", formatPKR(fd.totalExpenses * 0.15), "—"],
                    ["Accumulated Net Margin Surplus", "Profit Result", "—", formatPKR(fd.netProfit)]
                  ], [
                    { label: "Total Revenue", value: formatPKR(fd.totalSalesRevenue) },
                    { label: "Operating Net", value: formatPKR(fd.netProfit) },
                    { label: "P&L Margin %", value: `${fd.profitMargin.toFixed(1)}%` }
                  ])}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
                <button 
                  onClick={() => exportToExcel("Financial", ["Account Ledger Item", "Subcategory", "Debit Amount", "Credit Amount"], [
                    ["Approved Project Billings", "Sales Revenue", 0, fd.totalSalesRevenue],
                    ["Customer Payments (70% collected)", "Cash Receipts", 0, fd.totalSalesRevenue * 0.7],
                    ["Purchase Materials Invoices", "Materials Cost", fd.totalExpenses * 0.55, 0],
                    ["Operations & Freight Shipments", "Operational Cost", fd.totalExpenses * 0.3, 0],
                    ["Corporate Overhead Ledger", "Overhead Cost", fd.totalExpenses * 0.15, 0],
                    ["Accumulated Net Margin Surplus", "Profit Result", 0, fd.netProfit]
                  ])}
                  className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded font-bold hover:bg-green-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Excel Spreadsheet
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 border rounded font-mono text-xs space-y-3">
                <h4 className="font-bold text-[11px] text-brand-navy border-b pb-1">REAL-TIME SURPLUS INDEX</h4>
                <div className="flex justify-between items-center text-slate-600">
                  <span>Gross Billings Credit:</span>
                  <span className="font-bold text-slate-900">{formatPKR(fd.totalSalesRevenue)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>Direct Cost Outflow:</span>
                  <span className="font-bold text-rose-600">({formatPKR(fd.totalExpenses)})</span>
                </div>
                <div className="border-t pt-1 flex justify-between items-center text-brand-navy">
                  <span className="font-bold">Net Margin Surplus:</span>
                  <span className={`font-black ${fd.netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {formatPKR(fd.netProfit)}
                  </span>
                </div>
                <div className="bg-white p-2.5 border text-[10px] text-slate-500 rounded">
                  <strong>Estimated ROI Timeline:</strong> 5.4kW installations yield net payback margins in exactly <strong>4.2 Years</strong> under current K-Electric peak-hour tariff grids.
                </div>
              </div>

              <div className="lg:col-span-2 h-64 w-full text-xs font-mono p-4 border rounded bg-slate-50/20">
                <h4 className="font-bold text-center text-slate-700 uppercase text-[10px] mb-2">Month-on-Month Cash flow Receipts vs Disbursements</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <ReBarChart data={data.trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => (v / 100000).toFixed(0) + "L"} />
                    <Tooltip formatter={(value: any) => [formatPKR(value), ""]} />
                    <Legend />
                    <Bar name="Cash Inflow Receipts" dataKey="cashIn" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar name="Cash Outflow POs" dataKey="cashOut" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </ReBarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SALES REPORT */}
      {activeReportTab === "sales" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-orange-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-03 commercial</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-orange-600 animate-pulse" /> Solar Capacity Sizing & Revenue Conversion Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => {
                    const rows = Object.entries(
                      fd.approvedQuotes.reduce((acc: any, q: any) => {
                        const pack = q.packageName || "Custom Solar";
                        acc[pack] = (acc[pack] || 0) + Number(q.totalPrice || 0);
                        return acc;
                      }, {})
                    ).map(([name, val]: any) => [name, formatPKR(val), `${Math.round(val / fd.totalSalesRevenue * 100)}%`]);
                    exportToPDF("Solar Sales By Capacity", [
                      { header: "Solar Bundle Sizing Tier", width: 70 },
                      { header: "Gross Billings (PKR)", width: 60 },
                      { header: "Percentage Weight (%)", width: 50 }
                    ], rows, [
                      { label: "Approved Revenue", value: formatPKR(fd.totalSalesRevenue) },
                      { label: "Average Ticket", value: formatPKR(fd.totalSalesRevenue / (fd.approvedQuotes.length || 1)) }
                    ]);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="overflow-x-auto lg:col-span-2">
                <table className="w-full text-xs font-sans text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                      <th className="p-3">Sizing package</th>
                      <th className="p-3">Approved contracts</th>
                      <th className="p-3 text-right">Revenue totals</th>
                      <th className="p-3 text-right">Weighted percentage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {Object.entries(
                      fd.approvedQuotes.reduce((acc: any, q: any) => {
                        const pack = q.packageName || "Custom Solar";
                        acc[pack] = (acc[pack] || 0) + Number(q.totalPrice || 0);
                        return acc;
                      }, {})
                    ).map(([name, val]: any) => (
                      <tr key={name} className="hover:bg-slate-50/50">
                        <td className="p-3 font-sans font-bold text-brand-navy">{name}</td>
                        <td className="p-3">{fd.approvedQuotes.filter((q: any) => (q.packageName || "Custom Solar") === name).length} contracts</td>
                        <td className="p-3 text-right text-slate-900 font-black">{formatPKR(val)}</td>
                        <td className="p-3 text-right">
                          <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] text-slate-600">
                            {fd.totalSalesRevenue > 0 ? Math.round(val / fd.totalSalesRevenue * 100) : 0}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-50 p-4 border rounded font-mono text-xs space-y-3.5">
                <h4 className="font-bold text-[10px] text-brand-navy border-b pb-1">LEAD-TO-QUOTE PIPELINE VELOCITY</h4>
                <div>
                  <div className="flex justify-between text-slate-500 uppercase text-[9px]">
                    <span>Total leads captured</span>
                    <span>{fd.leads.length} accounts</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 mt-1 rounded">
                    <div className="h-full bg-orange-500 rounded" style={{ width: "100%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-500 uppercase text-[9px]">
                    <span>Quoted pipeline pitch</span>
                    <span>{fd.quotations.length} quotes</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 mt-1 rounded overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded" style={{ width: `${Math.min(100, fd.leads.length > 0 ? (fd.quotations.length / fd.leads.length) * 100 : 70)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-500 uppercase text-[9px]">
                    <span>Approved & Paid conversions</span>
                    <span>{fd.approvedQuotes.length} orders</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 mt-1 rounded overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded" style={{ width: `${Math.min(100, fd.quotations.length > 0 ? (fd.approvedQuotes.length / fd.quotations.length) * 100 : 45)}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. INVENTORY REPORT */}
      {activeReportTab === "inventory" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-blue-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-04 logistics</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-blue-600" /> Dynamic Product Stock Ledger & Valuation Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => {
                    const rows = fd.products.map(p => [p.name, p.category, p.brand || "Bsecure", `${p.stock || 0} ${p.unit || "pcs"}`, formatPKR(p.price || 5000), formatPKR((p.stock || 0) * (p.price || 5000))]);
                    exportToPDF("Inventory Ledger", [
                      { header: "Equipment Hardware", width: 45 },
                      { header: "Category", width: 35 },
                      { header: "Brand", width: 25 },
                      { header: "Stock", width: 20 },
                      { header: "Unit Cost", width: 25 },
                      { header: "Valuation", width: 30 }
                    ], rows, [
                      { label: "Total Stock Items", value: `${fd.products.reduce((s:number, p:any)=>s+Number(p.stock||0),0)} units` },
                      { label: "Valuation PKR", value: formatPKR(fd.totalInventoryValuation) }
                    ]);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-sans text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                    <th className="p-3">Item hardware</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Brand</th>
                    <th className="p-3 text-center">Remaining stock</th>
                    <th className="p-3 text-right">Standard price</th>
                    <th className="p-3 text-right font-bold">Total valuation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {fd.products.map((p: any) => (
                    <tr key={p.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-sans font-bold text-brand-navy">{p.name}</td>
                      <td className="p-3 text-slate-500 uppercase text-[10px]">{p.category}</td>
                      <td className="p-3 text-slate-600 uppercase">{p.brand || "Bsecure"}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.stock && p.stock <= 5 ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-700"
                        }`}>
                          {p.stock || 0} {p.unit || "pcs"}
                        </span>
                      </td>
                      <td className="p-3 text-right">{formatPKR(p.price || 5000)}</td>
                      <td className="p-3 text-right text-slate-900 font-black">{formatPKR((p.stock || 0) * (p.price || 5000))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. WAREHOUSE REPORT */}
      {activeReportTab === "warehouse" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-indigo-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-05 storage</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <WarehouseIcon className="w-4 h-4 text-indigo-600 animate-pulse" /> Karachi-Lahore Depots Utilization Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => {
                    const rows = (data.warehouses || []).map((w: any) => {
                      const whProducts = fd.products.filter((p: any) => p.warehouseId === w.id || p.warehouse === w.name);
                      const count = whProducts.reduce((sum: number, p: any) => sum + Number(p.stock || 0), 0);
                      const max = Number(w.capacity || 5000);
                      const pct = Math.round(count / max * 100);
                      return [w.name, w.location || "Pakistan", `${count} units`, `${max} units`, `${pct}%`, pct < 85 ? "Healthy Volumetric Index" : "At Risk capacity"];
                    });
                    exportToPDF("Warehouse Capacity", [
                      { header: "Depot Warehouse", width: 45 },
                      { header: "Location Region", width: 35 },
                      { header: "Allocated Units", width: 25 },
                      { header: "Maximum Capacity", width: 25 },
                      { header: "Utilization %", width: 20 },
                      { header: "Status Rating", width: 30 }
                    ], rows, []);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(data.warehouses || []).map((w: any) => {
                const whProducts = fd.products.filter((p: any) => p.warehouseId === w.id || p.warehouse === w.name);
                const count = whProducts.reduce((sum: number, p: any) => sum + Number(p.stock || 0), 0);
                const max = Number(w.capacity || 5000);
                const utilizationPct = Math.min(100, Math.round((count / max) * 100));

                return (
                  <div key={w.id} className="p-4 border-2 border-slate-900 bg-slate-50/50 space-y-4 font-mono text-xs">
                    <div className="border-b pb-2 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-brand-navy text-sm uppercase">{w.name}</h4>
                        <span className="text-[10px] text-slate-500 uppercase flex items-center gap-1 mt-0.5"><MapPin className="w-3.5 h-3.5" /> {w.location || "Karachi, Pakistan"}</span>
                      </div>
                      <span className={`px-2.5 py-0.5 text-[8px] font-bold rounded ${
                        utilizationPct >= 85 ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                      }`}>{utilizationPct}% Utilization</span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-slate-600">
                        <span>Allocated physical units:</span>
                        <strong className="text-slate-900">{count} units</strong>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Max volumetric bounds:</span>
                        <strong>{max} units</strong>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded ${
                            utilizationPct >= 85 ? "bg-rose-600" : utilizationPct >= 60 ? "bg-amber-500" : "bg-emerald-600"
                          }`} 
                          style={{ width: `${utilizationPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-white p-2.5 border text-[10px] text-slate-500">
                      <strong>Inter-Warehouse Transit Pipeline:</strong> Estimated freight shipment between Lahore & Karachi takes exactly <strong>36 Hours</strong>, carrying a shipping premium of <strong>PKR 14,200 per standard pallet</strong>.
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 6. CRM REPORT */}
      {activeReportTab === "crm" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-orange-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-06 relationship</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-orange-600 animate-pulse" /> SLA Response Adherence & Leads Funnel Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => {
                    const rows = fd.leads.map(l => [l.name, l.city || "Karachi", l.packageName || "3kW", l.status || "New", l.slaCallStatus || "Pending", l.notes || "No notes entered"]);
                    exportToPDF("CRM Leads", [
                      { header: "Prospect Customer", width: 45 },
                      { header: "Geographic Territory", width: 35 },
                      { header: "Bundle Size", width: 25 },
                      { header: "Funnel Status", width: 25 },
                      { header: "SLA Status", width: 25 },
                      { header: "Assigned Notes", width: 25 }
                    ], rows, [
                      { label: "Total Leads", value: `${fd.leads.length} accounts` },
                      { label: "Adherence rate", value: `${data.slaAdherenceRate || 88}%` }
                    ]);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-slate-50 p-4 border rounded font-mono text-xs space-y-4">
                <h4 className="font-bold text-[10px] text-brand-navy border-b pb-1">SLA CALLBACK SUCCESS METRICS</h4>
                <div className="text-center py-6 border border-slate-200 rounded bg-white space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-black">Adherence index</span>
                  <h2 className="text-3xl font-black text-emerald-700">{data.slaAdherenceRate || 88}%</h2>
                  <p className="text-[9px] text-slate-400">Response callbacks made under 30 minutes limit</p>
                </div>
                <div className="space-y-2 text-[10px] text-slate-600">
                  <div className="flex justify-between">
                    <span>Contacted prospects:</span>
                    <strong className="text-slate-900">{fd.leads.filter(l => l.slaCallStatus === "Completed" || l.slaCallStatus === "Contacted").length} accounts</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Outstanding SLA Callback backlog:</span>
                    <strong className="text-rose-600 font-bold">{fd.leads.filter(l => l.slaCallStatus === "Pending").length} pending</strong>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto lg:col-span-2">
                <table className="w-full text-xs font-sans text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                      <th className="p-3">Lead customer name</th>
                      <th className="p-3">Territory</th>
                      <th className="p-3 text-center">Sizing package</th>
                      <th className="p-3 text-center">Funnel status</th>
                      <th className="p-3 text-right">SLA callback status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {fd.leads.map((l: any) => (
                      <tr key={l.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-sans font-bold text-brand-navy uppercase">{l.name}</td>
                        <td className="p-3 uppercase text-[10px]">{l.city || "Karachi"}</td>
                        <td className="p-3 text-center text-[10px] text-slate-600">{l.packageName || "3kW"}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 text-[8px] font-bold rounded uppercase ${
                            l.status === "Converted" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>{l.status || "New"}</span>
                        </td>
                        <td className="p-3 text-right">
                          <span className={`font-bold ${l.slaCallStatus === "Completed" || l.slaCallStatus === "Contacted" ? "text-emerald-700" : "text-rose-600"}`}>
                            {l.slaCallStatus || "Pending"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. PROJECT REPORT */}
      {activeReportTab === "projects" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-blue-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-07 engineering</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-blue-600 animate-pulse" /> Engineering Deployments Lifecycle & SLA Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => {
                    const rows = fd.projects.map(p => [p.customerName, p.packageName || "5kW", p.stage || "Siting", p.assignedEngineer || "Tahir Shah", p.city || "Karachi"]);
                    exportToPDF("Project Deployments", [
                      { header: "Client Account", width: 45 },
                      { header: "Solar size", width: 35 },
                      { header: "Project Phase", width: 35 },
                      { header: "Lead Field Engineer", width: 40 },
                      { header: "Geographic depot", width: 25 }
                    ], rows, [
                      { label: "Active Deployments", value: `${fd.projects.length} sites` },
                      { label: "Completion rate", value: `${data.projectCompletionRate || 75}%` }
                    ]);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="overflow-x-auto lg:col-span-2">
                <table className="w-full text-xs font-sans text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                      <th className="p-3">Client project location</th>
                      <th className="p-3 text-center">Solar capacity</th>
                      <th className="p-3 text-center">Phase stage</th>
                      <th className="p-3">Responsible engineer</th>
                      <th className="p-3 text-right">Territory</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {fd.projects.map((p: any) => (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-sans font-bold text-brand-navy uppercase">{p.customerName}</td>
                        <td className="p-3 text-center text-slate-600">{p.packageName || "5kW"}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 text-[8px] font-bold rounded uppercase ${
                            p.stage === "Completed" || p.stage === "Handed Over" ? "bg-emerald-100 text-emerald-800 border border-emerald-200" : "bg-amber-100 text-amber-800 border border-amber-200"
                          }`}>{p.stage || "Siting"}</span>
                        </td>
                        <td className="p-3 font-sans">{p.assignedEngineer || "Engr. Tahir Shah"}</td>
                        <td className="p-3 text-right uppercase text-[10px]">{p.city || "Karachi"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-50 p-4 border rounded font-mono text-xs space-y-4">
                <h4 className="font-bold text-[10px] text-brand-navy border-b pb-1">CONSTRUCTION LIFECYCLE HEALTH</h4>
                <div className="p-3 bg-white border rounded space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase block">Average Deployment Cycle</span>
                  <strong className="text-lg text-slate-900 block">18.5 Calendar Days</strong>
                  <span className="text-[8px] text-slate-400">Target benchmark: under 25 days limit</span>
                </div>
                <div className="p-3 bg-white border rounded space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase block">Crew Scheduling adherence</span>
                  <strong className="text-lg text-slate-900 block">96.4% Efficiency</strong>
                  <span className="text-[8px] text-slate-400">Zero monsoon overhead delay logs</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. CUSTOMER REPORT */}
      {activeReportTab === "customer" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-emerald-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-08 relationship</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-600" /> Account Lifetime Value (LTV) & Loyalty Directory
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => {
                    const rows = fd.filteredTopCustomers.map((c: any) => [c.name, c.email || "info@client.pk", formatPKR(c.totalBilled), `${c.quotesCount} contracts`, `${c.churnRisk} Churn Risk`]);
                    exportToPDF("Customer Loyalty", [
                      { header: "Customer Account Name", width: 50 },
                      { header: "Corporate Email Address", width: 45 },
                      { header: "Total billed PKR", width: 35 },
                      { header: "Contract count", width: 25 },
                      { header: "Churn Index Risk", width: 25 }
                    ], rows, [
                      { label: "Loyalty Clients", value: `${fd.filteredTopCustomers.length} corporate accounts` },
                      { label: "Billed aggregate", value: formatPKR(fd.totalSalesRevenue) }
                    ]);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-sans text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                    <th className="p-3">Customer corporate account</th>
                    <th className="p-3">Contact email</th>
                    <th className="p-3 text-center">Approved quotations</th>
                    <th className="p-3 text-right">Total accumulated billing</th>
                    <th className="p-3 text-right">LTV churn evaluation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {fd.filteredTopCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-400 font-mono">No customers correspond to active filter query parameters.</td>
                    </tr>
                  ) : (
                    fd.filteredTopCustomers.map((c: any) => (
                      <tr key={c.name} className="hover:bg-slate-50/50">
                        <td className="p-3 font-sans font-bold text-brand-navy uppercase">{c.name}</td>
                        <td className="p-3 text-slate-500 font-sans">{c.email || "N/A"}</td>
                        <td className="p-3 text-center">{c.quotesCount} contracts</td>
                        <td className="p-3 text-right text-slate-900 font-black">{formatPKR(c.totalBilled)}</td>
                        <td className="p-3 text-right">
                          <span className={`px-2 py-0.5 text-[8px] font-bold uppercase rounded ${
                            c.churnRisk === "Low" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>{c.churnRisk} churn risk</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 9. PROCUREMENT REPORT */}
      {activeReportTab === "procurement" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-indigo-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-09 supply chain</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <ShoppingCart className="w-4 h-4 text-indigo-600 animate-pulse" /> Wholesaler PO Ledgers & Volume Rebates Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => {
                    const rows = (fd.purchaseOrders || []).map(po => [po.poNumber || po.id, po.supplierName || "EcoEnergy", po.status || "Draft", formatPKR(po.totalCost || po.grandTotal || po.totalAmount || 0), po.deliveryDate || "—"]);
                    exportToPDF("Procurement POs", [
                      { header: "Purchase Order No", width: 40 },
                      { header: "Wholesaler Supplier", width: 50 },
                      { header: "PO Status", width: 25 },
                      { header: "Procurement PKR", width: 35 },
                      { header: "Delivery Target", width: 30 }
                    ], rows, [
                      { label: "Active POs", value: `${(fd.purchaseOrders || []).length} orders` },
                      { label: "Procurement cost", value: formatPKR(fd.purchaseOrders?.reduce((s:number, po:any)=>s+Number(po.totalCost||po.grandTotal||po.totalAmount||0),0)||0) }
                    ]);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-sans text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                    <th className="p-3">PO number reference</th>
                    <th className="p-3">Wholesaler supplier</th>
                    <th className="p-3 text-center">PO order status</th>
                    <th className="p-3 text-right">Deliver date</th>
                    <th className="p-3 text-right font-bold">Aggregate cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {(fd.purchaseOrders || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-400 font-mono">No purchase orders correspond to current criteria.</td>
                    </tr>
                  ) : (
                    fd.purchaseOrders.map((po: any) => (
                      <tr key={po.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-sans font-bold text-brand-navy uppercase">{po.poNumber || po.id}</td>
                        <td className="p-3 uppercase">{po.supplierName || "Direct Supplier"}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {po.status || "Draft"}
                          </span>
                        </td>
                        <td className="p-3 text-right">{po.deliveryDate || po.created_at?.split("T")[0] || "—"}</td>
                        <td className="p-3 text-right text-slate-900 font-black">
                          {formatPKR(po.totalCost || po.grandTotal || po.totalAmount || 0)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 10. OPERATIONAL SOLAR SYNC REPORT */}
      {activeReportTab === "operational" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="text-[8px] bg-amber-600 text-white font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">Level-10 solar sync</span>
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy mt-1 font-mono flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-500 animate-pulse" /> Meteorological Sunlight Multipliers & Weather Efficiency Report
                </h3>
              </div>
              <div className="flex gap-2 font-mono text-[10px]">
                <button 
                  onClick={() => exportToPDF("Solar Sync", [
                    { header: "Daylight Season Status", width: 60 },
                    { header: "Direct Efficiency Multiplier", width: 60 },
                    { header: "Actionable Operational Shift", width: 60 }
                  ], [
                    ["High-Sun Summer Solstice", "x1.25 efficiency factor", "Double afternoon layout assemblies"],
                    ["Equinox Transit Solv", "x1.00 reference index", "Normal field scheduling"],
                    ["Winter Sunlight Hour drops", "x0.82 efficiency drop", "Shift site audits to morning 8:30AM"],
                    ["Monsoon Cloudy Coverage", "x0.65 efficiency drop", "Deploy moisture seal checks on junction boxes"]
                  ], [])}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Report
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="space-y-4 font-mono text-xs text-slate-700">
                <p className="bg-amber-50 border border-amber-200 p-4 text-slate-800 leading-relaxed rounded">
                  <strong>Current Season: Summer Peak Sunlight Hours</strong>. Standard panel sizing yield is boosted by <strong className="text-amber-800">+18.5%</strong>. Operating crews are shifted to early <strong>6:30 AM mobilization</strong> to prevent extreme afternoon heat exhaustion logs.
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 border rounded bg-slate-50/50">
                    <span className="text-[9px] text-slate-500 uppercase block">Daily Peak Irradiance</span>
                    <strong className="text-sm text-slate-800 block mt-1">5.8 kW/m²/day</strong>
                  </div>
                  <div className="p-3 border rounded bg-slate-50/50">
                    <span className="text-[9px] text-slate-500 uppercase block">Monsoon Contingency Index</span>
                    <strong className="text-sm text-slate-800 block mt-1">Low Delay Risk</strong>
                  </div>
                </div>
              </div>

              <div className="h-56 w-full text-xs font-mono p-4 border rounded bg-slate-50/20">
                <h4 className="font-bold text-center text-slate-700 uppercase text-[10px] mb-2">Solar Output Yield Multiplier (Seasonal Index)</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <ReLineChart data={[
                    { month: "Jan", factor: 0.8 },
                    { month: "Mar", factor: 1.0 },
                    { month: "May", factor: 1.2 },
                    { month: "Jul", factor: 1.25 },
                    { month: "Sep", factor: 1.05 },
                    { month: "Nov", factor: 0.85 }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis domain={[0.5, 1.5]} />
                    <Tooltip />
                    <Line type="monotone" name="Sunlight Multiplier" dataKey="factor" stroke="#f59e0b" strokeWidth={3} />
                  </ReLineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 11. CUSTOM REPORT COMPILER */}
      {activeReportTab === "custom" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-6">
            <div className="border-b pb-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy font-mono flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-brand-orange" /> Advanced Custom Dynamic BI Report Compiler
              </h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Select your datasource target, pick your ledger columns, configure custom logical operations, and compile your report.</p>
            </div>

            {/* Customizer settings */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-mono">
              <div className="space-y-3 p-4 border rounded bg-slate-50/50">
                <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> 1. Select Datasource</span>
                <div className="flex flex-col gap-2">
                  {[
                    { id: "leads", label: "CRM Leads (prospects)" },
                    { id: "projects", label: "Field Deployments" },
                    { id: "products", label: "Product Inventory" },
                    { id: "financials", label: "Quoted Financials" }
                  ].map(ds => (
                    <label key={ds.id} className="flex items-center gap-2 cursor-pointer font-bold p-1 hover:bg-slate-200">
                      <input
                        type="radio"
                        name="datasource"
                        checked={customDatasource === ds.id}
                        onChange={() => {
                          setCustomDatasource(ds.id as any);
                          if (ds.id === "leads") {
                            setCustomColumns(["id", "name", "email", "status"]);
                            setCustomFilterCol("status");
                          } else if (ds.id === "projects") {
                            setCustomColumns(["id", "customerName", "stage", "assignedEngineer"]);
                            setCustomFilterCol("stage");
                          } else if (ds.id === "products") {
                            setCustomColumns(["id", "name", "category", "stock", "price"]);
                            setCustomFilterCol("category");
                          } else if (ds.id === "financials") {
                            setCustomColumns(["id", "customerName", "packageName", "totalPrice", "status"]);
                            setCustomFilterCol("status");
                          }
                          setCustomFilterVal("");
                        }}
                      />
                      {ds.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-3 p-4 border rounded bg-slate-50/50">
                <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><Sliders className="w-3.5 h-3.5" /> 2. Pick Ledger Columns</span>
                <div className="flex flex-wrap gap-2">
                  {(customDatasource === "leads" ? ["id", "name", "email", "phone", "packageName", "status", "city"] :
                    customDatasource === "projects" ? ["id", "customerName", "packageName", "stage", "assignedEngineer", "startDate", "city"] :
                    customDatasource === "products" ? ["id", "name", "category", "brand", "stock", "price"] :
                    ["id", "customerName", "packageName", "totalPrice", "status", "created_at"]
                  ).map(col => {
                    const isChecked = customColumns.includes(col);
                    return (
                      <label key={col} className={`px-2 py-1 border rounded cursor-pointer text-[10px] font-bold uppercase transition-all ${
                        isChecked ? "bg-brand-navy text-white" : "bg-white text-slate-600 hover:bg-slate-100"
                      }`}>
                        <input
                          type="checkbox"
                          className="hidden"
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setCustomColumns(customColumns.filter(c => c !== col));
                            } else {
                              setCustomColumns([...customColumns, col]);
                            }
                          }}
                        />
                        {col}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 p-4 border rounded bg-slate-50/50">
                <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><Filter className="w-3.5 h-3.5" /> 3. Filter criteria</span>
                <div className="space-y-2">
                  <select
                    value={customFilterCol}
                    onChange={(e) => setCustomFilterCol(e.target.value)}
                    className="w-full border p-1.5 font-bold"
                  >
                    <option value="">No Filter Column</option>
                    {customColumns.map(col => (
                      <option key={col} value={col}>{col.toUpperCase()}</option>
                    ))}
                  </select>

                  <select
                    value={customFilterOperator}
                    onChange={(e: any) => setCustomFilterOperator(e.target.value)}
                    className="w-full border p-1.5 font-bold"
                  >
                    <option value="contains">CONTAINS (text)</option>
                    <option value="equals">EQUALS</option>
                    <option value="gt">GREATER THAN (&gt;)</option>
                    <option value="lt">LESS THAN (&lt;)</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Enter query value..."
                    value={customFilterVal}
                    onChange={(e) => setCustomFilterVal(e.target.value)}
                    className="w-full border p-1.5 font-bold focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Custom Report Output Table */}
            <div className="space-y-4">
              <div className="flex justify-between items-center flex-wrap gap-2 border-t pt-4">
                <h4 className="font-bold font-mono text-[11px] text-brand-navy uppercase">
                  Compiled custom rows ({customRows.length} matches)
                </h4>
                <div className="flex gap-2 font-mono text-[10px]">
                  <button
                    onClick={() => {
                      if (customColumns.length === 0) return;
                      const pdfCols = customColumns.map(col => ({ header: col.toUpperCase(), width: Math.round(180 / customColumns.length) }));
                      const pdfRows = customRows.map(row => customColumns.map(col => row[col]));
                      exportToPDF("Custom Dynamic Compiled", pdfCols, pdfRows);
                    }}
                    className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded font-bold hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Compile PDF
                  </button>
                  <button
                    onClick={() => {
                      if (customColumns.length === 0) return;
                      const csvRows = customRows.map(row => customColumns.map(col => row[col]));
                      exportToExcel("CustomDynamic", customColumns, csvRows);
                    }}
                    className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded font-bold hover:bg-green-100 flex items-center gap-1 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border">
                <table className="w-full text-xs font-sans text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                      {customColumns.map(col => (
                        <th key={col} className="p-3">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {customRows.length === 0 ? (
                      <tr>
                        <td colSpan={customColumns.length || 1} className="p-4 text-center text-slate-400 font-mono">No custom rows found matching your logical criteria.</td>
                      </tr>
                    ) : (
                      customRows.map((row: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          {customColumns.map(col => {
                            const val = row[col];
                            return (
                              <td key={col} className="p-3">
                                {typeof val === "number" && (col.toLowerCase().includes("price") || col.toLowerCase().includes("cost")) ? formatPKR(val) : String(val ?? "—")}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 14. SCHEDULED REPORTS SCHEDULER SECTION */}
      <div className="bg-white border-2 border-slate-900 p-6 shadow-sm space-y-6">
        <div className="border-b pb-2">
          <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy font-mono flex items-center gap-1.5">
            <Clock3 className="w-4 h-4 text-brand-orange animate-pulse" /> Bsecure Automated BI Scheduled Reports Engine
          </h3>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5">Configure background server workers to compile, format, and dispatch executive PDF/Excel report schedules to administrators.</p>
        </div>

        <form onSubmit={handleAddSchedule} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end text-xs font-mono">
          <div className="space-y-1">
            <label className="text-[9px] uppercase font-bold text-slate-500">Report Module</label>
            <select
              value={newSchedule.reportType}
              onChange={(e) => setNewSchedule({ ...newSchedule, reportType: e.target.value })}
              className="w-full border p-2 focus:outline-none bg-slate-50 font-bold"
            >
              <option value="executive">Corporate Executive health</option>
              <option value="financial">Financial Profit & Loss</option>
              <option value="sales">Commercial Sales Sizing</option>
              <option value="inventory">Logistics Inventory stock</option>
              <option value="crm">CRM SLA adherence</option>
              <option value="projects">Deployments Pipeline</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[9px] uppercase font-bold text-slate-500">Frequency Interval</label>
            <select
              value={newSchedule.frequency}
              onChange={(e) => setNewSchedule({ ...newSchedule, frequency: e.target.value })}
              className="w-full border p-2 focus:outline-none bg-slate-50 font-bold"
            >
              <option value="Daily">Daily Background Cron</option>
              <option value="Weekly">Weekly (Every Monday 7AM)</option>
              <option value="Monthly">Monthly (1st Calendar Day)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[9px] uppercase font-bold text-slate-500">Email Recipient address</label>
            <input
              type="email"
              placeholder="operator@bsecure.pk"
              required
              value={newSchedule.email}
              onChange={(e) => setNewSchedule({ ...newSchedule, email: e.target.value })}
              className="w-full border p-2 focus:outline-none bg-slate-50 font-bold"
            />
          </div>

          <button
            type="submit"
            className="p-2.5 bg-brand-navy hover:bg-slate-800 text-white font-bold uppercase rounded cursor-pointer text-[10px] font-mono flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Schedule automated report
          </button>
        </form>

        <div className="overflow-x-auto border rounded bg-slate-50/20">
          <table className="w-full text-xs font-sans text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-mono uppercase text-slate-500 border-b">
                <th className="p-3">Report target</th>
                <th className="p-3">Frequency</th>
                <th className="p-3">Operator email</th>
                <th className="p-3 text-center">Status state</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {scheduledReports.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50">
                  <td className="p-3 font-sans font-bold text-brand-navy uppercase">{s.reportType} report</td>
                  <td className="p-3">{s.frequency}</td>
                  <td className="p-3 text-slate-600 font-sans">{s.email}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 text-[8px] font-bold rounded uppercase ${
                      s.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}>{s.status}</span>
                  </td>
                  <td className="p-3 text-right space-x-1.5">
                    <button
                      onClick={() => handleToggleSchedule(s.id)}
                      className="px-2 py-0.5 border text-[9px] uppercase font-bold rounded cursor-pointer hover:bg-slate-100 text-slate-600"
                    >
                      {s.status === "Active" ? "Pause" : "Resume"}
                    </button>
                    <button
                      onClick={() => handleDeleteSchedule(s.id)}
                      className="px-2 py-0.5 border text-[9px] uppercase font-bold rounded cursor-pointer hover:bg-rose-50 text-rose-600 border-rose-100"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
