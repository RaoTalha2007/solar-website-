import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Warehouse, WarehouseLocation, StockTransfer, StockAdjustment, WarehouseLog, Product,
  StockReservation, StockLedgerEntry, ReorderRule, ValuationSummary
} from "../../types";
import { 
  dbGetWarehouses, dbSaveWarehouse, dbDeleteWarehouse,
  dbGetWarehouseLocations, dbSaveWarehouseLocation, dbDeleteWarehouseLocation,
  dbGetStockTransfers, dbCreateStockTransfer, dbProcessStockTransferAction,
  dbGetStockAdjustments, dbCreateStockAdjustment, dbGetWarehouseLogs,
  dbGetProducts,
  dbGetStockLedger, dbGetReservations, dbCreateReservation, dbCancelReservation,
  dbFulfillReservation, dbStockIn, dbStockOut, dbGetValuation, dbGetReorderRules,
  dbSaveReorderRule, dbGetInventoryAlerts
} from "../../lib/supabase";
import { 
  Warehouse as WhIcon, Plus, Edit, Trash2, ArrowLeftRight, Settings, CheckCircle, 
  XCircle, AlertTriangle, ListFilter, Clipboard, Info, BarChart3, Search, Calendar, 
  MapPin, ShieldCheck, Box, RefreshCw, FileText, ArrowRight, CornerDownRight, History,
  DollarSign, Barcode, Clock, ShieldAlert, Sparkles
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from "recharts";

const COLORS = ["#0f172a", "#f97316", "#06b6d4", "#84cc16", "#eab308", "#3b82f6"];

export default function AdminWarehouses() {
  // Navigation State
  const [activeSubTab, setActiveSubTab] = useState<"dashboard" | "warehouses" | "locations" | "transfers" | "adjustments" | "operations" | "ledger">("dashboard");

  // Auth User context
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Core Data State
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [warehouseLogs, setWarehouseLogs] = useState<WarehouseLog[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Advanced Inventory Data States (Phase 5)
  const [stockLedger, setStockLedger] = useState<StockLedgerEntry[]>([]);
  const [reservations, setReservations] = useState<StockReservation[]>([]);
  const [valuation, setValuation] = useState<ValuationSummary[]>([]);
  const [reorderRules, setReorderRules] = useState<ReorderRule[]>([]);
  const [lowStockAlerts, setLowStockAlerts] = useState<any[]>([]);
  const [expiringAlerts, setExpiringAlerts] = useState<any[]>([]);

  // Advanced Modals & Forms (Phase 5)
  const [stockInModalOpen, setStockInModalOpen] = useState(false);
  const [stockInForm, setStockInForm] = useState({
    productId: "",
    warehouseId: "",
    qty: 10,
    costPrice: 20000,
    batchNo: "",
    serialNo: "",
    expiryDate: "",
    rack: "Rack-01",
    shelf: "Shelf-A",
    bin: "Bin-01",
    referenceNo: "",
    barcode: "",
    qrCode: ""
  });

  const [stockOutModalOpen, setStockOutModalOpen] = useState(false);
  const [stockOutForm, setStockOutForm] = useState({
    productId: "",
    warehouseId: "",
    qty: 5,
    batchNo: "",
    serialNo: "",
    valuationMethod: "FIFO" as "FIFO" | "LIFO" | "Weighted Average",
    referenceNo: "",
    notes: ""
  });

  const [reservationModalOpen, setReservationModalOpen] = useState(false);
  const [reservationForm, setReservationForm] = useState({
    productId: "",
    warehouseId: "",
    qty: 5,
    reservedFor: "",
    notes: ""
  });

  const [reorderModalOpen, setReorderModalOpen] = useState(false);
  const [reorderForm, setReorderForm] = useState({
    productId: "",
    warehouseId: "",
    minStock: 10,
    reorderLevel: 25,
    maxStock: 200,
    isActive: true
  });

  // Forms & Modal States
  const [whModalOpen, setWhModalOpen] = useState(false);
  const [editingWh, setEditingWh] = useState<Warehouse | null>(null);
  const [whForm, setWhForm] = useState({
    name: "",
    code: "",
    location: "",
    manager: "",
    capacity: 1000,
    status: "Active"
  });

  const [locModalOpen, setLocModalOpen] = useState(false);
  const [editingLoc, setEditingLoc] = useState<WarehouseLocation | null>(null);
  const [locForm, setLocForm] = useState({
    warehouseId: "",
    rack: "",
    shelf: "",
    bin: "",
    productId: "",
    qty: 0
  });

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    productId: "",
    qty: 1,
    sourceWarehouseId: "",
    targetWarehouseId: "",
    remarks: ""
  });

  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);
  const [adjustmentForm, setAdjustmentForm] = useState({
    productId: "",
    warehouseId: "",
    qtyChange: 0,
    reason: "Audit Variance" as any,
    notes: ""
  });

  const [rejectionModalOpen, setRejectionModalOpen] = useState(false);
  const [rejectingTransferId, setRejectingTransferId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Search/Filters
  const [whFilter, setWhFilter] = useState("");
  const [locProductFilter, setLocProductFilter] = useState("");
  const [locWhFilter, setLocWhFilter] = useState("");
  const [transferSearch, setTransferSearch] = useState("");
  const [adjustmentSearch, setAdjustmentSearch] = useState("");

  // Load User and Data
  useEffect(() => {
    try {
      const stored = localStorage.getItem("bsec_current_user");
      if (stored) {
        setCurrentUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [whs, locs, trs, adjs, logs, prods, ledger, resvs, val, rules, alerts] = await Promise.all([
        dbGetWarehouses(),
        dbGetWarehouseLocations(),
        dbGetStockTransfers(),
        dbGetStockAdjustments(),
        dbGetWarehouseLogs(),
        dbGetProducts(),
        dbGetStockLedger(),
        dbGetReservations(),
        dbGetValuation(),
        dbGetReorderRules(),
        dbGetInventoryAlerts()
      ]);
      setWarehouses(whs);
      setLocations(locs);
      setTransfers(trs);
      setAdjustments(adjs);
      setWarehouseLogs(logs);
      setProducts(prods);
      setStockLedger(ledger);
      setReservations(resvs);
      setValuation(val);
      setReorderRules(rules);
      setLowStockAlerts(alerts.lowStockAlerts || []);
      setExpiringAlerts(alerts.expiringAlerts || []);
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to sync warehouse data registries.");
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 5000);
  };

  // --- ADVANCED INVENTORY PHASE 5 HANDLERS ---
  const handleStockInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockInForm.productId || !stockInForm.warehouseId || !stockInForm.qty || !stockInForm.costPrice) {
      showError("Please fill out all required fields for Stock In.");
      return;
    }
    try {
      setLoading(true);
      await dbStockIn(stockInForm);
      showSuccess(`Successfully processed Stock In of ${stockInForm.qty} units.`);
      setStockInForm({
        productId: "",
        warehouseId: "",
        qty: 10,
        costPrice: 20000,
        batchNo: "",
        serialNo: "",
        expiryDate: "",
        rack: "Rack-01",
        shelf: "Shelf-A",
        bin: "Bin-01",
        referenceNo: "",
        barcode: "",
        qrCode: ""
      });
      setStockInModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to process stock-in transaction.");
    } finally {
      setLoading(false);
    }
  };

  const handleStockOutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockOutForm.productId || !stockOutForm.warehouseId || !stockOutForm.qty) {
      showError("Please fill out all required fields for Stock Out.");
      return;
    }
    try {
      setLoading(true);
      await dbStockOut(stockOutForm);
      showSuccess(`Successfully processed Stock Out of ${stockOutForm.qty} units.`);
      setStockOutForm({
        productId: "",
        warehouseId: "",
        qty: 5,
        batchNo: "",
        serialNo: "",
        valuationMethod: "FIFO",
        referenceNo: "",
        notes: ""
      });
      setStockOutModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to process stock-out transaction.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReservationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reservationForm.productId || !reservationForm.warehouseId || !reservationForm.qty || !reservationForm.reservedFor) {
      showError("Please fill out all required fields for Reservation.");
      return;
    }
    try {
      setLoading(true);
      await dbCreateReservation(reservationForm);
      showSuccess(`Successfully reserved ${reservationForm.qty} units for ${reservationForm.reservedFor}.`);
      setReservationForm({
        productId: "",
        warehouseId: "",
        qty: 5,
        reservedFor: "",
        notes: ""
      });
      setReservationModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to create inventory reservation.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelReservationClick = async (id: string) => {
    try {
      setLoading(true);
      await dbCancelReservation(id);
      showSuccess("Reservation cancelled successfully.");
      await loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to cancel reservation.");
    } finally {
      setLoading(false);
    }
  };

  const handleFulfillReservationClick = async (id: string) => {
    try {
      setLoading(true);
      await dbFulfillReservation(id);
      showSuccess("Reservation fulfilled and stock dispatched successfully.");
      await loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to fulfill reservation.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReorderRuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reorderForm.productId || !reorderForm.warehouseId || reorderForm.minStock === undefined || reorderForm.reorderLevel === undefined) {
      showError("Please fill out all required fields for Reorder Rule.");
      return;
    }
    try {
      setLoading(true);
      await dbSaveReorderRule(reorderForm);
      showSuccess("Reorder rule configured successfully.");
      setReorderForm({
        productId: "",
        warehouseId: "",
        minStock: 10,
        reorderLevel: 25,
        maxStock: 200,
        isActive: true
      });
      setReorderModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to configure reorder rule.");
    } finally {
      setLoading(false);
    }
  };

  // --- WAREHOUSE CRUD ---
  const handleOpenWhModal = (wh?: Warehouse) => {
    if (wh) {
      setEditingWh(wh);
      setWhForm({
        name: wh.name,
        code: wh.code,
        location: wh.location,
        manager: wh.manager,
        capacity: wh.capacity,
        status: wh.status
      });
    } else {
      setEditingWh(null);
      setWhForm({
        name: "",
        code: "",
        location: "",
        manager: "",
        capacity: 1000,
        status: "Active"
      });
    }
    setWhModalOpen(true);
  };

  const handleSaveWh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whForm.name || !whForm.code || !whForm.location) {
      showError("All primary fields are required.");
      return;
    }

    try {
      const payload: Warehouse = {
        id: editingWh?.id || "",
        name: whForm.name,
        code: whForm.code,
        location: whForm.location,
        manager: whForm.manager,
        capacity: Number(whForm.capacity),
        currentCapacity: editingWh?.currentCapacity || 0,
        status: whForm.status,
        created_at: editingWh?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      await dbSaveWarehouse(payload);
      showSuccess(`Warehouse ${editingWh ? "updated" : "registered"} successfully.`);
      setWhModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to save warehouse.");
    }
  };

  const handleDeleteWh = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this warehouse registry?")) return;
    try {
      await dbDeleteWarehouse(id);
      showSuccess("Warehouse removed safely.");
      loadAllData();
    } catch (err: any) {
      showError(err.message || "Cannot delete warehouse.");
    }
  };

  // --- LOCATION MAPPING CRUD ---
  const handleOpenLocModal = (loc?: WarehouseLocation) => {
    if (loc) {
      setEditingLoc(loc);
      setLocForm({
        warehouseId: loc.warehouseId,
        rack: loc.rack,
        shelf: loc.shelf,
        bin: loc.bin,
        productId: loc.productId || "",
        qty: loc.qty || 0
      });
    } else {
      setEditingLoc(null);
      setLocForm({
        warehouseId: warehouses[0]?.id || "",
        rack: "Rack-01",
        shelf: "Shelf-A",
        bin: "Bin-01",
        productId: products[0]?.id || "",
        qty: 10
      });
    }
    setLocModalOpen(true);
  };

  const handleSaveLoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locForm.warehouseId || !locForm.rack || !locForm.shelf || !locForm.bin) {
      showError("Location coordinates are required.");
      return;
    }

    try {
      const payload: WarehouseLocation = {
        id: editingLoc?.id || "",
        warehouseId: locForm.warehouseId,
        rack: locForm.rack,
        shelf: locForm.shelf,
        bin: locForm.bin,
        productId: locForm.productId || undefined,
        qty: Number(locForm.qty)
      };

      await dbSaveWarehouseLocation(payload);
      showSuccess("Location mapping saved successfully.");
      setLocModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to map coordinates.");
    }
  };

  const handleDeleteLoc = async (id: string) => {
    if (!window.confirm("Delete this location coordinate mapping?")) return;
    try {
      const ok = await dbDeleteWarehouseLocation(id);
      if (ok) {
        showSuccess("Location mapping unlinked.");
        loadAllData();
      } else {
        showError("Failed to unlink location.");
      }
    } catch (err: any) {
      showError(err.message || "Error unlinking coordinate.");
    }
  };

  // --- STOCK TRANSFERS ---
  const handleOpenTransferModal = () => {
    setTransferForm({
      productId: products[0]?.id || "",
      qty: 1,
      sourceWarehouseId: warehouses[0]?.id || "",
      targetWarehouseId: warehouses[1]?.id || "",
      remarks: ""
    });
    setTransferModalOpen(true);
  };

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const { productId, qty, sourceWarehouseId, targetWarehouseId, remarks } = transferForm;
    if (!productId || qty <= 0 || !sourceWarehouseId || !targetWarehouseId) {
      showError("Please fill out transfer parameters accurately.");
      return;
    }
    if (sourceWarehouseId === targetWarehouseId) {
      showError("Source and target warehouses must differ.");
      return;
    }

    // Verify source warehouse has enough allocated stock
    const sourceAlloc = locations.find(l => l.warehouseId === sourceWarehouseId && l.productId === productId);
    if (!sourceAlloc || (sourceAlloc.qty || 0) < qty) {
      showError(`Insufficient stock in source warehouse allocation. Available: ${sourceAlloc?.qty || 0}`);
      return;
    }

    try {
      await dbCreateStockTransfer({
        productId,
        qty: Number(qty),
        sourceWarehouseId,
        targetWarehouseId,
        remarks
      });
      showSuccess("Stock transfer request created and queued for approval.");
      setTransferModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to schedule transfer request.");
    }
  };

  const handleProcessTransferAction = async (id: string, action: "Approve" | "Reject" | "Complete", comment?: string) => {
    try {
      await dbProcessStockTransferAction(id, action, comment);
      showSuccess(`Stock transfer successfully marked as ${action === "Approve" ? "Approved" : (action === "Reject" ? "Rejected" : "Completed")}.`);
      setRejectionModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showError(err.message || "Action failed.");
    }
  };

  const handleOpenRejectionModal = (id: string) => {
    setRejectingTransferId(id);
    setRejectionReason("");
    setRejectionModalOpen(true);
  };

  // --- STOCK ADJUSTMENT ---
  const handleOpenAdjustmentModal = () => {
    setAdjustmentForm({
      productId: products[0]?.id || "",
      warehouseId: warehouses[0]?.id || "",
      qtyChange: 0,
      reason: "Audit Variance",
      notes: ""
    });
    setAdjustmentModalOpen(true);
  };

  const handleCreateAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    const { productId, warehouseId, qtyChange, reason, notes } = adjustmentForm;
    if (!productId || !warehouseId || qtyChange === 0 || !reason) {
      showError("Please enter valid adjustment parameters.");
      return;
    }

    try {
      await dbCreateStockAdjustment({
        productId,
        warehouseId,
        qtyChange: Number(qtyChange),
        reason,
        notes
      });
      showSuccess("Product stock adjusted and logged successfully.");
      setAdjustmentModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showError(err.message || "Failed to register stock adjustment.");
    }
  };

  // --- CALCULATE ANALYTICS & KPIS ---
  const totalWarehouses = warehouses.length;
  const totalMappedStock = locations.reduce((acc, curr) => acc + (curr.qty || 0), 0);
  const pendingTransfers = transfers.filter(t => t.status === "Pending Approval").length;
  const totalCapacitySum = warehouses.reduce((acc, curr) => acc + (curr.capacity || 0), 0);
  const totalUtilizationRate = totalCapacitySum > 0 ? Math.round((totalMappedStock / totalCapacitySum) * 100) : 0;

  // Chart data: stock quantity per warehouse
  const whStockChartData = warehouses.map(w => {
    const stockInWh = locations
      .filter(l => l.warehouseId === w.id)
      .reduce((sum, curr) => sum + (curr.qty || 0), 0);
    return {
      name: w.code,
      fullName: w.name,
      allocated: stockInWh,
      capacity: w.capacity
    };
  });

  // Chart data: inventory split by categories
  const categorySplitDataMap: Record<string, number> = {};
  locations.forEach(loc => {
    const prod = products.find(p => p.id === loc.productId);
    const cat = prod?.category || "Other";
    categorySplitDataMap[cat] = (categorySplitDataMap[cat] || 0) + (loc.qty || 0);
  });
  const categoryChartData = Object.keys(categorySplitDataMap).map(key => ({
    name: key,
    value: categorySplitDataMap[key]
  }));

  // Role permissions gate
  const userRole = currentUser?.role || "Warehouse";
  const isAuthorizedManager = ["Owner", "Administrator", "Manager"].includes(userRole);
  const canModifyWarehouse = ["Owner", "Administrator", "Manager", "Warehouse"].includes(userRole);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      
      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-gray-200 pb-5 gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-brand-navy text-white rounded-lg shadow-sm">
              <WhIcon className="h-6 w-6" id="wh-icon-main" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight" id="warehouse-header-title">Enterprise Warehouse ERP</h1>
              <p className="text-sm text-gray-500">Warehouse hubs, mapped shelf coordinates, approval ledgers, and secure stock audits.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-navy/10 text-brand-navy border border-brand-navy/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            Terminal Role: {userRole}
          </span>
          <button 
            onClick={loadAllData}
            className="p-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-all flex items-center gap-1.5 shadow-sm text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Sync
          </button>
        </div>
      </div>

      {/* ERROR & SUCCESS TOASTS */}
      <AnimatePresence>
        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg text-red-800 text-sm flex items-center gap-2"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <p className="font-medium">{errorMessage}</p>
          </motion.div>
        )}
        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-emerald-50 border-l-4 border-emerald-500 rounded-r-lg text-emerald-800 text-sm flex items-center gap-2"
          >
            <CheckCircle className="h-4 w-4 shrink-0" />
            <p className="font-medium">{successMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUB TAB NAVIGATION */}
      <div className="flex border-b border-gray-200 overflow-x-auto gap-1">
        <button
          onClick={() => setActiveSubTab("dashboard")}
          className={`px-5 py-3 font-semibold text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${activeSubTab === "dashboard" ? "border-brand-navy text-brand-navy bg-brand-navy/5" : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"}`}
        >
          <BarChart3 className="h-4 w-4" />
          Dashboard & Reports
        </button>
        <button
          onClick={() => setActiveSubTab("warehouses")}
          className={`px-5 py-3 font-semibold text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${activeSubTab === "warehouses" ? "border-brand-navy text-brand-navy bg-brand-navy/5" : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"}`}
        >
          <WhIcon className="h-4 w-4" />
          Warehouses
        </button>
        <button
          onClick={() => setActiveSubTab("locations")}
          className={`px-5 py-3 font-semibold text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${activeSubTab === "locations" ? "border-brand-navy text-brand-navy bg-brand-navy/5" : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"}`}
        >
          <MapPin className="h-4 w-4" />
          Stock Locations Map
        </button>
        <button
          onClick={() => setActiveSubTab("transfers")}
          className={`px-5 py-3 font-semibold text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${activeSubTab === "transfers" ? "border-brand-navy text-brand-navy bg-brand-navy/5" : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"}`}
        >
          <ArrowLeftRight className="h-4 w-4" />
          Transfers Ledger
          {pendingTransfers > 0 && (
            <span className="ml-1.5 px-2 py-0.5 rounded-full text-xs bg-orange-500 text-white font-bold">{pendingTransfers}</span>
          )}
        </button>
        <button
          onClick={() => setActiveSubTab("adjustments")}
          className={`px-5 py-3 font-semibold text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${activeSubTab === "adjustments" ? "border-brand-navy text-brand-navy bg-brand-navy/5" : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"}`}
        >
          <Settings className="h-4 w-4" />
          Audits & Adjustments
        </button>
        <button
          onClick={() => setActiveSubTab("operations")}
          className={`px-5 py-3 font-semibold text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${activeSubTab === "operations" ? "border-brand-navy text-brand-navy bg-brand-navy/5" : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"}`}
        >
          <Box className="h-4 w-4" />
          Stock In/Out & Allocations
        </button>
        <button
          onClick={() => setActiveSubTab("ledger")}
          className={`px-5 py-3 font-semibold text-sm border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${activeSubTab === "ledger" ? "border-brand-navy text-brand-navy bg-brand-navy/5" : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"}`}
        >
          <History className="h-4 w-4" />
          Ledger & Valuations
          {(lowStockAlerts.length > 0 || expiringAlerts.length > 0) && (
            <span className="ml-1.5 px-2 py-0.5 rounded-full text-xs bg-red-600 text-white font-bold shrink-0">
              {lowStockAlerts.length + expiringAlerts.length}
            </span>
          )}
        </button>
      </div>

      {/* CORE VIEWPORT CARDS */}
      <div className="min-h-[500px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <RefreshCw className="h-10 w-10 text-brand-navy animate-spin" />
            <p className="text-gray-500 font-medium">Reconciling ledger accounts and inventories...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeSubTab === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* METRICS STATS BLOCKS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Storage Hubs</p>
                      <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalWarehouses}</h3>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-100 text-slate-700">
                      <WhIcon className="h-6 w-6" />
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Allocated Units</p>
                      <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalMappedStock.toLocaleString()}</h3>
                    </div>
                    <div className="p-3 rounded-lg bg-orange-50 text-orange-600">
                      <Box className="h-6 w-6" />
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Global Capacity Utilization</p>
                      <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalUtilizationRate}%</h3>
                    </div>
                    <div className="p-3 rounded-lg bg-cyan-50 text-cyan-600">
                      <Settings className="h-6 w-6" />
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pending Transfers</p>
                      <h3 className="text-2xl font-bold text-gray-900 mt-1">{pendingTransfers}</h3>
                    </div>
                    <div className="p-3 rounded-lg bg-rose-50 text-rose-600">
                      <ArrowLeftRight className="h-6 w-6" />
                    </div>
                  </div>
                </div>

                {/* CHARTS CONTAINER */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Stock Levels by Warehouse */}
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm lg:col-span-2">
                    <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-1.5">
                      <BarChart3 className="h-5 w-5 text-gray-500" />
                      Warehouse Capacity vs Stock Allocation
                    </h3>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={whStockChartData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                          <YAxis stroke="#94a3b8" fontSize={11} />
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 12 }} />
                          <Bar name="Allocated Stock Qty" dataKey="allocated" fill="#0f172a" radius={[4, 4, 0, 0]} />
                          <Bar name="Max Target Capacity" dataKey="capacity" fill="#f97316" radius={[4, 4, 0, 0]} opacity={0.8} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Stock Category distribution */}
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-1.5">
                      <Box className="h-5 w-5 text-gray-500" />
                      Category Distribution (by Stock Units)
                    </h3>
                    <div className="h-72 flex flex-col justify-between">
                      {categoryChartData.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-gray-400 text-sm">
                          <Info className="h-8 w-8 mb-2" />
                          No stock allocated to render chart.
                        </div>
                      ) : (
                        <>
                          <div className="flex-1">
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={categoryChartData}
                                  innerRadius={55}
                                  outerRadius={75}
                                  paddingAngle={4}
                                  dataKey="value"
                                >
                                  {categoryChartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                  ))}
                                </Pie>
                                <Tooltip formatter={(value) => `${value} units`} />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          {/* Legend list */}
                          <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-100 max-h-24 overflow-y-auto">
                            {categoryChartData.map((item, idx) => (
                              <div key={item.name} className="flex items-center gap-1.5 text-xs text-gray-600">
                                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                                <span className="truncate" title={item.name}>{item.name}: <b>{item.value}</b></span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* HISTORIC ACTIVITY LOGS / AUDIT RAIL */}
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
                      <History className="h-5 w-5 text-gray-500" />
                      Warehouse Activity Audit Trail
                    </h3>
                    <button 
                      onClick={() => {
                        setActiveSubTab("locations");
                        showSuccess("Navigated to Map view.");
                      }}
                      className="text-xs text-brand-navy font-bold hover:underline"
                    >
                      View Map &rarr;
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    {warehouseLogs.length === 0 ? (
                      <p className="text-gray-500 text-sm py-4 text-center">No warehouse activities logged in audit trails.</p>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-gray-200 text-xs text-gray-400 font-semibold uppercase">
                            <th className="pb-2">Warehouse</th>
                            <th className="pb-2">Operation Type</th>
                            <th className="pb-2">Details</th>
                            <th className="pb-2">Operator</th>
                            <th className="pb-2 text-right">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                          {warehouseLogs.slice(0, 10).map((log) => (
                            <tr key={log.id} className="hover:bg-slate-50">
                              <td className="py-2.5 font-medium text-gray-900">{log.warehouseName}</td>
                              <td className="py-2.5">
                                <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                                  log.action === "Stock Transfer" ? "bg-cyan-50 text-cyan-700" :
                                  log.action === "Stock Adjustment" ? "bg-amber-50 text-amber-700" :
                                  log.action === "Stock Allocation" ? "bg-purple-50 text-purple-700" :
                                  "bg-slate-100 text-slate-700"
                                }`}>
                                  {log.action}
                                </span>
                              </td>
                              <td className="py-2.5 max-w-sm truncate" title={log.details}>{log.details}</td>
                              <td className="py-2.5 text-gray-500">{log.user}</td>
                              <td className="py-2.5 text-right text-xs text-gray-400">
                                {new Date(log.timestamp).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeSubTab === "warehouses" && (
              <motion.div
                key="warehouses"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* WAREHOUSES CONTROLS */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="Search warehouses by name or code..."
                      value={whFilter}
                      onChange={(e) => setWhFilter(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                    />
                  </div>
                  {canModifyWarehouse && (
                    <button
                      onClick={() => handleOpenWhModal()}
                      className="px-4 py-2 bg-brand-navy text-white font-semibold rounded-lg hover:bg-brand-navy/90 shadow transition-all flex items-center gap-1.5 text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      Add Warehouse
                    </button>
                  )}
                </div>

                {/* GRID LIST */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {warehouses
                    .filter(w => w.name.toLowerCase().includes(whFilter.toLowerCase()) || w.code.toLowerCase().includes(whFilter.toLowerCase()))
                    .map((wh) => {
                      const utilRate = wh.capacity > 0 ? Math.round((wh.currentCapacity / wh.capacity) * 100) : 0;
                      return (
                        <div key={wh.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-all">
                          <div className="p-5 space-y-4">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="text-lg font-bold text-gray-900 tracking-tight">{wh.name}</h3>
                                <p className="text-xs font-mono text-gray-400 mt-0.5">{wh.code}</p>
                              </div>
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                wh.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                                wh.status === "Full" ? "bg-red-50 text-red-700 border border-red-100" :
                                "bg-slate-50 text-slate-600 border border-slate-100"
                              }`}>
                                {wh.status}
                              </span>
                            </div>

                            <div className="space-y-2 text-sm text-gray-600">
                              <div className="flex items-start gap-2">
                                <MapPin className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
                                <span className="line-clamp-2 text-xs">{wh.location}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-gray-400 shrink-0" />
                                <span className="text-xs">Manager: <b className="text-gray-900">{wh.manager || "Unassigned"}</b></span>
                              </div>
                            </div>

                            {/* CAPACITY GAUGES */}
                            <div className="space-y-1.5 pt-2 border-t border-gray-50">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-gray-500 font-semibold">Allocation Capacity</span>
                                <span className="font-mono text-gray-900">{wh.currentCapacity} / {wh.capacity} Units</span>
                              </div>
                              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    utilRate > 90 ? "bg-red-500" : (utilRate > 70 ? "bg-amber-500" : "bg-brand-navy")
                                  }`}
                                  style={{ width: `${Math.min(utilRate, 100)}%` }}
                                ></div>
                              </div>
                              <p className="text-right text-[10px] text-gray-400 font-medium">Utilization: {utilRate}%</p>
                            </div>
                          </div>

                          {/* CARD FOOTER ACTIONS */}
                          <div className="bg-slate-50 px-5 py-3 border-t border-gray-100 flex items-center justify-between text-xs">
                            <span className="text-gray-400">Created: {new Date(wh.created_at).toLocaleDateString()}</span>
                            {canModifyWarehouse && (
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={() => handleOpenWhModal(wh)}
                                  className="p-1.5 text-slate-500 hover:text-brand-navy rounded hover:bg-slate-200 transition-all"
                                  title="Edit particulars"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                {isAuthorizedManager && (
                                  <button 
                                    onClick={() => handleDeleteWh(wh.id)}
                                    className="p-1.5 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 transition-all"
                                    title="Deregister Warehouse"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </motion.div>
            )}

            {activeSubTab === "locations" && (
              <motion.div
                key="locations"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* FILTER CONTROLS */}
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="flex items-center gap-2">
                    <ListFilter className="h-4 w-4 text-gray-400" />
                    <select
                      value={locWhFilter}
                      onChange={(e) => setLocWhFilter(e.target.value)}
                      className="w-full py-1.5 px-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                    >
                      <option value="">All Warehouses</option>
                      {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>

                  <div>
                    <select
                      value={locProductFilter}
                      onChange={(e) => setLocProductFilter(e.target.value)}
                      className="w-full py-1.5 px-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                    >
                      <option value="">All Products</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>

                  {canModifyWarehouse && (
                    <div className="text-right">
                      <button
                        onClick={() => handleOpenLocModal()}
                        className="w-full md:w-auto ml-auto px-4 py-2 bg-brand-navy text-white font-semibold rounded-lg hover:bg-brand-navy/90 shadow transition-all flex items-center justify-center gap-1.5 text-sm"
                      >
                        <Plus className="h-4 w-4" />
                        Map Shelf Allocation
                      </button>
                    </div>
                  )}
                </div>

                {/* LOCATIONS LIST TABLE */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <Clipboard className="h-5 w-5 text-gray-500" />
                      Mapped Rack, Shelf, Bin Stock Allocations
                    </h3>
                    <span className="text-xs text-gray-500 font-mono">Total Positions: {locations.length}</span>
                  </div>

                  <div className="overflow-x-auto">
                    {locations.length === 0 ? (
                      <div className="p-10 text-center text-gray-500 text-sm">
                        No product allocations mapped. Use "Map Shelf Allocation" to design stock positions.
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-gray-200 text-xs text-gray-400 font-semibold uppercase">
                            <th className="p-4">Warehouse</th>
                            <th className="p-4">Rack & Shelf coordinates</th>
                            <th className="p-4">Bin</th>
                            <th className="p-4">Allocated Product</th>
                            <th className="p-4">SKU / Code</th>
                            <th className="p-4 text-center">Allocated Qty</th>
                            {canModifyWarehouse && <th className="p-4 text-right">Actions</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                          {locations
                            .filter(loc => !locWhFilter || loc.warehouseId === locWhFilter)
                            .filter(loc => !locProductFilter || loc.productId === locProductFilter)
                            .map((loc) => {
                              const wh = warehouses.find(w => w.id === loc.warehouseId);
                              const prod = products.find(p => p.id === loc.productId);
                              return (
                                <tr key={loc.id} className="hover:bg-slate-50">
                                  <td className="p-4 font-semibold text-gray-900">{wh?.name || "Unlinked Wh"}</td>
                                  <td className="p-4">
                                    <div className="flex items-center gap-1.5 font-mono text-xs">
                                      <span className="px-2 py-0.5 rounded bg-brand-navy text-white">{loc.rack}</span>
                                      <span className="text-gray-400">&rarr;</span>
                                      <span className="px-2 py-0.5 rounded bg-slate-100 text-gray-800 border border-gray-200">{loc.shelf}</span>
                                    </div>
                                  </td>
                                  <td className="p-4 font-mono text-xs text-gray-600">{loc.bin}</td>
                                  <td className="p-4 font-medium text-gray-900">{prod?.name || <span className="text-gray-400 italic">Unallocated Space</span>}</td>
                                  <td className="p-4 text-xs font-mono text-gray-400">{prod?.sku || "-"}</td>
                                  <td className="p-4 text-center font-bold text-gray-900">{loc.qty?.toLocaleString() || 0}</td>
                                  {canModifyWarehouse && (
                                    <td className="p-4 text-right">
                                      <div className="flex items-center justify-end gap-1">
                                        <button 
                                          onClick={() => handleOpenLocModal(loc)}
                                          className="p-1.5 text-slate-400 hover:text-brand-navy rounded hover:bg-slate-100"
                                          title="Update quantity / coords"
                                        >
                                          <Edit className="h-4 w-4" />
                                        </button>
                                        <button 
                                          onClick={() => handleDeleteLoc(loc.id)}
                                          className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50"
                                          title="Remove mapping"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </button>
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeSubTab === "transfers" && (
              <motion.div
                key="transfers"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* TRANSFERS BAR */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="Search transfers by number or product name..."
                      value={transferSearch}
                      onChange={(e) => setTransferSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                    />
                  </div>
                  {canModifyWarehouse && (
                    <button
                      onClick={handleOpenTransferModal}
                      className="px-4 py-2 bg-brand-navy text-white font-semibold rounded-lg hover:bg-brand-navy/90 shadow transition-all flex items-center gap-1.5 text-sm"
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                      Initiate Inter-Warehouse Transfer
                    </button>
                  )}
                </div>

                {/* LEDGER LIST */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100">
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-gray-500" />
                      Transfer Ledgers & Status Queue
                    </h3>
                  </div>

                  <div className="overflow-x-auto">
                    {transfers.length === 0 ? (
                      <div className="p-10 text-center text-gray-500 text-sm">
                        No warehouse stock transfers initiated.
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-gray-200 text-xs text-gray-400 font-semibold uppercase">
                            <th className="p-4">Transfer No</th>
                            <th className="p-4">Product Details</th>
                            <th className="p-4">Route (Source &rarr; Target)</th>
                            <th className="p-4 text-center">Qty</th>
                            <th className="p-4">Requested By</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                          {transfers
                            .filter(t => t.transferNo.toLowerCase().includes(transferSearch.toLowerCase()) || t.productName.toLowerCase().includes(transferSearch.toLowerCase()))
                            .map((t) => (
                              <tr key={t.id} className="hover:bg-slate-50">
                                <td className="p-4 font-mono text-xs font-semibold text-gray-900">{t.transferNo}</td>
                                <td className="p-4 font-medium text-gray-900">{t.productName}</td>
                                <td className="p-4 text-xs">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-slate-800">{t.sourceWarehouseName}</span>
                                    <ArrowRight className="h-3 w-3 text-gray-400 shrink-0" />
                                    <span className="font-semibold text-slate-800">{t.targetWarehouseName}</span>
                                  </div>
                                  {t.remarks && <p className="text-[11px] text-gray-400 italic mt-0.5">Remarks: {t.remarks}</p>}
                                  {t.rejectionReason && <p className="text-[11px] text-red-500 font-semibold mt-0.5">Rejected: {t.rejectionReason}</p>}
                                </td>
                                <td className="p-4 text-center font-bold text-gray-900">{t.qty}</td>
                                <td className="p-4 text-gray-500">{t.requestedBy}</td>
                                <td className="p-4">
                                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold ${
                                    t.status === "Completed" ? "bg-emerald-50 text-emerald-700" :
                                    t.status === "Approved" ? "bg-sky-50 text-sky-700" :
                                    t.status === "Rejected" ? "bg-red-50 text-red-700" :
                                    "bg-orange-50 text-orange-700"
                                  }`}>
                                    {t.status}
                                  </span>
                                </td>
                                <td className="p-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {/* Approvals (Managers/Owner) */}
                                    {t.status === "Pending Approval" && isAuthorizedManager && (
                                      <>
                                        <button
                                          onClick={() => handleProcessTransferAction(t.id, "Approve")}
                                          className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded shadow-sm transition-all"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          onClick={() => handleOpenRejectionModal(t.id)}
                                          className="px-2.5 py-1 text-xs bg-red-600 hover:bg-red-700 text-white font-bold rounded shadow-sm transition-all"
                                        >
                                          Reject
                                        </button>
                                      </>
                                    )}

                                    {/* Complete (Warehouse staff once Approved) */}
                                    {(t.status === "Approved" || (t.status === "Pending Approval" && !isAuthorizedManager)) && (
                                      <button
                                        onClick={() => handleProcessTransferAction(t.id, "Complete")}
                                        className="px-2.5 py-1 text-xs bg-brand-navy hover:bg-brand-navy/90 text-white font-bold rounded shadow-sm transition-all flex items-center gap-1"
                                      >
                                        <CheckCircle className="h-3.5 w-3.5" />
                                        Complete Dispatch
                                      </button>
                                    )}

                                    {/* Audits info */}
                                    {t.status === "Completed" && (
                                      <span className="text-xs text-gray-400 font-mono italic">
                                        Approved: {t.approvedBy || "Admin"}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeSubTab === "adjustments" && (
              <motion.div
                key="adjustments"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* CONTROLS */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="Search write-offs or adjustments by product name..."
                      value={adjustmentSearch}
                      onChange={(e) => setAdjustmentSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                    />
                  </div>
                  {canModifyWarehouse && (
                    <button
                      onClick={handleOpenAdjustmentModal}
                      className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg shadow transition-all flex items-center gap-1.5 text-sm"
                    >
                      <AlertTriangle className="h-4 w-4" />
                      Execute Audit Adjustment / Write-Off
                    </button>
                  )}
                </div>

                {/* HISTORIC ADJUSTMENTS LIST */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100">
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <History className="h-5 w-5 text-gray-500" />
                      Historic Stock Adjustments & Writedown Logs
                    </h3>
                  </div>

                  <div className="overflow-x-auto">
                    {adjustments.length === 0 ? (
                      <div className="p-10 text-center text-gray-500 text-sm">
                        No inventory writedowns or adjustments recorded in this period.
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-gray-200 text-xs text-gray-400 font-semibold uppercase">
                            <th className="p-4">Product Details</th>
                            <th className="p-4">Warehouse</th>
                            <th className="p-4 text-center">Variance Qty</th>
                            <th className="p-4">Reason / Particulars</th>
                            <th className="p-4">Notes</th>
                            <th className="p-4">Operator</th>
                            <th className="p-4 text-right">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                          {adjustments
                            .filter(adj => adj.productName.toLowerCase().includes(adjustmentSearch.toLowerCase()) || adj.reason.toLowerCase().includes(adjustmentSearch.toLowerCase()))
                            .map((adj) => (
                              <tr key={adj.id} className="hover:bg-slate-50">
                                <td className="p-4 font-medium text-gray-900">{adj.productName}</td>
                                <td className="p-4">{adj.warehouseName}</td>
                                <td className="p-4 text-center">
                                  <span className={`font-mono font-bold ${adj.qtyChange > 0 ? "text-emerald-600" : "text-red-500"}`}>
                                    {adj.qtyChange > 0 ? "+" : ""}{adj.qtyChange}
                                  </span>
                                </td>
                                <td className="p-4">
                                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                                    adj.reason === "Damaged" ? "bg-red-50 text-red-700" :
                                    adj.reason === "Theft" ? "bg-slate-100 text-slate-800" :
                                    adj.reason === "Audit Variance" ? "bg-purple-50 text-purple-700" :
                                    "bg-amber-50 text-amber-700"
                                  }`}>
                                    {adj.reason}
                                  </span>
                                </td>
                                <td className="p-4 text-xs text-gray-500 max-w-xs truncate" title={adj.notes}>{adj.notes || "-"}</td>
                                <td className="p-4 text-gray-500 font-medium">{adj.operator}</td>
                                <td className="p-4 text-right text-xs text-gray-400">
                                  {new Date(adj.created_at).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeSubTab === "operations" && (
              <motion.div
                key="operations"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* ACTIONS ACTION BAR */}
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Advanced Inventory Operations</h3>
                    <p className="text-xs text-gray-500">Record inbound batches, deduct dispatches, or reserve stock pools for customers.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setStockInForm({
                          productId: products[0]?.id || "",
                          warehouseId: warehouses[0]?.id || "",
                          qty: 10,
                          costPrice: products[0]?.price ? Math.round(products[0].price * 0.7) : 15000,
                          batchNo: `BAT-${Math.floor(Math.random() * 10000)}`,
                          serialNo: "",
                          expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
                          rack: "Rack-01",
                          shelf: "Shelf-A",
                          bin: "Bin-01",
                          referenceNo: "",
                          barcode: "",
                          qrCode: ""
                        });
                        setStockInModalOpen(true);
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Inbound Stock In
                    </button>
                    <button
                      onClick={() => {
                        setStockOutForm({
                          productId: products[0]?.id || "",
                          warehouseId: warehouses[0]?.id || "",
                          qty: 5,
                          batchNo: "",
                          serialNo: "",
                          valuationMethod: "FIFO",
                          referenceNo: "",
                          notes: ""
                        });
                        setStockOutModalOpen(true);
                      }}
                      className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      Outbound Stock Out
                    </button>
                    <button
                      onClick={() => {
                        setReservationForm({
                          productId: products[0]?.id || "",
                          warehouseId: warehouses[0]?.id || "",
                          qty: 5,
                          reservedFor: "",
                          notes: ""
                        });
                        setReservationModalOpen(true);
                      }}
                      className="px-4 py-2 bg-brand-navy hover:bg-brand-navy/90 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Reserve Stock Pool
                    </button>
                    <button
                      onClick={() => {
                        setReorderForm({
                          productId: products[0]?.id || "",
                          warehouseId: warehouses[0]?.id || "",
                          minStock: 10,
                          reorderLevel: 25,
                          maxStock: 200,
                          isActive: true
                        });
                        setReorderModalOpen(true);
                      }}
                      className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Set Reorder Rule
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* RESERVATIONS PANEL */}
                  <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                    <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/70 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="h-5 w-5 text-brand-navy" />
                        <h3 className="font-bold text-gray-900 text-sm">Active Inventory Reservations</h3>
                      </div>
                      <span className="text-xs font-mono font-bold text-brand-navy bg-brand-navy/10 px-2 py-0.5 rounded">
                        {reservations.filter(r => r.status === "Active").length} Active
                      </span>
                    </div>

                    <div className="p-4 flex-1 overflow-x-auto">
                      {reservations.length === 0 ? (
                        <div className="text-center py-10">
                          <p className="text-sm text-gray-400">No active stock reservations registered.</p>
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-gray-100 text-gray-400 font-semibold uppercase tracking-wider text-[10px]">
                              <th className="pb-3">Ref ID</th>
                              <th className="pb-3">Product</th>
                              <th className="pb-3">Warehouse</th>
                              <th className="pb-3 text-center">Qty</th>
                              <th className="pb-3">Reserved For</th>
                              <th className="pb-3">Expiry</th>
                              <th className="pb-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {reservations.map(resv => (
                              <tr key={resv.id} className="hover:bg-slate-50/50">
                                <td className="py-3 font-mono font-bold text-brand-navy">{resv.id}</td>
                                <td className="py-3 font-semibold text-gray-900">{resv.productName}</td>
                                <td className="py-3 text-gray-500">{resv.warehouseName}</td>
                                <td className="py-3 text-center font-bold text-gray-900">{resv.qty}</td>
                                <td className="py-3 font-medium text-gray-600">{resv.reservedFor}</td>
                                <td className="py-3 font-mono text-gray-400 text-[11px]">
                                  {resv.expires_at.split("T")[0]}
                                </td>
                                <td className="py-3 text-right">
                                  {resv.status === "Active" ? (
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        onClick={() => handleFulfillReservationClick(resv.id)}
                                        title="Fulfill and Outbound Stock"
                                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold shadow-sm transition-all"
                                      >
                                        Fulfill
                                      </button>
                                      <button
                                        onClick={() => handleCancelReservationClick(resv.id)}
                                        title="Cancel Reservation"
                                        className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded text-[10px] font-bold shadow-sm transition-all"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                      resv.status === "Fulfilled" ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-500"
                                    }`}>
                                      {resv.status}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  {/* REORDER RULES PANEL */}
                  <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                    <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/70 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Settings className="h-5 w-5 text-gray-700" />
                        <h3 className="font-bold text-gray-900 text-sm">Automated Reorder Rules</h3>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {reorderRules.length} Configured
                      </span>
                    </div>

                    <div className="p-4 flex-1 overflow-x-auto">
                      {reorderRules.length === 0 ? (
                        <div className="text-center py-10">
                          <p className="text-sm text-gray-400">No automated reordering thresholds set.</p>
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-gray-100 text-gray-400 font-semibold uppercase tracking-wider text-[10px]">
                              <th className="pb-3">Product Name</th>
                              <th className="pb-3">Warehouse Hub</th>
                              <th className="pb-3 text-center">Min Stock</th>
                              <th className="pb-3 text-center">Trigger Point</th>
                              <th className="pb-3 text-center">Max Capacity</th>
                              <th className="pb-3 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {reorderRules.map(rule => (
                              <tr key={rule.id} className="hover:bg-slate-50/50">
                                <td className="py-3 font-semibold text-gray-900">{rule.productName}</td>
                                <td className="py-3 text-gray-500">{rule.warehouseName}</td>
                                <td className="py-3 text-center font-bold text-gray-600">{rule.minStock}</td>
                                <td className="py-3 text-center font-bold text-orange-600">{rule.reorderLevel}</td>
                                <td className="py-3 text-center font-medium text-gray-500">{rule.maxStock}</td>
                                <td className="py-3 text-right">
                                  <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    rule.isActive ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-400"
                                  }`}>
                                    {rule.isActive ? "Active" : "Inactive"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeSubTab === "ledger" && (
              <motion.div
                key="ledger"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* ALERTS DECK */}
                {(lowStockAlerts.length > 0 || expiringAlerts.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Low Stock alerts */}
                    {lowStockAlerts.length > 0 && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex gap-3 text-red-900 shadow-sm">
                        <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                        <div className="space-y-1 flex-1">
                          <h4 className="font-bold text-sm">Low Stock Reorder Triggers ({lowStockAlerts.length})</h4>
                          <ul className="text-xs space-y-1.5 max-h-32 overflow-y-auto">
                            {lowStockAlerts.map((al, idx) => (
                              <li key={idx} className="flex justify-between border-b border-red-100 pb-1 last:border-0 last:pb-0">
                                <span><strong>{al.productName}</strong> in {al.warehouseName}</span>
                                <span className="font-bold text-red-600 font-mono">
                                  Stock: {al.currentStock} / Reorder: {al.reorderLevel}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Expiring Lots alerts */}
                    {expiringAlerts.length > 0 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-amber-900 shadow-sm">
                        <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="space-y-1 flex-1">
                          <h4 className="font-bold text-sm">Lots Expiring Soon ({expiringAlerts.length})</h4>
                          <ul className="text-xs space-y-1.5 max-h-32 overflow-y-auto">
                            {expiringAlerts.map((al, idx) => (
                              <li key={idx} className="flex justify-between border-b border-amber-100 pb-1 last:border-0 last:pb-0">
                                <span>
                                  <strong>{al.productName}</strong> (Batch: {al.batchNo})
                                </span>
                                <span className="font-bold text-amber-700 font-mono">
                                  {al.daysLeft} days remaining ({al.expiryDate})
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* VALUATION ENGINE CONTAINER */}
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-4 gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Real-Time Inventory Valuation Engine</h3>
                      <p className="text-xs text-gray-500">Compare asset values under FIFO, LIFO, and Weighted Average models based on historical receipt costs.</p>
                    </div>
                    <span className="inline-flex px-2.5 py-1 text-xs font-bold text-emerald-800 bg-emerald-100 rounded">
                      Audited Unit Costs (PKR)
                    </span>
                  </div>

                  {/* Valuation metrics layout */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 space-y-1 relative overflow-hidden">
                      <div className="absolute right-3 top-3 p-1 bg-slate-200/50 rounded text-slate-600">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <p className="text-[10px] font-semibold text-gray-500 uppercase">FIFO (First-In, First-Out)</p>
                      <h4 className="text-2xl font-black text-gray-900 tracking-tight">
                        {valuation.reduce((acc, curr) => acc + (curr.fifoValue || 0), 0).toLocaleString()} PKR
                      </h4>
                      <p className="text-[11px] text-gray-400">Assumes oldest stock costs are consumed first.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 space-y-1 relative overflow-hidden">
                      <div className="absolute right-3 top-3 p-1 bg-slate-200/50 rounded text-slate-600">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <p className="text-[10px] font-semibold text-gray-500 uppercase">LIFO (Last-In, First-Out)</p>
                      <h4 className="text-2xl font-black text-gray-900 tracking-tight">
                        {valuation.reduce((acc, curr) => acc + (curr.lifoValue || 0), 0).toLocaleString()} PKR
                      </h4>
                      <p className="text-[11px] text-gray-400">Assumes newest stock costs are consumed first.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 space-y-1 relative overflow-hidden">
                      <div className="absolute right-3 top-3 p-1 bg-slate-200/50 rounded text-slate-600">
                        <DollarSign className="h-4 w-4" />
                      </div>
                      <p className="text-[10px] font-semibold text-gray-500 uppercase">Weighted Average Cost</p>
                      <h4 className="text-2xl font-black text-emerald-700 tracking-tight">
                        {valuation.reduce((acc, curr) => acc + (curr.avgValue || 0), 0).toLocaleString()} PKR
                      </h4>
                      <p className="text-[11px] text-emerald-600/70">Averages receipt cost across pools dynamically.</p>
                    </div>
                  </div>

                  {/* Valuation detailed table */}
                  <div className="overflow-x-auto pt-2">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-gray-100 text-gray-400 font-semibold uppercase tracking-wider text-[10px]">
                          <th className="pb-3">Product Name</th>
                          <th className="pb-3">SKU</th>
                          <th className="pb-3">Category</th>
                          <th className="pb-3 text-center">Available Stock</th>
                          <th className="pb-3 text-right">FIFO Valuation</th>
                          <th className="pb-3 text-right">LIFO Valuation</th>
                          <th className="pb-3 text-right text-emerald-800 font-bold">Avg Valuation</th>
                          <th className="pb-3 text-right font-semibold">Avg Unit Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {valuation.map((v, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-3 font-semibold text-gray-900">{v.productName}</td>
                            <td className="py-3 font-mono text-gray-500 font-bold">{v.sku}</td>
                            <td className="py-3 text-gray-600">{v.category}</td>
                            <td className="py-3 text-center font-bold text-gray-900">{v.currentStock}</td>
                            <td className="py-3 text-right font-medium text-gray-700">{v.fifoValue.toLocaleString()} PKR</td>
                            <td className="py-3 text-right font-medium text-gray-700">{v.lifoValue.toLocaleString()} PKR</td>
                            <td className="py-3 text-right font-bold text-emerald-700">{v.avgValue.toLocaleString()} PKR</td>
                            <td className="py-3 text-right font-mono text-gray-500 font-bold">{v.unitCostAvg.toLocaleString()} PKR</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* HISTORICAL TRANSACTION LEDGER */}
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-4 gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Unified Stock Ledger & Audit Timeline</h3>
                      <p className="text-xs text-gray-500">An immutable historical audit trail of all physical stock movements, receipt dates, and operators.</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    {stockLedger.length === 0 ? (
                      <div className="text-center py-10">
                        <p className="text-sm text-gray-400">No ledger transactions recorded.</p>
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-gray-100 text-gray-400 font-semibold uppercase tracking-wider text-[10px]">
                            <th className="pb-3">TX No</th>
                            <th className="pb-3">Product</th>
                            <th className="pb-3">Warehouse Hub</th>
                            <th className="pb-3 text-center">Type</th>
                            <th className="pb-3 text-center">Quantity Shift</th>
                            <th className="pb-3 text-right">Cost Price</th>
                            <th className="pb-3">Lot/Batch</th>
                            <th className="pb-3">Bar/QR Codes</th>
                            <th className="pb-3">Operator</th>
                            <th className="pb-3 text-right">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {stockLedger.slice().reverse().map((tx) => (
                            <tr key={tx.id} className="hover:bg-slate-50/50">
                              <td className="py-3 font-mono font-bold text-brand-navy">{tx.txNo}</td>
                              <td className="py-3 font-semibold text-gray-900">{tx.productName}</td>
                              <td className="py-3 text-gray-500">{tx.warehouseName}</td>
                              <td className="py-3 text-center">
                                <span className={`inline-flex px-2 py-0.5 rounded font-bold text-[10px] ${
                                  tx.type === "Stock In" ? "bg-emerald-50 text-emerald-700" :
                                  tx.type === "Fulfillment" ? "bg-purple-50 text-purple-700" :
                                  "bg-orange-50 text-orange-700"
                                }`}>
                                  {tx.type}
                                </span>
                              </td>
                              <td className="py-3 text-center font-bold">
                                <span className={tx.qty > 0 ? "text-emerald-600" : "text-red-500 font-bold"}>
                                  {tx.qty > 0 ? "+" : ""}{tx.qty}
                                </span>
                              </td>
                              <td className="py-3 text-right font-mono text-gray-600">
                                {tx.costPrice > 0 ? `${tx.costPrice.toLocaleString()} PKR` : "-"}
                              </td>
                              <td className="py-3">
                                <div className="space-y-0.5">
                                  <span className="text-[11px] font-semibold text-gray-700 block">Batch: {tx.batchNo || "GEN-POOL"}</span>
                                  {tx.serialNo && <span className="text-[9px] text-gray-400 block font-mono">S/N: {tx.serialNo}</span>}
                                  {tx.expiryDate && <span className="text-[9px] text-red-500 block font-semibold">Exp: {tx.expiryDate}</span>}
                                </div>
                              </td>
                              <td className="py-3">
                                <div className="flex flex-col gap-0.5">
                                  {tx.barcode && (
                                    <span className="text-[10px] font-mono text-gray-500 flex items-center gap-1">
                                      <Barcode className="h-3 w-3 text-gray-400 shrink-0" /> {tx.barcode}
                                    </span>
                                  )}
                                  {tx.qrCode && (
                                    <span className="text-[10px] font-mono text-gray-400 font-semibold block">
                                      QR: {tx.qrCode}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 text-gray-500 font-medium">{tx.operator}</td>
                              <td className="py-3 text-right font-mono text-gray-400 text-[10px]">
                                {new Date(tx.created_at).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* --- MODALS CONTROLLERS --- */}

      {/* 1. Warehouse add/edit modal */}
      {whModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">{editingWh ? "Edit Storage Warehouse" : "Register Storage Warehouse"}</h3>
              <button onClick={() => setWhModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleSaveWh} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Warehouse Name</label>
                  <input 
                    type="text" 
                    value={whForm.name}
                    onChange={(e) => setWhForm({...whForm, name: e.target.value})}
                    placeholder="Karachi Central Hub"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Unique Code</label>
                  <input 
                    type="text" 
                    value={whForm.code}
                    disabled={!!editingWh}
                    onChange={(e) => setWhForm({...whForm, code: e.target.value.toUpperCase()})}
                    placeholder="WH-KHI-MAIN"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Physical Location / Address</label>
                <textarea 
                  value={whForm.location}
                  onChange={(e) => setWhForm({...whForm, location: e.target.value})}
                  placeholder="Plot 24, Sector 15, Korangi Industrial Area, Karachi"
                  rows={2}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Warehouse Manager (Username)</label>
                  <input 
                    type="text" 
                    value={whForm.manager}
                    onChange={(e) => setWhForm({...whForm, manager: e.target.value.toLowerCase()})}
                    placeholder="farhan"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Capacity (Units)</label>
                  <input 
                    type="number" 
                    value={whForm.capacity}
                    onChange={(e) => setWhForm({...whForm, capacity: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Status</label>
                <select
                  value={whForm.status}
                  onChange={(e) => setWhForm({...whForm, status: e.target.value})}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Full">Full</option>
                </select>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setWhModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-brand-navy text-white rounded-lg text-sm font-semibold hover:bg-brand-navy/90"
                >
                  Save Warehouse
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 2. Stock location add/edit modal */}
      {locModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">{editingLoc ? "Update Shelf Allocation Mapping" : "Map Coordinated Shelf Space"}</h3>
              <button onClick={() => setLocModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleSaveLoc} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Target Warehouse</label>
                <select
                  value={locForm.warehouseId}
                  onChange={(e) => setLocForm({...locForm, warehouseId: e.target.value})}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                >
                  {warehouses.map(w => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Rack Code</label>
                  <input 
                    type="text" 
                    value={locForm.rack}
                    onChange={(e) => setLocForm({...locForm, rack: e.target.value})}
                    placeholder="Rack-01"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Shelf Code</label>
                  <input 
                    type="text" 
                    value={locForm.shelf}
                    onChange={(e) => setLocForm({...locForm, shelf: e.target.value})}
                    placeholder="Shelf-A"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Bin Code</label>
                  <input 
                    type="text" 
                    value={locForm.bin}
                    onChange={(e) => setLocForm({...locForm, bin: e.target.value})}
                    placeholder="Bin-10"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Allocated Product</label>
                  <select
                    value={locForm.productId}
                    onChange={(e) => setLocForm({...locForm, productId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    <option value="">-- Select Product --</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Qty Stored</label>
                  <input 
                    type="number" 
                    value={locForm.qty}
                    onChange={(e) => setLocForm({...locForm, qty: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setLocModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-brand-navy text-white rounded-lg text-sm font-semibold hover:bg-brand-navy/90"
                >
                  Map Location
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 3. Create Stock Transfer modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Initiate Inter-Warehouse Transfer</h3>
              <button onClick={() => setTransferModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleCreateTransfer} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Select Product to Transfer</label>
                <select
                  value={transferForm.productId}
                  onChange={(e) => setTransferForm({...transferForm, productId: e.target.value})}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                >
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Source Warehouse</label>
                  <select
                    value={transferForm.sourceWarehouseId}
                    onChange={(e) => setTransferForm({...transferForm, sourceWarehouseId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Target Warehouse</label>
                  <select
                    value={transferForm.targetWarehouseId}
                    onChange={(e) => setTransferForm({...transferForm, targetWarehouseId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Transfer Quantity</label>
                <input 
                  type="number" 
                  min={1}
                  value={transferForm.qty}
                  onChange={(e) => setTransferForm({...transferForm, qty: Number(e.target.value)})}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Transfer Reason / Remarks</label>
                <textarea 
                  value={transferForm.remarks}
                  onChange={(e) => setTransferForm({...transferForm, remarks: e.target.value})}
                  placeholder="Transferring panels to resolve DHA Lahore dispatch requirements."
                  rows={2}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setTransferModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-brand-navy text-white rounded-lg text-sm font-semibold hover:bg-brand-navy/90"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 4. Execute Audit Adjustment / Write-Off modal */}
      {adjustmentModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-orange-600 text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Write-Off & Audit Adjustment</h3>
              <button onClick={() => setAdjustmentModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleCreateAdjustment} className="p-6 space-y-4">
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>Warning: Direct audit adjustments instantly bypass normal order channels, updating product store totals. Use exclusively for write-offs, physical damage, theft, or synchronized ledger audits.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Product to Adjust</label>
                  <select
                    value={adjustmentForm.productId}
                    onChange={(e) => setAdjustmentForm({...adjustmentForm, productId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Target Warehouse</label>
                  <select
                    value={adjustmentForm.warehouseId}
                    onChange={(e) => setAdjustmentForm({...adjustmentForm, warehouseId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Quantity Change</label>
                  <input 
                    type="number" 
                    value={adjustmentForm.qtyChange}
                    placeholder="e.g. -2 or 5"
                    onChange={(e) => setAdjustmentForm({...adjustmentForm, qtyChange: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Use negative values to deduct (write-off) or positive to add.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Auditable Reason</label>
                  <select
                    value={adjustmentForm.reason}
                    onChange={(e) => setAdjustmentForm({...adjustmentForm, reason: e.target.value as any})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    <option value="Damaged">Damaged / Scrap</option>
                    <option value="Theft">Theft / Lost</option>
                    <option value="Audit Variance">Physical Audit Variance</option>
                    <option value="Promotional">Promotional Giveaway</option>
                    <option value="System Sync">System Ledger Sync</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Investigation Notes / Details</label>
                <textarea 
                  value={adjustmentForm.notes}
                  onChange={(e) => setAdjustmentForm({...adjustmentForm, notes: e.target.value})}
                  placeholder="Describe details for audit purposes..."
                  rows={2}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setAdjustmentModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-semibold hover:bg-orange-700"
                >
                  Adjust Stock Levels
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 5. Reject Transfer Modal */}
      {rejectionModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-md w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-red-600 text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Reject Stock Transfer Request</h3>
              <button onClick={() => setRejectionModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Rejection Reason</label>
                <textarea 
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter specific reason for rejecting this transfer..."
                  rows={3}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setRejectionModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  disabled={!rejectionReason.trim()}
                  onClick={() => handleProcessTransferAction(rejectingTransferId!, "Reject", rejectionReason)}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* 6. Inbound Stock In Modal */}
      {stockInModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-emerald-600 text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Inbound Stock Delivery Receipt</h3>
              <button onClick={() => setStockInModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleStockInSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Product</label>
                  <select
                    value={stockInForm.productId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      const selectedProd = products.find(p => p.id === pid);
                      setStockInForm({
                        ...stockInForm,
                        productId: pid,
                        costPrice: selectedProd?.price ? Math.round(selectedProd.price * 0.7) : 15000
                      });
                    }}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Warehouse Hub</label>
                  <select
                    value={stockInForm.warehouseId}
                    onChange={(e) => setStockInForm({...stockInForm, warehouseId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Quantity Inbound</label>
                  <input 
                    type="number" 
                    min={1}
                    value={stockInForm.qty}
                    onChange={(e) => setStockInForm({...stockInForm, qty: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Unit Cost (PKR)</label>
                  <input 
                    type="number" 
                    value={stockInForm.costPrice}
                    onChange={(e) => setStockInForm({...stockInForm, costPrice: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Batch / Lot Number</label>
                  <input 
                    type="text" 
                    value={stockInForm.batchNo}
                    onChange={(e) => setStockInForm({...stockInForm, batchNo: e.target.value})}
                    placeholder="e.g. BAT-2026A"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Expiry Date</label>
                  <input 
                    type="date" 
                    value={stockInForm.expiryDate}
                    onChange={(e) => setStockInForm({...stockInForm, expiryDate: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Rack</label>
                  <input 
                    type="text" 
                    value={stockInForm.rack}
                    onChange={(e) => setStockInForm({...stockInForm, rack: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Shelf</label>
                  <input 
                    type="text" 
                    value={stockInForm.shelf}
                    onChange={(e) => setStockInForm({...stockInForm, shelf: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Bin</label>
                  <input 
                    type="text" 
                    value={stockInForm.bin}
                    onChange={(e) => setStockInForm({...stockInForm, bin: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Barcode Value</label>
                  <input 
                    type="text" 
                    value={stockInForm.barcode}
                    onChange={(e) => setStockInForm({...stockInForm, barcode: e.target.value})}
                    placeholder="e.g. 5901234123457"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Reference / PO No.</label>
                  <input 
                    type="text" 
                    value={stockInForm.referenceNo}
                    onChange={(e) => setStockInForm({...stockInForm, referenceNo: e.target.value})}
                    placeholder="PO-99213"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Serial Number (Optional)</label>
                <input 
                  type="text" 
                  value={stockInForm.serialNo}
                  onChange={(e) => setStockInForm({...stockInForm, serialNo: e.target.value})}
                  placeholder="e.g. SN-KHI-3009"
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setStockInModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700"
                >
                  Register Stock In
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 7. Outbound Stock Out Modal */}
      {stockOutModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-orange-600 text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Outbound Stock Dispatch</h3>
              <button onClick={() => setStockOutModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleStockOutSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Product</label>
                  <select
                    value={stockOutForm.productId}
                    onChange={(e) => setStockOutForm({...stockOutForm, productId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Warehouse Hub</label>
                  <select
                    value={stockOutForm.warehouseId}
                    onChange={(e) => setStockOutForm({...stockOutForm, warehouseId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Quantity to Dispatch</label>
                  <input 
                    type="number" 
                    min={1}
                    value={stockOutForm.qty}
                    onChange={(e) => setStockOutForm({...stockOutForm, qty: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Valuation Model Mapping</label>
                  <select
                    value={stockOutForm.valuationMethod}
                    onChange={(e) => setStockOutForm({...stockOutForm, valuationMethod: e.target.value as any})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    <option value="FIFO">First-In First-Out (FIFO)</option>
                    <option value="LIFO">Last-In First-Out (LIFO)</option>
                    <option value="Weighted Average">Weighted Average Costing</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Specific Batch (Optional)</label>
                  <input 
                    type="text" 
                    value={stockOutForm.batchNo}
                    onChange={(e) => setStockOutForm({...stockOutForm, batchNo: e.target.value})}
                    placeholder="Overrides valuation queue"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Reference No / Invoice</label>
                  <input 
                    type="text" 
                    value={stockOutForm.referenceNo}
                    onChange={(e) => setStockOutForm({...stockOutForm, referenceNo: e.target.value})}
                    placeholder="INV-99221"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Serial Number (Optional)</label>
                <input 
                  type="text" 
                  value={stockOutForm.serialNo}
                  onChange={(e) => setStockOutForm({...stockOutForm, serialNo: e.target.value})}
                  placeholder="e.g. SN-KHI-3009"
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Audit Remarks / Notes</label>
                <textarea 
                  value={stockOutForm.notes}
                  onChange={(e) => setStockOutForm({...stockOutForm, notes: e.target.value})}
                  placeholder="Enter remarks explaining dispatch shipment..."
                  rows={2}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setStockOutModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-semibold hover:bg-orange-700"
                >
                  Confirm Dispatch Out
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 8. Reserve Stock Pool Modal */}
      {reservationModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Reserve Stock Allocation Pool</h3>
              <button onClick={() => setReservationModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleCreateReservationSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Product</label>
                  <select
                    value={reservationForm.productId}
                    onChange={(e) => setReservationForm({...reservationForm, productId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Warehouse Hub</label>
                  <select
                    value={reservationForm.warehouseId}
                    onChange={(e) => setReservationForm({...reservationForm, warehouseId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Reserve Quantity</label>
                  <input 
                    type="number" 
                    min={1}
                    value={reservationForm.qty}
                    onChange={(e) => setReservationForm({...reservationForm, qty: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Reserved For (Customer/Dept)</label>
                  <input 
                    type="text" 
                    required
                    value={reservationForm.reservedFor}
                    onChange={(e) => setReservationForm({...reservationForm, reservedFor: e.target.value})}
                    placeholder="e.g. Askari V Project"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Internal Notes / Allocation Purpose</label>
                <textarea 
                  value={reservationForm.notes}
                  onChange={(e) => setReservationForm({...reservationForm, notes: e.target.value})}
                  placeholder="Provide context on why this inventory is locked..."
                  rows={2}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setReservationModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-brand-navy text-white rounded-lg text-sm font-semibold hover:bg-brand-navy/95"
                >
                  Reserve Stock
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 9. Set Reorder Level Rules Modal */}
      {reorderModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl overflow-hidden text-left"
          >
            <div className="px-6 py-4 bg-slate-700 text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Configure Automated Reorder Threshold</h3>
              <button onClick={() => setReorderModalOpen(false)} className="text-white hover:text-gray-200 font-bold">&times;</button>
            </div>
            <form onSubmit={handleSaveReorderRuleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Product</label>
                  <select
                    value={reorderForm.productId}
                    onChange={(e) => setReorderForm({...reorderForm, productId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Warehouse Hub</label>
                  <select
                    value={reorderForm.warehouseId}
                    onChange={(e) => setReorderForm({...reorderForm, warehouseId: e.target.value})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  >
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Min Stock (Safety)</label>
                  <input 
                    type="number" 
                    value={reorderForm.minStock}
                    onChange={(e) => setReorderForm({...reorderForm, minStock: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Reorder Level</label>
                  <input 
                    type="number" 
                    value={reorderForm.reorderLevel}
                    onChange={(e) => setReorderForm({...reorderForm, reorderLevel: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase">Max Bin Capacity</label>
                  <input 
                    type="number" 
                    value={reorderForm.maxStock}
                    onChange={(e) => setReorderForm({...reorderForm, maxStock: Number(e.target.value)})}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <input 
                    type="checkbox" 
                    checked={reorderForm.isActive}
                    onChange={(e) => setReorderForm({...reorderForm, isActive: e.target.checked})}
                    className="h-4 w-4 rounded text-brand-navy focus:ring-brand-navy border-gray-300"
                  />
                  Activate Reorder Check trigger instantly
                </label>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setReorderModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm font-semibold hover:bg-slate-800"
                >
                  Apply Rule
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
