import React, { useState, useMemo } from "react";
import { 
  FileText, Plus, Trash, Save, CheckCircle2, XCircle, Share2, 
  MessageSquare, DollarSign, Printer, ArrowRight, Eye, ClipboardCheck,
  Search, Filter, ArrowUpDown, ChevronDown, RefreshCw, Upload,
  Layers, Package, ShieldCheck, History, Edit, AlertCircle, FileSpreadsheet,
  Clock, CheckCircle, Info
} from "lucide-react";
import { Quotation, Lead, Product, BOMItem, QuotationRevision, AppUser } from "../../types";
import MediaPicker from "./MediaPicker";
import { generateProposalPDF } from "../../lib/pdfGenerator";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, 
  XAxis, YAxis, Tooltip, Legend 
} from "recharts";

interface AdminQuotationsProps {
  quotations: Quotation[];
  leads: Lead[];
  products: Product[];
  onAddQuotation: (quote: Quotation) => void;
  onUpdateQuoteStatus?: (id: string, status: any) => void;
  onDeleteQuotation: (id: string) => void;
}

export default function AdminQuotations({
  quotations = [],
  leads = [],
  products = [],
  onAddQuotation,
  onUpdateQuoteStatus,
  onDeleteQuotation
}: AdminQuotationsProps) {
  // Get logged in operator
  const currentUser: AppUser = useMemo(() => {
    const cached = localStorage.getItem("bsec_current_user");
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        // Fallback
      }
    }
    return {
      id: "op-1",
      username: "Muhammad Sameer",
      email: "sameer@bsecure.pk",
      role: "Sales Executive",
      suspended: false,
      created_at: new Date().toISOString()
    };
  }, []);

  // Map dynamic operator credentials
  const operatorMeta = useMemo(() => {
    const name = currentUser.username.split(/[._\s]/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    const role = currentUser.role;
    let designation = "SLA Sizing Engineer";
    let department = "Business Development";
    let phone = "+92 370 0349043";

    if (role === "Owner") {
      designation = "Managing Director & CEO";
      department = "Executive Leadership";
    } else if (role === "Administrator") {
      designation = "Principal Systems Administrator";
      department = "Enterprise Infrastructure";
    } else if (role === "Manager") {
      designation = "Operations & Logistics Manager";
      department = "Operations";
    } else if (role === "Support Staff") {
      designation = "SLA Dispatch Coordinator";
      department = "Customer Success";
    }

    return {
      name,
      designation,
      department,
      phone,
      email: currentUser.email || "info@bsecure.pk"
    };
  }, [currentUser]);

  // UI state controllers
  const [activeTab, setActiveTab] = useState<"pipeline" | "draft" | "active">("pipeline");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [cityFilter, setCityFilter] = useState<string>("ALL");
  const [sortField, setSortField] = useState<"date" | "total">("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Selection states
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeViewQuote, setActiveViewQuote] = useState<Quotation | null>(null);
  const [activeEditQuote, setActiveEditQuote] = useState<Quotation | null>(null);
  const [compareRevisionQuote, setCompareRevisionQuote] = useState<Quotation | null>(null);
  const [selectedRevisionA, setSelectedRevisionA] = useState<number>(0);
  const [selectedRevisionB, setSelectedRevisionB] = useState<number>(1);
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);

  // Review System Checklists
  const [techAuditCompleted, setTechAuditCompleted] = useState(false);
  const [commercialComplianceCompleted, setCommercialComplianceCompleted] = useState(false);
  const [reviewNote, setReviewNote] = useState("");

  // PRICING ENGINE STATE (Raw equipment & component costs)
  const [basePackageCost, setBasePackageCost] = useState<number>(300000);
  const [panelCost, setPanelCost] = useState<number>(80000);
  const [inverterCost, setInverterCost] = useState<number>(75000);
  const [batteryCost, setBatteryCost] = useState<number>(65000);
  const [structureCost, setStructureCost] = useState<number>(15000);
  const [protectionCost, setProtectionCost] = useState<number>(10000);
  const [cableCost, setCableCost] = useState<number>(8000);
  const [installationCost, setInstallationCost] = useState<number>(20000);
  const [transportationCost, setTransportationCost] = useState<number>(10000);
  const [netMeteringCost, setNetMeteringCost] = useState<number>(15000);
  const [engineeringCost, setEngineeringCost] = useState<number>(12000);
  const [additionalEquipmentCost, setAdditionalEquipmentCost] = useState<number>(0);
  const [additionalServicesCost, setAdditionalServicesCost] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(17); // 17% standard
  const [marginPercent, setMarginPercent] = useState<number>(20); // 20% typical
  const [discountAmount, setDiscountAmount] = useState<number>(10000);
  const [quoteMemo, setQuoteMemo] = useState("Locked price based on weekly USD-PKR exchange indices.");

  // DYNAMIC BILL OF MATERIALS (BOM)
  const [bomItems, setBomItems] = useState<BOMItem[]>([]);

  // Temp fields for appending to BOM
  const [tempProduct, setTempProduct] = useState<string>("");
  const [tempQty, setTempQty] = useState<number>(1);
  const [tempPriceOverride, setTempPriceOverride] = useState<string>("");
  const [tempCostOverride, setTempCostOverride] = useState<string>("");
  const [tempSpecsOverride, setTempSpecsOverride] = useState<string>("");
  const [tempWarrantyOverride, setTempWarrantyOverride] = useState<string>("");
  const [tempImage, setTempImage] = useState<string>("");

  // Revision comment
  const [revisionSummaryComment, setRevisionSummaryComment] = useState("");

  // Handle selected lead injection to populate pricing variables
  const handleSelectLead = (lead: Lead) => {
    setSelectedLead(lead);
    
    // Auto configure baseline metrics based on bundle target
    const pkgId = lead.packageId || "3kw";
    if (pkgId === "2kw") {
      setBasePackageCost(260000);
      setPanelCost(60000);
      setInverterCost(50000);
      setBatteryCost(40000);
      setStructureCost(12000);
      setProtectionCost(8000);
      setCableCost(6000);
      setInstallationCost(15000);
      setTransportationCost(8000);
      setNetMeteringCost(12000);
      setEngineeringCost(8000);
      setDiscountAmount(5000);
      
      // Seed default BOM
      setBomItems([
        { id: "p-panel-2kw", name: "3x Solar PV Panels Tier-1", category: "Panels", quantity: 3, price: 60000, cost: 48000, specs: "Jinko/Longi 650W A-Grade Tier-1", warranty: "25-Year Performance" },
        { id: "p-inv-2kw", name: "1x Hybrid Smart Inverter 2kW", category: "Inverter", quantity: 1, price: 50000, cost: 41000, specs: "Crown PV Smart LV Single Phase", warranty: "5-Year Brand" },
        { id: "p-bat-2kw", name: "Phoenix Deep Cycle Tubular Battery TX1800", category: "Battery", quantity: 1, price: 40000, cost: 34000, specs: "Tubular Deep-Cycle 185Ah backup", warranty: "1-Year Warranty" },
        { id: "p-struct-2kw", name: "Galvanized Heavy L2 Structural Stand", category: "Structure", quantity: 2, price: 12000, cost: 9500, specs: "Hot-dipped galvanized L2 profiles", warranty: "5-Year Workmanship" }
      ]);
    } else if (pkgId === "5kw") {
      setBasePackageCost(550000);
      setPanelCost(150000);
      setInverterCost(120000);
      setBatteryCost(110000);
      setStructureCost(25000);
      setProtectionCost(15000);
      setCableCost(12000);
      setInstallationCost(30000);
      setTransportationCost(12000);
      setNetMeteringCost(20000);
      setEngineeringCost(15000);
      setDiscountAmount(15000);

      // Seed default BOM
      setBomItems([
        { id: "p-panel-5kw", name: "8x Solar PV Panels Tier-1 620W", category: "Panels", quantity: 8, price: 150000, cost: 122000, specs: "Longi/Jinko 620W Tier-1 Mono-crystalline", warranty: "25-Year Performance" },
        { id: "p-inv-5kw", name: "1x Smart Hybrid Inverter 5kW", category: "Inverter", quantity: 1, price: 120000, cost: 98000, specs: "Fixon/Crown Hybrid Dual MPPT", warranty: "5-Year Brand" },
        { id: "p-bat-5kw", name: "2x Lithium Battery Banks 2.5kWh", category: "Battery", quantity: 2, price: 110000, cost: 90000, specs: "Krinex LiFePO4 Smart BMS LV", warranty: "10-Year Warranty" },
        { id: "p-struct-5kw", name: "Galvanized Heavy L2 Stand Assembly", category: "Structure", quantity: 4, price: 25000, cost: 19000, specs: "Elevated structures galvanized", warranty: "5-Year Workmanship" }
      ]);
    } else {
      // 3kW or standard default
      setBasePackageCost(390000);
      setPanelCost(100000);
      setInverterCost(80000);
      setBatteryCost(70000);
      setStructureCost(18000);
      setProtectionCost(10000);
      setCableCost(8000);
      setInstallationCost(20000);
      setTransportationCost(10000);
      setNetMeteringCost(15000);
      setEngineeringCost(12000);
      setDiscountAmount(10000);

      // Seed default BOM
      setBomItems([
        { id: "p-panel-3kw", name: "6x Solar PV Panels Tier-1 580W", category: "Panels", quantity: 6, price: 100000, cost: 81000, specs: "Tier-1 Mono-crystalline 580W-650W", warranty: "25-Year Performance" },
        { id: "p-inv-3kw", name: "1x Hybrid Inverter 3kW", category: "Inverter", quantity: 1, price: 80000, cost: 65000, specs: "Itel/Crown LV Single Phase Dual MPPT", warranty: "5-Year Brand" },
        { id: "p-bat-3kw", name: "1x Lithium Battery Pack 2.5kWh", category: "Battery", quantity: 1, price: 70000, cost: 58000, specs: "Fixon Lithium Smart BMS", warranty: "10-Year Warranty" },
        { id: "p-struct-3kw", name: "Galvanized Heavy L2 Frame", category: "Structure", quantity: 3, price: 18000, cost: 14500, specs: "Hot-dipped galvanized structural", warranty: "5-Year Workmanship" }
      ]);
    }

    setQuoteMemo(`Engineering configuration pre-sized for peak connected load ${lead.connectedLoad || 3.5} kW. Site in ${lead.city || "Karachi"}.`);
    setActiveTab("draft");
  };

  const handleRestoreRevision = (revIdx: number) => {
    if (!compareRevisionQuote || !compareRevisionQuote.revisions) return;
    const rev = compareRevisionQuote.revisions[revIdx];
    if (!rev) return;

    const currentRevs = compareRevisionQuote.revisions || [];
    const nextRevNo = (compareRevisionQuote.currentRevisionNo || 1) + 1;

    const previousSnapshot = {
      totalPrice: compareRevisionQuote.totalPrice,
      internalCost: compareRevisionQuote.internalCost,
      discountAmount: compareRevisionQuote.discountAmount,
      status: compareRevisionQuote.status,
      pricing: {
        panelCost: compareRevisionQuote.panelCost,
        inverterCost: compareRevisionQuote.inverterCost,
        batteryCost: compareRevisionQuote.batteryCost,
        marginPercent: compareRevisionQuote.marginPercent
      },
      bomCount: compareRevisionQuote.bom?.length || 0
    };

    const pe = rev.pricingEngine || rev.newValues || {};
    const bomItems = rev.bom || [];

    const newSnapshot = {
      totalPrice: pe.totalPrice || 0,
      internalCost: pe.internalCost || 0,
      discountAmount: pe.discountAmount || 0,
      status: compareRevisionQuote.status,
      pricing: {
        panelCost: pe.panelCost || 0,
        inverterCost: pe.inverterCost || 0,
        batteryCost: pe.batteryCost || 0,
        marginPercent: pe.marginPercent || 0
      },
      bomCount: bomItems.length
    };

    const newRevision = {
      revisionNo: nextRevNo - 1,
      updatedBy: operatorMeta.name,
      updatedAt: new Date().toISOString(),
      changeSummary: `Restored all costing variables and equipment Bill of Materials (BOM) from Revision v${rev.revisionNo}.`,
      previousValues: previousSnapshot,
      newValues: newSnapshot,
      pricingEngine: { ...pe },
      bom: bomItems
    };

    const restoredQuote: Quotation = {
      ...compareRevisionQuote,
      panelCost: pe.panelCost || 0,
      inverterCost: pe.inverterCost || 0,
      batteryCost: pe.batteryCost || 0,
      structureCost: pe.structureCost || 0,
      protectionCost: pe.protectionCost || 0,
      cableCost: pe.cableCost || 0,
      installationCost: pe.installationCost || pe.laborCost || 0,
      laborCost: pe.installationCost || pe.laborCost || 0,
      transportationCost: pe.transportationCost || 0,
      netMeteringCost: pe.netMeteringCost || 0,
      engineeringCost: pe.engineeringCost || 0,
      additionalEquipmentCost: pe.additionalEquipmentCost || 0,
      additionalServicesCost: pe.additionalServicesCost || 0,
      taxPercent: pe.taxPercent || 0,
      taxAmount: pe.taxAmount || 0,
      marginPercent: pe.marginPercent || 0,
      marginAmount: pe.marginAmount || 0,
      discountAmount: pe.discountAmount || 0,
      totalPrice: pe.totalPrice || 0,
      internalCost: pe.internalCost || 0,
      estimatedProfit: (pe.marginAmount || 0) - (pe.discountAmount || 0),
      profitMarginPercent: pe.totalPrice <= 0 ? 0 : parseFloat(((((pe.marginAmount || 0) - (pe.discountAmount || 0)) / pe.totalPrice) * 100).toFixed(1)),
      
      bom: bomItems,
      revisions: [...currentRevs, newRevision],
      currentRevisionNo: nextRevNo,
      items: bomItems.map((b: any) => `${b.quantity}x ${b.name} (${b.specs})`),
      updated_at: new Date().toISOString()
    };

    onAddQuotation(restoredQuote);
    setCompareRevisionQuote(null);
    setRestoreFeedback(`Successfully restored quotation snapshot v${rev.revisionNo} as the active commercial offering! A new revision record v${nextRevNo - 1} has been appended.`);
    setTimeout(() => setRestoreFeedback(null), 6000);
  };

  // Real-time Pricing calculations
  const calculatedInternalCost = useMemo(() => {
    return (
      panelCost + inverterCost + batteryCost + structureCost + 
      protectionCost + cableCost + installationCost + transportationCost + 
      netMeteringCost + engineeringCost + additionalEquipmentCost + additionalServicesCost
    );
  }, [
    panelCost, inverterCost, batteryCost, structureCost, protectionCost, 
    cableCost, installationCost, transportationCost, netMeteringCost, 
    engineeringCost, additionalEquipmentCost, additionalServicesCost
  ]);

  const calculatedMarginAmount = useMemo(() => {
    return Math.round((calculatedInternalCost * marginPercent) / 100);
  }, [calculatedInternalCost, marginPercent]);

  const calculatedTaxAmount = useMemo(() => {
    return Math.round(((calculatedInternalCost + calculatedMarginAmount) * taxPercent) / 100);
  }, [calculatedInternalCost, calculatedMarginAmount, taxPercent]);

  const calculatedGrandTotal = useMemo(() => {
    return calculatedInternalCost + calculatedMarginAmount + calculatedTaxAmount - discountAmount;
  }, [calculatedInternalCost, calculatedMarginAmount, calculatedTaxAmount, discountAmount]);

  const calculatedEstimatedProfit = useMemo(() => {
    return calculatedMarginAmount - discountAmount;
  }, [calculatedMarginAmount, discountAmount]);

  const calculatedProfitMarginPercent = useMemo(() => {
    if (calculatedGrandTotal <= 0) return 0;
    return parseFloat(((calculatedEstimatedProfit / calculatedGrandTotal) * 100).toFixed(1));
  }, [calculatedEstimatedProfit, calculatedGrandTotal]);

  // Charting Data Formatting
  const costBreakdownData = useMemo(() => {
    return [
      { name: "Solar Panels", value: panelCost, color: "#FF6F00" },
      { name: "Smart Inverter", value: inverterCost, color: "#0B192C" },
      { name: "Battery Pack", value: batteryCost, color: "#3B82F6" },
      { name: "Structure Stands", value: structureCost, color: "#10B981" },
      { name: "Distribution & Cables", value: protectionCost + cableCost, color: "#8B5CF6" },
      { name: "Services & Sizing", value: installationCost + transportationCost + netMeteringCost + engineeringCost, color: "#F59E0B" },
      { name: "Surplus Extras", value: additionalEquipmentCost + additionalServicesCost, color: "#EC4899" }
    ].filter(item => item.value > 0);
  }, [
    panelCost, inverterCost, batteryCost, structureCost, protectionCost, 
    cableCost, installationCost, transportationCost, netMeteringCost, 
    engineeringCost, additionalEquipmentCost, additionalServicesCost
  ]);

  const financialComparisonData = useMemo(() => {
    return [
      { name: "Raw Cost", Amount: calculatedInternalCost, fill: "#64748B" },
      { name: "Estimated Profit", Amount: calculatedEstimatedProfit, fill: "#10B981" },
      { name: "Taxes & Duties", Amount: calculatedTaxAmount, fill: "#EF4444" },
      { name: "Grand Final", Amount: calculatedGrandTotal, fill: "#FF6F00" }
    ];
  }, [calculatedInternalCost, calculatedEstimatedProfit, calculatedTaxAmount, calculatedGrandTotal]);

  // Catalog item change triggers
  const handleCatalogItemSelect = (productId: string) => {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;
    setTempProduct(prod.id);
    setTempPriceOverride(prod.price.toString());
    setTempCostOverride(Math.round(prod.price * 0.82).toString()); // Assumed baseline cost for tracking internal margins
    setTempSpecsOverride(prod.specs || "");
    setTempWarrantyOverride("5-Year Manufacturer Warranty");
    setTempImage(prod.image || "");
  };

  const handleAppendBOMItem = () => {
    if (!tempProduct) return;
    const prod = products.find(p => p.id === tempProduct);
    if (!prod) return;

    const unitPrice = parseFloat(tempPriceOverride) || prod.price;
    const unitCost = parseFloat(tempCostOverride) || Math.round(prod.price * 0.8);
    const qty = tempQty || 1;

    const newItem: BOMItem = {
      id: "bom-" + Date.now() + "-" + Math.floor(Math.random() * 100),
      name: prod.name,
      category: prod.category.includes("Panels") ? "Panels" : 
                prod.category.includes("Inverters") ? "Inverter" : 
                prod.category.includes("Batteries") ? "Battery" : 
                prod.category.includes("Structures") ? "Structure" : "Accessories",
      quantity: qty,
      price: unitPrice * qty,
      cost: unitCost * qty,
      specs: tempSpecsOverride || prod.specs || "",
      warranty: tempWarrantyOverride || "Standard Brand Warranty",
      image: tempImage || prod.image || ""
    };

    setBomItems([...bomItems, newItem]);

    // Automatically synchronize pricing component inputs based on category
    const rowCost = unitPrice * qty;
    if (newItem.category === "Panels") setPanelCost(prev => prev + rowCost);
    if (newItem.category === "Inverter") setInverterCost(prev => prev + rowCost);
    if (newItem.category === "Battery") setBatteryCost(prev => prev + rowCost);
    if (newItem.category === "Structure") setStructureCost(prev => prev + rowCost);
    if (newItem.category === "Accessories") setProtectionCost(prev => prev + rowCost);

    // Reset temp inputs
    setTempProduct("");
    setTempQty(1);
    setTempPriceOverride("");
    setTempCostOverride("");
    setTempSpecsOverride("");
    setTempWarrantyOverride("");
    setTempImage("");
  };

  const handleRemoveBOMItem = (index: number) => {
    const item = bomItems[index];
    const itemValue = item.price;
    
    // Deduct cost from active pricing variables automatically
    if (item.category === "Panels") setPanelCost(prev => Math.max(0, prev - itemValue));
    if (item.category === "Inverter") setInverterCost(prev => Math.max(0, prev - itemValue));
    if (item.category === "Battery") setBatteryCost(prev => Math.max(0, prev - itemValue));
    if (item.category === "Structure") setStructureCost(prev => Math.max(0, prev - itemValue));
    if (item.category === "Accessories") setProtectionCost(prev => Math.max(0, prev - itemValue));

    setBomItems(prev => prev.filter((_, i) => i !== index));
  };

  // Reordering BOM Items
  const moveBOMItem = (index: number, direction: "up" | "down") => {
    const updated = [...bomItems];
    if (direction === "up" && index > 0) {
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
    } else if (direction === "down" && index < updated.length - 1) {
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
    }
    setBomItems(updated);
  };

  // Create or Update Quotation (supporting complete revision chains!)
  const handleSaveQuotation = (e: React.FormEvent) => {
    e.preventDefault();

    if (activeEditQuote) {
      // MODIFICATION & NEW REVISION MODE
      const currentRevs = activeEditQuote.revisions || [];
      const nextRevNo = (activeEditQuote.currentRevisionNo || 1) + 1;

      // Capture snapshot of previous state for diffing
      const previousSnapshot = {
        totalPrice: activeEditQuote.totalPrice,
        internalCost: activeEditQuote.internalCost,
        discountAmount: activeEditQuote.discountAmount,
        status: activeEditQuote.status,
        pricing: {
          panelCost: activeEditQuote.panelCost,
          inverterCost: activeEditQuote.inverterCost,
          batteryCost: activeEditQuote.batteryCost,
          marginPercent: activeEditQuote.marginPercent
        },
        bomCount: activeEditQuote.bom?.length || 0
      };

      const newSnapshot = {
        totalPrice: calculatedGrandTotal,
        internalCost: calculatedInternalCost,
        discountAmount,
        status: activeEditQuote.status,
        pricing: {
          panelCost,
          inverterCost,
          batteryCost,
          marginPercent
        },
        bomCount: bomItems.length
      };

      const newRevision: QuotationRevision = {
        revisionNo: nextRevNo - 1,
        updatedBy: operatorMeta.name,
        updatedAt: new Date().toISOString(),
        changeSummary: revisionSummaryComment || `Modified pricing variables or restructured Bill of Materials (BOM).`,
        previousValues: previousSnapshot,
        newValues: newSnapshot,
        pricingEngine: {
          basePackageCost, panelCost, inverterCost, batteryCost, structureCost, 
          protectionCost, cableCost, installationCost, transportationCost, 
          netMeteringCost, engineeringCost, additionalEquipmentCost, additionalServicesCost,
          taxPercent, taxAmount: calculatedTaxAmount, marginPercent, marginAmount: calculatedMarginAmount,
          discountAmount, totalPrice: calculatedGrandTotal, internalCost: calculatedInternalCost
        },
        bom: bomItems
      };

      const updatedQuote: Quotation = {
        ...activeEditQuote,
        panelCost,
        inverterCost,
        batteryCost,
        structureCost,
        protectionCost,
        cableCost,
        installationCost,
        transportationCost,
        netMeteringCost,
        engineeringCost,
        additionalEquipmentCost,
        additionalServicesCost,
        taxPercent,
        taxAmount: calculatedTaxAmount,
        marginPercent,
        marginAmount: calculatedMarginAmount,
        discountAmount,
        totalPrice: calculatedGrandTotal,
        internalCost: calculatedInternalCost,
        estimatedProfit: calculatedEstimatedProfit,
        profitMarginPercent: calculatedProfitMarginPercent,
        bom: bomItems,
        notes: quoteMemo,
        updated_at: new Date().toISOString(),
        revisions: [...currentRevs, newRevision],
        currentRevisionNo: nextRevNo,
        items: bomItems.map(b => `${b.quantity}x ${b.name} (${b.specs})`)
      };

      onAddQuotation(updatedQuote);
      setActiveEditQuote(null);
      setRevisionSummaryComment("");
      setActiveTab("active");
    } else {
      // NEW DRAFT CREATION
      const newQuote: Quotation = {
        id: "quote-" + Date.now(),
        quotationNo: "BSEC-Q" + Math.floor(1000 + Math.random() * 9000),
        leadId: selectedLead?.id || "",
        customerName: selectedLead?.name || "Walk-In Client",
        customerEmail: selectedLead?.email || "customer@bsecure.pk",
        customerPhone: selectedLead?.phone || "03001234567",
        customerAddress: selectedLead?.address || "Karachi, Pakistan",
        bundleId: selectedLead?.packageId || "custom",
        bundleName: selectedLead?.packageName || "Custom System",
        basePrice: basePackageCost,
        laborCost: installationCost,
        transportationCost,
        installationCost,
        discountAmount,
        totalPrice: calculatedGrandTotal,
        status: "Draft",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),

        // Enterprise metrics
        packageCost: basePackageCost,
        panelCost,
        inverterCost,
        batteryCost,
        structureCost,
        protectionCost,
        cableCost,
        netMeteringCost,
        engineeringCost,
        additionalEquipmentCost,
        additionalServicesCost,
        taxPercent,
        taxAmount: calculatedTaxAmount,
        marginPercent,
        marginAmount: calculatedMarginAmount,
        
        internalCost: calculatedInternalCost,
        estimatedProfit: calculatedEstimatedProfit,
        profitMarginPercent: calculatedProfitMarginPercent,
        
        bom: bomItems,
        preparedBy: operatorMeta,
        revisions: [],
        currentRevisionNo: 1,

        city: selectedLead?.city || "Karachi",
        propertyType: selectedLead?.propertyType || "Residential",
        electricalConfig: selectedLead?.electricalConfig || "Single Phase",
        roofType: selectedLead?.roofType || "Concrete",
        roofSize: selectedLead?.roofSize || "Unspecified",
        connectedLoad: selectedLead?.connectedLoad || 3,
        appliances: selectedLead?.appliances || [],
        attachments: selectedLead?.attachments || [],
        items: bomItems.map(b => `${b.quantity}x ${b.name} (${b.specs})`)
      };

      onAddQuotation(newQuote);
      setSelectedLead(null);
      setBomItems([]);
      setActiveTab("active");
    }
  };

  // Populate form variables to edit a Quotation
  const handleTriggerEdit = (quote: Quotation) => {
    setActiveEditQuote(quote);
    setBasePackageCost(quote.packageCost || quote.basePrice || 300000);
    setPanelCost(quote.panelCost || 100000);
    setInverterCost(quote.inverterCost || 80000);
    setBatteryCost(quote.batteryCost || 70000);
    setStructureCost(quote.structureCost || 18000);
    setProtectionCost(quote.protectionCost || 10000);
    setCableCost(quote.cableCost || 8000);
    setInstallationCost(quote.installationCost || quote.laborCost || 20000);
    setTransportationCost(quote.transportationCost || 10000);
    setNetMeteringCost(quote.netMeteringCost || 15000);
    setEngineeringCost(quote.engineeringCost || 12000);
    setAdditionalEquipmentCost(quote.additionalEquipmentCost || 0);
    setAdditionalServicesCost(quote.additionalServicesCost || 0);
    setTaxPercent(quote.taxPercent || 17);
    setMarginPercent(quote.marginPercent || 20);
    setDiscountAmount(quote.discountAmount || 0);
    setQuoteMemo(quote.notes || "");
    setBomItems(quote.bom || []);
    
    // Set compliance triggers based on status
    if (quote.status === "Approved" || quote.status === "Sent" || quote.status === "Project Created") {
      setTechAuditCompleted(true);
      setCommercialComplianceCompleted(true);
    } else {
      setTechAuditCompleted(false);
      setCommercialComplianceCompleted(false);
    }

    setActiveTab("draft");
  };

  // Check compliance criteria for direct approval
  const handleUpdateStatus = (quoteId: string, newStatus: any) => {
    if (onUpdateQuoteStatus) {
      onUpdateQuoteStatus(quoteId, newStatus);
    }
  };

  // Revision comparison loader
  const handleOpenRevisionCompare = (quote: Quotation) => {
    setCompareRevisionQuote(quote);
    if (quote.revisions && quote.revisions.length > 0) {
      setSelectedRevisionA(0);
      setSelectedRevisionB(Math.max(0, quote.revisions.length - 1));
    }
  };

  // Custom WhatsApp Message Dispatcher
  const handleDispatchWhatsApp = (quote: Quotation) => {
    const cleanPhone = quote.customerPhone.replace(/[^0-9]/g, "");
    const formattedPhone = cleanPhone.startsWith("0") ? "92" + cleanPhone.slice(1) : cleanPhone;
    
    const text = `Dear *${quote.customerName}*,\n\nI have completed the technical audit of your *${quote.city}* site installation layout. On behalf of Bsecure Engineering, I have locked official commercial proposal details:\n\n*Quotation No:* ${quote.quotationNo}\n*Target System:* ${quote.bundleName}\n*Grand Total Final Value:* PKR ${quote.totalPrice.toLocaleString("en-PK")}\n*SLA Active Milestone:* 1-Hour CALLBACK & 24-Hour SURVEY.\n\n*Pre-Sized Equipment List:* \n${quote.items.slice(0, 4).map(i => `• ${i}`).join("\n")}\n\nOur field engineer is ready to coordinate material logistics inside Karachi once down payment terms are initialized.\n\n*Prepared By:* ${quote.preparedBy?.name || "Sales Operations"} (${quote.preparedBy?.designation || "Engineer"})\n\nReview this official invoice. Let me know if you accept terms!`;
    
    const url = `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  // Filtering & Search
  const filteredQuotations = useMemo(() => {
    return quotations.filter(q => {
      const matchesSearch = 
        q.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.quotationNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.customerPhone.includes(searchQuery);

      const matchesStatus = statusFilter === "ALL" || q.status === statusFilter;
      const matchesCity = cityFilter === "ALL" || q.city === cityFilter;

      return matchesSearch && matchesStatus && matchesCity;
    }).sort((a, b) => {
      if (sortField === "date") {
        const dateA = new Date(a.created_at).getTime();
        const dateB = new Date(b.created_at).getTime();
        return sortDirection === "desc" ? dateB - dateA : dateA - dateB;
      } else {
        return sortDirection === "desc" ? b.totalPrice - a.totalPrice : a.totalPrice - b.totalPrice;
      }
    });
  }, [quotations, searchQuery, statusFilter, cityFilter, sortField, sortDirection]);

  // Lead Pipeline Stats Metrics
  const pipelineMetrics = useMemo(() => {
    const totals = leads.length;
    const newLeads = leads.filter(l => l.status === "New" || !l.status).length;
    const contacted = leads.filter(l => l.status === "Contacted" || l.status === "Survey Scheduled").length;
    const closed = leads.filter(l => l.status === "Converted").length;
    
    const totalCommercialOutflow = quotations.reduce((sum, q) => sum + q.totalPrice, 0);
    const approvedCommercialOutflow = quotations.filter(q => q.status === "Approved" || q.status === "Sent" || q.status === "Project Created").reduce((sum, q) => sum + q.totalPrice, 0);

    return { totals, newLeads, contacted, closed, totalCommercialOutflow, approvedCommercialOutflow };
  }, [leads, quotations]);

  return (
    <div className="bg-white p-4 sm:p-6 text-left space-y-6">
      
      {/* Dynamic Operator Info Header banner */}
      <div className="bg-brand-navy text-white rounded-xl p-5 border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute right-0 bottom-0 top-0 w-32 bg-gradient-to-l from-brand-orange/10 to-transparent pointer-events-none" />
        
        <div className="space-y-1 z-10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">OPERATOR ACTIVE TERMINAL</span>
          </div>
          <h2 className="text-xl font-bold font-display text-white tracking-tight">
            Quotation & Proposal Engine
          </h2>
          <p className="text-xs text-slate-300">
            Authenticated as: <strong className="text-white">{operatorMeta.name}</strong> • <span className="text-brand-orange font-bold">{operatorMeta.designation}</span> ({operatorMeta.department})
          </p>
        </div>

        <div className="flex gap-2 shrink-0 z-10">
          <button
            onClick={() => {
              setSelectedLead(null);
              setActiveEditQuote(null);
              setBomItems([]);
              setActiveTab("draft");
            }}
            className="px-4 py-2 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Draft Custom Quote
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-100 pb-px">
        <button
          onClick={() => setActiveTab("pipeline")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "pipeline"
              ? "border-brand-orange text-brand-navy font-black"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          <Layers className="w-4 h-4 text-brand-orange" />
          CRM Lead Pipeline ({leads.length})
        </button>
        <button
          onClick={() => setActiveTab("draft")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "draft"
              ? "border-brand-orange text-brand-navy font-black"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          <Edit className="w-4 h-4 text-brand-orange" />
          {activeEditQuote ? "Modify Revision Proposal" : "Active Sizing Editor"}
        </button>
        <button
          onClick={() => setActiveTab("active")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "active"
              ? "border-brand-orange text-brand-navy font-black"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 text-brand-orange" />
          Commercial Offerings Ledger ({quotations.length})
        </button>
      </div>

      {/* TAB 1: PIPELINE PIPELINE */}
      {activeTab === "pipeline" && (
        <div className="space-y-6">
          {/* Sizing Stats Dashboard Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/40">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Leads Registered</span>
              <span className="text-2xl font-bold text-brand-navy font-mono mt-1 block">{pipelineMetrics.totals}</span>
              <div className="text-[10px] text-emerald-600 font-semibold mt-1.5">
                • {pipelineMetrics.newLeads} New Unquoted Pipeline
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/40">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Contacted & Surveyed</span>
              <span className="text-2xl font-bold text-brand-navy font-mono mt-1 block">{pipelineMetrics.contacted}</span>
              <div className="text-[10px] text-slate-500 font-semibold mt-1.5">
                Milestone site audits pending pricing
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/40">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Quoted Conversion Rate</span>
              <span className="text-2xl font-bold text-brand-navy font-mono mt-1 block">
                {pipelineMetrics.totals ? Math.round((pipelineMetrics.closed / pipelineMetrics.totals) * 100) : 0}%
              </span>
              <div className="text-[10px] text-emerald-600 font-bold mt-1.5">
                {pipelineMetrics.closed} leads active in deployment stages
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/40">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Commercial Capital Pool</span>
              <span className="text-2xl font-bold text-brand-orange font-mono mt-1 block">
                PKR {(pipelineMetrics.approvedCommercialOutflow / 100000).toFixed(1)} L
              </span>
              <div className="text-[10px] text-slate-500 font-semibold mt-1.5">
                Total locked proposal values approved
              </div>
            </div>
          </div>

          {/* Sizing lead pipelines */}
          <div className="space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Pending Sizing Requests & S.L.As
              </h3>
              <p className="text-[10px] text-slate-400">
                Click "Size & Quote" to draft a proposal based on customer appliances, connected load, and attachments.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {leads.map((lead) => {
                const quoted = quotations.some(q => q.leadId === lead.id);
                return (
                  <div 
                    key={lead.id} 
                    className={`p-4 border rounded-xl flex flex-col justify-between transition-all hover:shadow-md ${
                      quoted ? "bg-slate-50/40 border-slate-200" : "bg-white border-slate-200/80 shadow-xs"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-brand-navy text-sm font-display">{lead.name}</h4>
                            {quoted && (
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded text-[9px] font-bold uppercase font-mono">
                                Quoted
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">Ref: {lead.quotationNo} • City: {lead.city || "Karachi"}</p>
                        </div>
                        <span className="px-2.5 py-1 bg-orange-50 text-brand-orange border border-orange-100 text-[10px] font-bold rounded">
                          {lead.packageName}
                        </span>
                      </div>

                      {/* Engineering specs box */}
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 grid grid-cols-2 gap-y-2 gap-x-4 text-[10.5px]">
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 block uppercase">Property classification</span>
                          <span className="font-semibold text-slate-700">{lead.propertyType || "Residential"} • {lead.electricalConfig || "Single Phase"}</span>
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 block uppercase">Estimated Clear Roof</span>
                          <span className="font-semibold text-slate-700">{lead.roofSize || "Unspecified"} • {lead.roofType || "Concrete"}</span>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-slate-100">
                          <span className="text-[9px] font-bold text-slate-400 block uppercase">Calculated connected load</span>
                          <span className="font-bold text-brand-orange font-mono text-[11px]">{lead.connectedLoad || 3.5} kW</span>
                          <span className="text-[10px] text-slate-500 font-medium font-sans ml-1">
                            (Avg Bill: PKR {lead.monthlyBill?.toLocaleString()})
                          </span>
                        </div>
                      </div>

                      {/* Display appliances counts */}
                      {lead.appliances && lead.appliances.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 block uppercase">Sized Appliances list:</span>
                          <div className="flex flex-wrap gap-1">
                            {lead.appliances.map((app, idx) => (
                              <span key={idx} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 border border-slate-200/60 rounded text-[9px] font-medium font-mono">
                                {app.quantity}x {app.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Display attachments count */}
                      {lead.attachments && lead.attachments.length > 0 && (
                        <div className="flex items-center gap-1 text-emerald-600 font-semibold text-[10px]">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>{lead.attachments.length} Customer upload site attachments found</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex gap-4 text-[10.5px] text-slate-400">
                        <span>Call Back: <strong className={lead.slaCallStatus === "Pending" ? "text-amber-600" : "text-emerald-600"}>{lead.slaCallStatus}</strong></span>
                        <span>Site Survey: <strong className={lead.slaSiteVisitStatus === "Pending" ? "text-amber-600" : "text-emerald-600"}>{lead.slaSiteVisitStatus}</strong></span>
                      </div>

                      <button
                        onClick={() => handleSelectLead(lead)}
                        className="px-3.5 py-1.5 bg-brand-navy hover:bg-slate-800 text-white text-[10.5px] font-bold uppercase rounded cursor-pointer flex items-center gap-1 shadow-xs"
                      >
                        Size & Quote <ArrowRight className="w-3 h-3 text-brand-orange" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACTIVE SIZING EDITOR */}
      {activeTab === "draft" && (
        <form onSubmit={handleSaveQuotation} className="space-y-6">
          <div className="flex flex-col lg:flex-row gap-6">
            
            {/* Left side parameters panel */}
            <div className="flex-1 space-y-6 bg-slate-50/50 p-5 border border-slate-200 rounded-xl">
              
              {/* Target Metadata Banner */}
              <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Quotation Composer Workspace</span>
                  <h3 className="font-bold text-sm text-brand-navy font-display mt-0.5">
                    {activeEditQuote 
                      ? `Revising Quote: ${activeEditQuote.quotationNo} (${activeEditQuote.customerName})` 
                      : selectedLead 
                        ? `Configuring Lead: ${selectedLead.name} (${selectedLead.packageName})` 
                        : "Configuring Custom/Walk-In quotation"}
                  </h3>
                </div>
                {(activeEditQuote || selectedLead) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLead(null);
                      setActiveEditQuote(null);
                      setBomItems([]);
                    }}
                    className="text-xs font-bold uppercase tracking-wider text-rose-600 hover:text-rose-800 cursor-pointer font-mono"
                  >
                    Reset editor
                  </button>
                )}
              </div>

              {/* SECTION A: ENTERPRISE PRICING ENGINE COMPONENTS */}
              <div className="space-y-6">
                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-navy uppercase tracking-wider">
                  <DollarSign className="w-4 h-4 text-brand-orange" />
                  <span>Interactive Sizing & Costing Components</span>
                </div>

                {/* Sub-section 1: Core Solar Hardware Sizing */}
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl space-y-3 shadow-xs">
                  <span className="text-[10px] font-extrabold text-brand-navy uppercase tracking-wider block border-b pb-1 border-slate-200/50">Core Solar Hardware Costs</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Base package cost</label>
                      <input
                        type="number"
                        value={basePackageCost}
                        onChange={(e) => setBasePackageCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Solar PV panels cost</label>
                      <input
                        type="number"
                        value={panelCost}
                        onChange={(e) => setPanelCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Hybrid Smart Inverter</label>
                      <input
                        type="number"
                        value={inverterCost}
                        onChange={(e) => setInverterCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Battery Storage cost</label>
                      <input
                        type="number"
                        value={batteryCost}
                        onChange={(e) => setBatteryCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>
                  </div>
                </div>

                {/* Sub-section 2: Infrastructure & Balance of System */}
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl space-y-3 shadow-xs">
                  <span className="text-[10px] font-extrabold text-brand-navy uppercase tracking-wider block border-b pb-1 border-slate-200/50">Infrastructure & Electrical Hardware</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Mounting Structure Stand</label>
                      <input
                        type="number"
                        value={structureCost}
                        onChange={(e) => setStructureCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Protection Breaker Box</label>
                      <input
                        type="number"
                        value={protectionCost}
                        onChange={(e) => setProtectionCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">AC/DC Cables & copper</label>
                      <input
                        type="number"
                        value={cableCost}
                        onChange={(e) => setCableCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Surplus hardware/acc.</label>
                      <input
                        type="number"
                        value={additionalEquipmentCost}
                        onChange={(e) => setAdditionalEquipmentCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>
                  </div>
                </div>

                {/* Sub-section 3: Labor, Logistics & Civil Works */}
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl space-y-3 shadow-xs">
                  <span className="text-[10px] font-extrabold text-brand-navy uppercase tracking-wider block border-b pb-1 border-slate-200/50">Engineering, Labor & Logistics Support</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Installation Labor</label>
                      <input
                        type="number"
                        value={installationCost}
                        onChange={(e) => setInstallationCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Logistics / Transport</label>
                      <input
                        type="number"
                        value={transportationCost}
                        onChange={(e) => setTransportationCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Net Metering Support</label>
                      <input
                        type="number"
                        value={netMeteringCost}
                        onChange={(e) => setNetMeteringCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Engineering Charges</label>
                      <input
                        type="number"
                        value={engineeringCost}
                        onChange={(e) => setEngineeringCost(parseInt(e.target.value) || 0)}
                        className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-200/60 pt-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Markup Margin %</label>
                    <input
                      type="number"
                      value={marginPercent}
                      onChange={(e) => setMarginPercent(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Federal Tax %</label>
                    <input
                      type="number"
                      value={taxPercent}
                      onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Discount amount (PKR)</label>
                    <input
                      type="number"
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(parseInt(e.target.value) || 0)}
                      className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy font-mono rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Memo Notes</label>
                    <input
                      type="text"
                      value={quoteMemo}
                      onChange={(e) => setQuoteMemo(e.target.value)}
                      className="w-full bg-white px-3 py-1.5 border border-slate-200 text-xs font-bold text-brand-navy rounded"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION B: STRUCTURED BILL OF MATERIALS (BOM) BUILDER */}
              <div className="space-y-4 border-t border-slate-200/60 pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-brand-navy uppercase tracking-wider">
                    <Package className="w-4 h-4 text-brand-orange" />
                    <span>Structured Bill of Materials (BOM) Assembly</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 font-bold">
                    {bomItems.length} Core Items Configured
                  </span>
                </div>

                {/* Live BOM Item list with Reordering and MediaPicker selection */}
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {bomItems.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 text-xs font-medium border border-slate-200 rounded-lg bg-white">
                      * Bill of Materials is currently empty. Use the quick selector below to append product components.
                    </div>
                  ) : (
                    bomItems.map((item, idx) => (
                      <div key={item.id} className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-4 text-xs hover:border-slate-300">
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-brand-navy">{item.quantity}x {item.name}</span>
                            <span className="px-1.5 py-0.2 bg-slate-100 text-slate-500 rounded text-[9px] font-bold uppercase tracking-wider">
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-500 leading-relaxed truncate">{item.specs}</p>
                          <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
                            <span>Price: PKR {item.price.toLocaleString()}</span>
                            <span>Warranty: {item.warranty}</span>
                          </div>
                        </div>

                        {/* Interactive Media Picker trigger inside BOM row */}
                        <div className="shrink-0 w-32">
                          <MediaPicker 
                            value={item.image || ""} 
                            onChange={(url) => {
                              const updated = [...bomItems];
                              updated[idx].image = url;
                              setBomItems(updated);
                            }}
                            placeholder="Pick item image"
                          />
                        </div>

                        {/* Control actions & Reordering buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveBOMItem(idx, "up")}
                            className="p-1 border border-slate-100 rounded hover:bg-slate-50 cursor-pointer"
                            disabled={idx === 0}
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBOMItem(idx, "down")}
                            className="p-1 border border-slate-100 rounded hover:bg-slate-50 cursor-pointer"
                            disabled={idx === bomItems.length - 1}
                          >
                            ▼
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveBOMItem(idx)}
                            className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer ml-1"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Quick select component append to active BOM */}
                <div className="p-3 border border-slate-200 rounded-lg bg-white space-y-3">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Quick Append Hardware Component from Active Catalog
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Pick Product</label>
                      <select
                        value={tempProduct}
                        onChange={(e) => handleCatalogItemSelect(e.target.value)}
                        className="w-full p-1.5 border border-slate-200 text-xs font-semibold text-brand-navy rounded bg-white"
                      >
                        <option value="">-- Choose Product --</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} (PKR {p.price.toLocaleString()})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Unit Price (PKR)</label>
                      <input
                        type="number"
                        placeholder="Price Override"
                        value={tempPriceOverride}
                        onChange={(e) => setTempPriceOverride(e.target.value)}
                        className="w-full p-1.5 border border-slate-200 text-xs font-mono rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Unit Internal Cost</label>
                      <input
                        type="number"
                        placeholder="Cost Override"
                        value={tempCostOverride}
                        onChange={(e) => setTempCostOverride(e.target.value)}
                        className="w-full p-1.5 border border-slate-200 text-xs font-mono rounded"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Product Specifications override</label>
                      <input
                        type="text"
                        placeholder="Specs, ratings, brand parameters"
                        value={tempSpecsOverride}
                        onChange={(e) => setTempSpecsOverride(e.target.value)}
                        className="w-full p-1.5 border border-slate-200 text-xs font-semibold rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Warranty duration</label>
                      <input
                        type="text"
                        placeholder="e.g. 10-Year Warranty"
                        value={tempWarrantyOverride}
                        onChange={(e) => setTempWarrantyOverride(e.target.value)}
                        className="w-full p-1.5 border border-slate-200 text-xs font-semibold rounded"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <MediaPicker 
                        value={tempImage} 
                        onChange={setTempImage} 
                        label="Product Custom Image Reference"
                      />
                    </div>

                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Quantity</label>
                        <input
                          type="number"
                          min="1"
                          value={tempQty}
                          onChange={(e) => setTempQty(parseInt(e.target.value) || 1)}
                          className="w-full p-1.5 border border-slate-200 text-xs font-mono rounded text-center"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAppendBOMItem}
                        disabled={!tempProduct}
                        className="px-4 py-2 bg-brand-navy hover:bg-slate-800 disabled:opacity-50 text-white text-[11px] font-bold uppercase tracking-wider rounded cursor-pointer shrink-0"
                      >
                        Append
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right side commercial audit & financial charts */}
            <div className="w-full lg:w-[380px] shrink-0 space-y-6">
              
              {/* SECTION C: THE COMMERCIAL AUDIT PANEL (Hidden from customers!) */}
              <div className="p-5 border border-emerald-200 rounded-xl bg-emerald-50/30 space-y-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase tracking-wider pb-1.5 border-b border-emerald-100">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Corporate Sizing Audit Control</span>
                </div>

                <div className="space-y-3 font-mono text-xs">
                  <div className="flex justify-between border-b border-emerald-100/50 pb-2">
                    <span className="text-slate-500">Raw Internal cost:</span>
                    <span className="font-bold text-brand-navy">PKR {calculatedInternalCost.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between border-b border-emerald-100/50 pb-2">
                    <span className="text-slate-500">Margin Markup amount:</span>
                    <span className="font-bold text-brand-navy">PKR {calculatedMarginAmount.toLocaleString()} ({marginPercent}%)</span>
                  </div>

                  <div className="flex justify-between border-b border-emerald-100/50 pb-2">
                    <span className="text-slate-500">Estimated Corporate Profit:</span>
                    <span className="font-bold text-emerald-700">PKR {calculatedEstimatedProfit.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between border-b border-emerald-100/50 pb-2">
                    <span className="text-slate-500">Est. Profit Margin %:</span>
                    <span className={`font-black ${calculatedProfitMarginPercent >= 15 ? "text-emerald-700" : "text-amber-600"}`}>
                      {calculatedProfitMarginPercent}%
                    </span>
                  </div>

                  <div className="flex justify-between text-sm font-black text-brand-navy pt-1.5">
                    <span>Final Grand Total:</span>
                    <span className="text-brand-orange text-base">PKR {calculatedGrandTotal.toLocaleString()}</span>
                  </div>
                </div>

                {/* Sizing compliance alerts */}
                {calculatedProfitMarginPercent < 12 && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded text-[10.5px] text-rose-800 font-semibold flex items-start gap-1.5 leading-relaxed">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                    <span>Warning: Profit margin falls below Corporate 12% guideline index. Please increase markup or optimize component sourcing.</span>
                  </div>
                )}

                {marginPercent < 15 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded text-[10.5px] text-amber-800 font-semibold flex items-start gap-1.5 leading-relaxed">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>Warning: Sizing margin markup is low ({marginPercent}%). Standard corporate markup target is 15-25%. Verify project profitability.</span>
                  </div>
                )}

                {discountAmount > (calculatedInternalCost * 0.1) && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded text-[10.5px] text-rose-800 font-semibold flex items-start gap-1.5 leading-relaxed">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                    <span>Warning: High discount specified! Discount (PKR {discountAmount.toLocaleString()}) exceeds 10% of raw hardware and labor cost. Requires managerial sign-off.</span>
                  </div>
                )}
              </div>

              {/* Dynamic Cost breakdown PieChart */}
              <div className="p-4 border border-slate-200 rounded-xl bg-white space-y-3">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                  BOM Equipment Cost Weightage
                </span>
                
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={costBreakdownData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {costBreakdownData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `PKR ${value.toLocaleString()}`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="text-[9.5px] grid grid-cols-2 gap-2 text-slate-500 font-medium">
                  {costBreakdownData.map((entry, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                      <span className="truncate">{entry.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sizing checklist for quotation reviews */}
              <div className="p-5 border border-slate-200 rounded-xl bg-slate-50/50 space-y-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-navy uppercase tracking-wider pb-1.5 border-b border-slate-200">
                  <ClipboardCheck className="w-4 h-4 text-brand-orange" />
                  <span>Technical & Commercial Review Checklist</span>
                </div>

                <div className="space-y-3 text-xs">
                  <label className="flex items-start gap-2.5 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={techAuditCompleted}
                      onChange={(e) => setTechAuditCompleted(e.target.checked)}
                      className="mt-0.5 rounded text-brand-orange focus:ring-brand-orange border-slate-300 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-700 block">Technical Site Audit Confirmed</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">Rooftop shading cleared, phase config single/three verified.</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={commercialComplianceCompleted}
                      onChange={(e) => setCommercialComplianceCompleted(e.target.checked)}
                      className="mt-0.5 rounded text-brand-orange focus:ring-brand-orange border-slate-300 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-700 block">Commercial Compliance approved</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">Federal taxes aligned, milestones established standard.</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* SECTION D: REVISION MOTIVATIONS (Comment summary when modifying) */}
              {activeEditQuote && (
                <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl space-y-3">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest block font-mono">
                    Revision Audit Logging
                  </span>
                  <div>
                    <label className="block text-[9.5px] text-slate-500 font-semibold mb-1">
                      Summarize the structural or commercial changes *
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="e.g. Adjusted markup and replaced batteries with long-lifecycle LiFePO4 packs."
                      value={revisionSummaryComment}
                      onChange={(e) => setRevisionSummaryComment(e.target.value)}
                      className="w-full bg-white px-2.5 py-1.5 border border-slate-200 rounded text-xs text-brand-navy resize-none"
                    />
                  </div>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={activeEditQuote && !revisionSummaryComment.trim()}
                className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-md flex items-center justify-center gap-1.5 shadow-md shadow-brand-orange/10 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {activeEditQuote ? "Commit Revision Snapshot" : "Lock Sizing & Create Proposal"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: ACTIVE OFFERINGS LEDGER */}
      {activeTab === "active" && (
        <div className="space-y-4">
          
          {/* Filtering bar panel */}
          <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex flex-1 flex-col sm:flex-row items-stretch gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search by name, quote number, contact..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-md bg-white text-xs text-brand-navy"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-md bg-white text-xs font-semibold text-slate-600"
              >
                <option value="ALL">All Statuses</option>
                <option value="Draft">Draft</option>
                <option value="Under Review">Under Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Sent">Sent</option>
                <option value="Accepted">Accepted</option>
                <option value="Project Created">Project Created</option>
              </select>

              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-md bg-white text-xs font-semibold text-slate-600"
              >
                <option value="ALL">All Cities</option>
                <option value="Karachi">Karachi</option>
                <option value="Lahore">Lahore</option>
                <option value="Islamabad">Islamabad</option>
                <option value="Rawalpindi">Rawalpindi</option>
                <option value="Peshawar">Peshawar</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span className="shrink-0">Sort By:</span>
              <button
                onClick={() => {
                  if (sortField === "date") setSortDirection(prev => prev === "desc" ? "asc" : "desc");
                  else setSortField("date");
                }}
                className={`px-2.5 py-1.5 border rounded cursor-pointer ${sortField === "date" ? "bg-brand-navy text-white border-brand-navy" : "bg-white border-slate-200"}`}
              >
                Date
              </button>
              <button
                onClick={() => {
                  if (sortField === "total") setSortDirection(prev => prev === "desc" ? "asc" : "desc");
                  else setSortField("total");
                }}
                className={`px-2.5 py-1.5 border rounded cursor-pointer ${sortField === "total" ? "bg-brand-navy text-white border-brand-navy" : "bg-white border-slate-200"}`}
              >
                Grand Total
              </button>
            </div>
          </div>

          {/* Grid of active Quotations */}
          {filteredQuotations.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-medium border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              No commercial quotation offerings found matching active search indices.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredQuotations.map((quote) => (
                <div 
                  key={quote.id} 
                  className="border border-slate-200 bg-white rounded-xl shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-mono text-[9px] font-bold text-slate-400 block tracking-widest">{quote.quotationNo}</span>
                        <h4 className="font-bold text-brand-navy text-sm font-display truncate max-w-[150px] mt-0.5">{quote.customerName}</h4>
                        <span className="text-[10px] text-slate-400 font-medium">{quote.city || "Karachi"}</span>
                      </div>

                      {/* Unified Status Badge */}
                      <span className={`px-2.5 py-0.5 rounded text-[9px] font-mono font-black uppercase ${
                        quote.status === "Approved" || quote.status === "Accepted" || quote.status === "Project Created"
                          ? "bg-emerald-50 text-emerald-700"
                          : quote.status === "Under Review"
                            ? "bg-amber-50 text-amber-700"
                            : quote.status === "Draft"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-rose-50 text-rose-700"
                      }`}>
                        {quote.status}
                      </span>
                    </div>

                    <div className="py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-center font-mono">
                      <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider">Total Invoiced Amount</span>
                      <span className="text-base font-black text-brand-navy block mt-0.5">
                        Rs. {quote.totalPrice.toLocaleString("en-PK")}
                      </span>
                    </div>

                    <div className="text-[10.5px] text-slate-500 space-y-1">
                      <span className="font-bold text-[9px] uppercase tracking-wider text-slate-400 block">Equipment Checklist ({quote.items?.length || 0}):</span>
                      <ul className="space-y-0.5 max-h-20 overflow-y-auto pl-1 text-[10px]">
                        {quote.items?.slice(0, 3).map((it, idx) => (
                          <li key={idx} className="truncate">• {it}</li>
                        ))}
                        {quote.items && quote.items.length > 3 && (
                          <li className="text-brand-orange italic font-bold">And {quote.items.length - 3} more items...</li>
                        )}
                      </ul>
                    </div>

                    {/* Sizing compliance ticks */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                      <span>Revision No: <strong className="text-brand-navy font-mono font-bold">v{quote.currentRevisionNo || 1}</strong></span>
                      {quote.revisions && quote.revisions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleOpenRevisionCompare(quote)}
                          className="text-brand-orange hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                        >
                          <History className="w-3 h-3" /> Compare Hist.
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                    {/* Direct dispatch on WhatsApp */}
                    <button
                      type="button"
                      onClick={() => handleDispatchWhatsApp(quote)}
                      className="w-full py-2 bg-[#25d366] hover:bg-[#128c7e] text-white text-[10px] font-bold uppercase tracking-wider rounded-md text-center flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Dispatch via WhatsApp
                    </button>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveViewQuote(quote)}
                        className="flex-1 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-bold uppercase rounded cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect PDF
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTriggerEdit(quote)}
                        className="p-1.5 border border-slate-200 hover:bg-slate-50 text-brand-navy rounded cursor-pointer"
                        title="Draft modification revision"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteQuotation(quote.id)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 rounded cursor-pointer"
                        title="Delete proposal"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Quick review change actions */}
                    {quote.status === "Draft" && (
                      <div className="grid grid-cols-2 gap-2 pt-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(quote.id, "Under Review")}
                          className="py-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 text-[9px] font-bold uppercase rounded cursor-pointer"
                        >
                          Send to Review
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(quote.id, "Approved")}
                          className="py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[9px] font-bold uppercase rounded cursor-pointer"
                        >
                          Quick Approve
                        </button>
                      </div>
                    )}

                    {quote.status === "Under Review" && (
                      <div className="grid grid-cols-2 gap-2 pt-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(quote.id, "Approved")}
                          className="py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold uppercase rounded cursor-pointer"
                        >
                          Approve quote
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(quote.id, "Rejected")}
                          className="py-1 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[9px] font-bold uppercase rounded cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {quote.status === "Approved" && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(quote.id, "Sent")}
                        className="w-full py-1.5 bg-brand-navy hover:bg-slate-800 text-white text-[10px] font-bold uppercase tracking-wider rounded-md text-center cursor-pointer transition-colors mt-1"
                      >
                        Mark as Sent
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: COMPARATIVE REVISION COMPARISON */}
      {compareRevisionQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-navy/70 backdrop-blur-xs">
          <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col border-t-4 border-brand-orange text-slate-800 text-xs">
            <div className="bg-brand-navy text-white p-5 flex justify-between items-center">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Revision History Audit Trail</span>
                <h3 className="font-bold text-sm text-white">Quotation {compareRevisionQuote.quotationNo} Comparisons</h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareRevisionQuote(null)}
                className="text-xs font-bold uppercase tracking-widest text-slate-300 hover:text-white cursor-pointer"
              >
                Close Compare
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-6 flex-1 bg-slate-50">
              {restoreFeedback && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-950 p-3 rounded-lg leading-relaxed text-[11px] font-semibold flex gap-2 items-center">
                  <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                  <span>{restoreFeedback}</span>
                </div>
              )}

              <div className="bg-amber-50 border border-amber-200 text-amber-950 p-3 rounded-lg leading-relaxed text-[11px] flex gap-2">
                <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>Select any two prior modification snapshots from the dropdowns below to compare equipment quantities, markups, and grand total adjustments side-by-side.</span>
              </div>

              {/* Selector columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Column A */}
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-4 shadow-xs">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="font-bold text-brand-navy block">Snapshot Version A</span>
                    <select
                      value={selectedRevisionA}
                      onChange={(e) => setSelectedRevisionA(parseInt(e.target.value) || 0)}
                      className="p-1 border border-slate-200 rounded text-xs bg-white font-mono font-bold text-slate-600"
                    >
                      <option value={0}>Active Offering (v{compareRevisionQuote.currentRevisionNo})</option>
                      {compareRevisionQuote.revisions?.map((rev, idx) => (
                        <option key={idx} value={idx + 1}>Revision v{rev.revisionNo} ({rev.updatedBy})</option>
                      ))}
                    </select>
                  </div>

                  {/* Render Version A Metrics */}
                  {(() => {
                    const rev = selectedRevisionA === 0 
                      ? compareRevisionQuote 
                      : compareRevisionQuote.revisions?.[selectedRevisionA - 1]?.pricingEngine || compareRevisionQuote;
                    
                    const bomList = selectedRevisionA === 0
                      ? compareRevisionQuote.bom || []
                      : compareRevisionQuote.revisions?.[selectedRevisionA - 1]?.bom || [];

                    return (
                      <div className="space-y-3">
                        <div className="p-2.5 bg-slate-50 rounded border border-slate-100 font-mono text-center">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Version A Grand Total</span>
                          <span className="text-base font-black text-brand-navy">PKR {rev.totalPrice.toLocaleString()}</span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block uppercase">Pricing Breakdown Snapshot:</span>
                          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-600">
                            <div>Internal Raw Cost:</div>
                            <div className="font-bold text-right">PKR {rev.internalCost?.toLocaleString() || "Unrecorded"}</div>
                            <div>Markup Margin %:</div>
                            <div className="font-bold text-right">{rev.marginPercent || quoteMemo}%</div>
                            <div>Federal Taxes:</div>
                            <div className="font-bold text-right">PKR {rev.taxAmount?.toLocaleString() || "Included"}</div>
                            <div>Discount Deduct:</div>
                            <div className="font-bold text-right">PKR {rev.discountAmount?.toLocaleString() || 0}</div>
                          </div>
                        </div>

                        <div className="space-y-1 pt-2 border-t">
                          <span className="text-[10px] text-slate-400 font-bold block uppercase">BOM Items Snapshot ({bomList.length}):</span>
                          <div className="space-y-1 max-h-40 overflow-y-auto text-[11px] text-slate-600">
                            {bomList.map((b: any, idx: number) => (
                              <div key={idx} className="flex justify-between border-b pb-1">
                                <span>{b.quantity}x {b.name}</span>
                                <span className="font-bold">PKR {b.price?.toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        {selectedRevisionA > 0 && (
                          <button
                            type="button"
                            onClick={() => handleRestoreRevision(selectedRevisionA - 1)}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase rounded text-[9.5px] tracking-wider cursor-pointer mt-3 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Restore This Snapshot (v{compareRevisionQuote.revisions?.[selectedRevisionA - 1]?.revisionNo})
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Column B */}
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-4 shadow-xs">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="font-bold text-brand-navy block">Snapshot Version B</span>
                    <select
                      value={selectedRevisionB}
                      onChange={(e) => setSelectedRevisionB(parseInt(e.target.value) || 0)}
                      className="p-1 border border-slate-200 rounded text-xs bg-white font-mono font-bold text-slate-600"
                    >
                      <option value={0}>Active Offering (v{compareRevisionQuote.currentRevisionNo})</option>
                      {compareRevisionQuote.revisions?.map((rev, idx) => (
                        <option key={idx} value={idx + 1}>Revision v{rev.revisionNo} ({rev.updatedBy})</option>
                      ))}
                    </select>
                  </div>

                  {/* Render Version B Metrics */}
                  {(() => {
                    const rev = selectedRevisionB === 0 
                      ? compareRevisionQuote 
                      : compareRevisionQuote.revisions?.[selectedRevisionB - 1]?.pricingEngine || compareRevisionQuote;
                    
                    const bomList = selectedRevisionB === 0
                      ? compareRevisionQuote.bom || []
                      : compareRevisionQuote.revisions?.[selectedRevisionB - 1]?.bom || [];

                    return (
                      <div className="space-y-3">
                        <div className="p-2.5 bg-slate-50 rounded border border-slate-100 font-mono text-center">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Version B Grand Total</span>
                          <span className="text-base font-black text-brand-navy">PKR {rev.totalPrice.toLocaleString()}</span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block uppercase">Pricing Breakdown Snapshot:</span>
                          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-600">
                            <div>Internal Raw Cost:</div>
                            <div className="font-bold text-right">PKR {rev.internalCost?.toLocaleString() || "Unrecorded"}</div>
                            <div>Markup Margin %:</div>
                            <div className="font-bold text-right">{rev.marginPercent || quoteMemo}%</div>
                            <div>Federal Taxes:</div>
                            <div className="font-bold text-right">PKR {rev.taxAmount?.toLocaleString() || "Included"}</div>
                            <div>Discount Deduct:</div>
                            <div className="font-bold text-right">PKR {rev.discountAmount?.toLocaleString() || 0}</div>
                          </div>
                        </div>

                        <div className="space-y-1 pt-2 border-t">
                          <span className="text-[10px] text-slate-400 font-bold block uppercase">BOM Items Snapshot ({bomList.length}):</span>
                          <div className="space-y-1 max-h-40 overflow-y-auto text-[11px] text-slate-600">
                            {bomList.map((b: any, idx: number) => (
                              <div key={idx} className="flex justify-between border-b pb-1">
                                <span>{b.quantity}x {b.name}</span>
                                <span className="font-bold">PKR {b.price?.toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        {selectedRevisionB > 0 && (
                          <button
                            type="button"
                            onClick={() => handleRestoreRevision(selectedRevisionB - 1)}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase rounded text-[9.5px] tracking-wider cursor-pointer mt-3 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Restore This Snapshot (v{compareRevisionQuote.revisions?.[selectedRevisionB - 1]?.revisionNo})
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Revision history summary logging comments list */}
              {compareRevisionQuote.revisions && compareRevisionQuote.revisions.length > 0 && (
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">
                    Modification Summary Logs
                  </span>
                  <div className="space-y-2.5 divide-y divide-slate-100 max-h-40 overflow-y-auto pr-1">
                    {compareRevisionQuote.revisions.map((rev, i) => (
                      <div key={i} className="pt-2 text-xs">
                        <div className="flex justify-between font-semibold text-brand-navy">
                          <span>Revision Snapshot v{rev.revisionNo}</span>
                          <span className="text-[10.5px] text-slate-400 font-mono font-medium">{new Date(rev.updatedAt).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed mt-0.5">{rev.changeSummary}</p>
                        <span className="text-[9.5px] text-slate-400">By: <strong className="text-slate-500">{rev.updatedBy}</strong></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* INSPECT DETAIL PROPOSAL MODAL */}
      {activeViewQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-navy/70 backdrop-blur-xs">
          <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border-t-4 border-brand-orange text-slate-800 text-xs">
            <div className="bg-brand-navy text-white p-5 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-orange" />
                <div>
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest font-mono">Quotation Audit Viewer</span>
                  <h3 className="font-bold text-sm text-white">Proposal Specs • Ref: {activeViewQuote.quotationNo}</h3>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => generateProposalPDF(activeViewQuote)}
                  className="px-3.5 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10.5px] font-bold uppercase rounded cursor-pointer transition-all flex items-center gap-1 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" /> Download Proposal PDF
                </button>
                <button
                  type="button"
                  onClick={() => setActiveViewQuote(null)}
                  className="text-xs font-bold uppercase tracking-widest text-slate-300 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50">
              
              {/* Cover layout grids */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Client Profile */}
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono border-b pb-1">
                    Client coordinates & specifications
                  </span>
                  <div className="space-y-1.5 font-sans">
                    <div className="text-slate-500 font-medium">Customer Full Name:</div>
                    <div className="font-bold text-brand-navy text-[13px]">{activeViewQuote.customerName}</div>
                    <div className="text-slate-500 font-medium">Contact Phone number:</div>
                    <div className="font-semibold text-slate-700">{activeViewQuote.customerPhone}</div>
                    <div className="text-slate-500 font-medium">Email coordinates:</div>
                    <div className="font-semibold text-slate-700">{activeViewQuote.customerEmail}</div>
                    <div className="text-slate-500 font-medium">Installation Address:</div>
                    <div className="font-medium text-slate-600 leading-relaxed">{activeViewQuote.customerAddress}</div>
                  </div>
                </div>

                {/* Technical engineering sizing metadata */}
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono border-b pb-1">
                    Technical Sizing Specs
                  </span>
                  <div className="space-y-2.5 font-sans">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">Property Classification</span>
                        <span className="font-semibold text-slate-700">{activeViewQuote.propertyType || "Residential"}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">Phase connection</span>
                        <span className="font-semibold text-slate-700">{activeViewQuote.electricalConfig || "Single Phase"}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">Rooftop Surface Type</span>
                        <span className="font-semibold text-slate-700">{activeViewQuote.roofType || "Concrete"}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">Rooftop size space</span>
                        <span className="font-semibold text-slate-700">{activeViewQuote.roofSize || "Unspecified"}</span>
                      </div>
                    </div>

                    <div className="p-2.5 bg-orange-50/50 border border-orange-100 rounded text-[11px] leading-relaxed">
                      Connected Operating Load: <strong className="text-brand-orange font-mono text-xs block mt-0.5">{activeViewQuote.connectedLoad || 3.5} kW Peak Power</strong>
                    </div>

                    {/* Operator Credentials metadata */}
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase">Sizing proposal compiled by:</span>
                      <span className="font-bold text-brand-navy block mt-0.5">{activeViewQuote.preparedBy?.name || operatorMeta.name}</span>
                      <span className="text-[10px] text-slate-500">{activeViewQuote.preparedBy?.designation || operatorMeta.designation} ({activeViewQuote.preparedBy?.department || operatorMeta.department})</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic BOM Table List */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="bg-brand-navy text-white px-4 py-3 font-bold font-display uppercase tracking-wider flex justify-between items-center text-[10.5px]">
                  <span>Equipment Component specifications (Bill of Materials)</span>
                  <span>{activeViewQuote.bom?.length || 0} Components</span>
                </div>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-100 font-bold border-b border-slate-200">
                      <th className="p-3">S.#</th>
                      <th className="p-3">Equipment component</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Warranty</th>
                      <th className="p-3 text-right">Unit cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(activeViewQuote.bom && activeViewQuote.bom.length > 0 ? activeViewQuote.bom : [
                      { name: "Solar PV Panels Jinko Tier-1", quantity: 6, warranty: "25-Year", price: 100000, specs: "Jinko 580w A-Grade panels" },
                      { name: "Smart Hybrid Inverter 3kW", quantity: 1, warranty: "5-Year", price: 80000, specs: "Crown PV Smart LV Single Phase" },
                      { name: "Galvanized Heavy L2 stand", quantity: 3, warranty: "5-Year", price: 18000, specs: "Hot dipped galvanized stands" }
                    ]).map((b: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="p-3 font-semibold text-slate-400">{idx + 1}</td>
                        <td className="p-3">
                          <span className="font-bold text-brand-navy block">{b.name}</span>
                          <span className="text-[10px] text-slate-500 mt-0.5 block">{b.specs}</span>
                        </td>
                        <td className="p-3 text-center font-semibold text-slate-600">{b.quantity}</td>
                        <td className="p-3 text-right text-slate-500 font-medium">{b.warranty}</td>
                        <td className="p-3 text-right font-mono font-bold text-slate-700">Included</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Sizing Billing summary row */}
              <div className="bg-white p-5 border border-slate-200 rounded-xl space-y-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono border-b pb-1.5">
                  Commercial costings breakdown summary
                </span>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded text-center">
                    <span className="text-[9px] text-slate-400 block uppercase font-bold">Equipment Sizing Sum</span>
                    <span className="font-bold text-brand-navy text-[13px] mt-0.5 block">PKR {activeViewQuote.internalCost?.toLocaleString() || activeViewQuote.totalPrice.toLocaleString()}</span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded text-center">
                    <span className="text-[9px] text-slate-400 block uppercase font-bold">Milestone services</span>
                    <span className="font-bold text-brand-navy text-[13px] mt-0.5 block">PKR {((activeViewQuote.installationCost || 0) + (activeViewQuote.transportationCost || 0) + (activeViewQuote.engineeringCost || 0)).toLocaleString()}</span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded text-center">
                    <span className="text-[9px] text-slate-400 block uppercase font-bold">Taxes & Duties</span>
                    <span className="font-bold text-brand-navy text-[13px] mt-0.5 block">PKR {activeViewQuote.taxAmount?.toLocaleString() || "Included"}</span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded text-center">
                    <span className="text-[9px] text-slate-400 block uppercase font-bold">Milestone down payment</span>
                    <span className="font-bold text-brand-orange text-[13px] mt-0.5 block">PKR {Math.round((activeViewQuote.totalPrice * 0.65)).toLocaleString()} (65%)</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t text-sm font-black text-brand-navy">
                  <span>Grand Total commercial value locking:</span>
                  <span className="text-brand-orange text-lg font-mono">PKR {activeViewQuote.totalPrice.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
