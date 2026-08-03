import React, { useState, useMemo } from "react";
import MediaPicker from "./MediaPicker";
import { 
  Plus, Trash, Edit, Save, Tag, ShieldCheck, AlertCircle, RefreshCw, Layers,
  Search, Filter, ArrowUpDown, Download, Upload, Trash2, Check, AlertTriangle, 
  HelpCircle, Sparkles, SlidersHorizontal, ChevronLeft, ChevronRight, CheckCircle2
} from "lucide-react";
import { Product } from "../../types";

interface AdminStoreProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onBulkDeleteProducts?: (ids: string[]) => Promise<boolean>;
  onBulkImportProducts?: (products: Partial<Product>[]) => Promise<{ success: boolean; importedCount: number; updatedCount: number }>;
}

export default function AdminStore({ 
  products = [], 
  onAddProduct, 
  onDeleteProduct,
  onBulkDeleteProducts,
  onBulkImportProducts
}: AdminStoreProps) {
  
  // 1. RBAC Identification from cache
  const currentUser = useMemo(() => {
    try {
      const cached = localStorage.getItem("bsec_current_user");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  }, []);
  const userRole = currentUser?.role || "Owner";

  // Determine field level permissions based on enterprise separation of duties (RBAC)
  const isWarehouseOnly = userRole === "Warehouse";
  const isAccountsOnly = userRole === "Accounts";
  const isReadonly = userRole === "Sales Executive" || userRole === "Support Staff";
  const hasFullWrite = userRole === "Owner" || userRole === "Administrator" || userRole === "Manager";

  // Navigation Panel Tab State
  const [activeSubTab, setActiveSubTab] = useState<"catalog" | "form" | "import">("catalog");

  // Catalog States
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All"); // All, In Stock, Low Stock, Out of Stock, Below Min, Above Max
  const [sortBy, setSortBy] = useState<"name" | "price" | "costPrice" | "stock" | "updated">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Selection state for Bulk Operations
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // CSV Import States
  const [csvRaw, setCsvRaw] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<{ success: boolean; importedCount: number; updatedCount: number; error?: string } | null>(null);

  // Form States
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  
  // Fields State
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Solar Panels");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [specs, setSpecs] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [brand, setBrand] = useState("");
  const [stock, setStock] = useState("");
  const [unit, setUnit] = useState("Pieces");
  const [sku, setSku] = useState("");
  const [productCode, setProductCode] = useState("");
  const [warranty, setWarranty] = useState("");
  const [vendor, setVendor] = useState("");
  const [tax, setTax] = useState("18"); // default GST
  const [minStock, setMinStock] = useState("10");
  const [maxStock, setMaxStock] = useState("200");
  const [reorderLevel, setReorderLevel] = useState("25");
  const [discount, setDiscount] = useState("");
  const [featured, setFeatured] = useState(false);

  // Notifications / feedback
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const categoriesList = [
    "Solar Panels",
    "Inverters",
    "Batteries",
    "Mounting Structures",
    "Electrical Accessories"
  ];

  const unitsList = [
    "Pieces",
    "Sets",
    "Meters",
    "Boxes",
    "Coils"
  ];

  // Trigger temporal banners
  const triggerSuccess = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(null), 5000);
  };
  const triggerError = (msg: string) => {
    setActionError(msg);
    setTimeout(() => setActionError(null), 5000);
  };

  // Reset form inputs
  const resetForm = () => {
    setEditingProd(null);
    setName("");
    setCategory("Solar Panels");
    setPrice("");
    setCostPrice("");
    setSpecs("");
    setDescription("");
    setImage("");
    setBrand("");
    setStock("");
    setUnit("Pieces");
    setSku("");
    setProductCode("");
    setWarranty("");
    setVendor("");
    setTax("18");
    setMinStock("10");
    setMaxStock("200");
    setReorderLevel("25");
    setDiscount("");
    setFeatured(false);
  };

  const handleEditClick = (prod: Product) => {
    setEditingProd(prod);
    setName(prod.name);
    setCategory(prod.category);
    setPrice(prod.price.toString());
    setCostPrice(prod.costPrice ? prod.costPrice.toString() : "");
    setSpecs(prod.specs);
    setDescription(prod.description || "");
    setImage(prod.image);
    setBrand(prod.brand || "");
    setStock(prod.stock ? prod.stock.toString() : "0");
    setUnit(prod.unit || "Pieces");
    setSku(prod.sku || "");
    setProductCode(prod.productCode || "");
    setWarranty(prod.warranty || "");
    setVendor(prod.vendor || "");
    setTax(prod.tax ? prod.tax.toString() : "18");
    setMinStock(prod.minStock ? prod.minStock.toString() : "10");
    setMaxStock(prod.maxStock ? prod.maxStock.toString() : "200");
    setReorderLevel(prod.reorderLevel ? prod.reorderLevel.toString() : "25");
    setDiscount(prod.discount ? prod.discount.toString() : "");
    setFeatured(!!prod.featured);
    
    setActiveSubTab("form");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price || !specs.trim()) {
      triggerError("Product Title, Selling Price, and Specifications are required.");
      return;
    }

    const priceNum = parseFloat(price);
    const costNum = costPrice ? parseFloat(costPrice) : 0;
    const stockNum = stock ? parseInt(stock) : 0;
    const discNum = discount ? parseFloat(discount) : 0;
    const taxNum = tax ? parseFloat(tax) : 18;
    const minStockNum = minStock ? parseInt(minStock) : 10;
    const maxStockNum = maxStock ? parseInt(maxStock) : 200;
    const reorderLevelNum = reorderLevel ? parseInt(reorderLevel) : 25;

    // Warning: Cost higher than Selling Price (structural financial checks)
    if (costNum > priceNum && !isWarehouseOnly) {
      if (!confirm(`Warning: The Cost Price (Rs. ${costNum.toLocaleString()}) is higher than the Selling Price (Rs. ${priceNum.toLocaleString()}). Proceed anyway?`)) {
        return;
      }
    }

    // Dynamic stock status determination
    let finalStatus: "In Stock" | "Low Stock" | "Out of Stock" = "In Stock";
    if (stockNum === 0) {
      finalStatus = "Out of Stock";
    } else if (stockNum <= reorderLevelNum) {
      finalStatus = "Low Stock";
    }

    const targetId = editingProd ? editingProd.id : "prod-" + Date.now();
    const finalImage = image || "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&auto=format&fit=crop&q=60";

    // Build saved item preserving fields that the user might not have permissions to edit
    const savedItem: Product = {
      ...editingProd, // preserve existing properties
      id: targetId,
      name,
      category,
      specs,
      image: finalImage,
      brand,
      unit,
      sku: sku || `BSEC-${category.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 8999 + 1000)}`,
      productCode: productCode || `PC-${Math.floor(Math.random() * 899 + 100)}`,
      warranty,
      vendor,
      description,
      featured,
      
      // Permission-based pricing/stock assignments
      price: isWarehouseOnly ? (editingProd?.price || priceNum) : priceNum,
      costPrice: isWarehouseOnly ? (editingProd?.costPrice || costNum) : costNum,
      tax: isWarehouseOnly ? (editingProd?.tax || taxNum) : taxNum,
      discount: isWarehouseOnly ? (editingProd?.discount || discNum) : discNum,
      
      stock: isAccountsOnly ? (editingProd?.stock || stockNum) : stockNum,
      minStock: isAccountsOnly ? (editingProd?.minStock || minStockNum) : minStockNum,
      maxStock: isAccountsOnly ? (editingProd?.maxStock || maxStockNum) : maxStockNum,
      reorderLevel: isAccountsOnly ? (editingProd?.reorderLevel || reorderLevelNum) : reorderLevelNum,
      status: isAccountsOnly ? (editingProd?.status || finalStatus) : finalStatus
    };

    onAddProduct(savedItem); // dbSaveProduct triggers state in App.tsx
    triggerSuccess(editingProd ? `Successfully updated product: ${name}` : `Successfully committed product to catalog: ${name}`);
    resetForm();
    setActiveSubTab("catalog");
  };

  // 2. Interactive Search & Filtering logic
  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      // Search matches
      const term = searchTerm.toLowerCase();
      const matchSearch = 
        prod.name.toLowerCase().includes(term) ||
        (prod.sku && prod.sku.toLowerCase().includes(term)) ||
        (prod.productCode && prod.productCode.toLowerCase().includes(term)) ||
        (prod.brand && prod.brand.toLowerCase().includes(term)) ||
        (prod.vendor && prod.vendor.toLowerCase().includes(term)) ||
        prod.specs.toLowerCase().includes(term);

      // Category filter
      const matchCat = categoryFilter === "All" || prod.category === categoryFilter;

      // Stock status filter
      const stockVal = prod.stock || 0;
      const reorderVal = prod.reorderLevel || 25;
      const minVal = prod.minStock || 10;
      const maxVal = prod.maxStock || 200;

      let matchStock = true;
      if (stockFilter === "In Stock") {
        matchStock = stockVal > reorderVal;
      } else if (stockFilter === "Low Stock") {
        matchStock = stockVal > 0 && stockVal <= reorderVal;
      } else if (stockFilter === "Out of Stock") {
        matchStock = stockVal === 0;
      } else if (stockFilter === "Below Min") {
        matchStock = stockVal < minVal;
      } else if (stockFilter === "Above Max") {
        matchStock = stockVal > maxVal;
      }

      return matchSearch && matchCat && matchStock;
    });
  }, [products, searchTerm, categoryFilter, stockFilter]);

  // 3. Sorting logic
  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    list.sort((a, b) => {
      let valA: any = a[sortBy] || "";
      let valB: any = b[sortBy] || "";

      // Handle specific numeric properties
      if (sortBy === "price") {
        valA = a.price;
        valB = b.price;
      } else if (sortBy === "costPrice") {
        valA = a.costPrice || 0;
        valB = b.costPrice || 0;
      } else if (sortBy === "stock") {
        valA = a.stock || 0;
        valB = b.stock || 0;
      }

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [filteredProducts, sortBy, sortOrder]);

  // 4. Pagination
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedProducts.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedProducts, currentPage]);

  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage) || 1;

  // Toggle sorting directions
  const requestSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  // Multi selection checkbox handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allIds = paginatedProducts.map(p => p.id);
      setSelectedIds(allIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectId = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(item => item !== id));
    }
  };

  // 5. Bulk Deletion
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you absolutely sure you want to purge ${selectedIds.length} items from the physical inventory ledger? This action cannot be undone.`)) {
      return;
    }

    if (onBulkDeleteProducts) {
      const ok = await onBulkDeleteProducts(selectedIds);
      if (ok) {
        triggerSuccess(`Purged ${selectedIds.length} records successfully.`);
        setSelectedIds([]);
      } else {
        triggerError("Failed to execute bulk delete operations on backend.");
      }
    } else {
      // Fallback: iterative deletion (never duplicate core delete but support as fallback)
      for (const id of selectedIds) {
        onDeleteProduct(id);
      }
      triggerSuccess(`Iteratively purged ${selectedIds.length} records.`);
      setSelectedIds([]);
    }
  };

  // 6. CSV Export Module
  const handleCSVExport = () => {
    const targetList = selectedIds.length > 0 
      ? products.filter(p => selectedIds.includes(p.id))
      : products;

    if (targetList.length === 0) {
      triggerError("No inventory items found to export.");
      return;
    }

    // CSV Headers
    const headers = ["SKU", "Product Code", "Name", "Category", "Brand", "Unit", "Selling Price (PKR)", "Cost Price (PKR)", "Stock", "Min Stock", "Max Stock", "Reorder Level", "Tax (%)", "Discount (%)", "Warranty", "Vendor", "Specs", "Created At"];
    
    // Rows
    const rows = targetList.map(p => [
      p.sku || "",
      p.productCode || "",
      `"${p.name.replace(/"/g, '""')}"`,
      p.category,
      p.brand || "Bsecure",
      p.unit || "Pieces",
      p.price,
      p.costPrice || 0,
      p.stock || 0,
      p.minStock || 10,
      p.maxStock || 200,
      p.reorderLevel || 25,
      p.tax || 18,
      p.discount || 0,
      `"${(p.warranty || "").replace(/"/g, '""')}"`,
      `"${(p.vendor || "").replace(/"/g, '""')}"`,
      `"${(p.specs || "").replace(/\n/g, " ").replace(/"/g, '""')}"`,
      p.created_at || ""
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Bsecure_Enterprise_Inventory_Ledger_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerSuccess(`Successfully exported CSV containing ${targetList.length} items.`);
  };

  // 7. CSV Import Execute
  const handleCSVImport = async () => {
    if (!csvRaw.trim()) {
      triggerError("CSV payload cannot be empty. Please paste your sheet data.");
      return;
    }

    setImportLoading(true);
    setImportResult(null);

    try {
      const lines = csvRaw.split("\n");
      if (lines.length < 2) {
        triggerError("Invalid CSV. Missing header row or records.");
        setImportLoading(false);
        return;
      }

      // Read header names (trim and clean)
      const headers = lines[0].split(",").map(h => h.trim().replace(/^["']|["']$/g, ""));
      const parsedProducts: Partial<Product>[] = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Custom split to preserve quoted commas
        const values: string[] = [];
        let currentVal = "";
        let inQuotes = false;
        for (let charIndex = 0; charIndex < line.length; charIndex++) {
          const char = line[charIndex];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            values.push(currentVal.trim().replace(/^["']|["']$/g, ""));
            currentVal = "";
          } else {
            currentVal += char;
          }
        }
        values.push(currentVal.trim().replace(/^["']|["']$/g, ""));

        if (values.length < 3) continue; // skip bad rows

        // Build product object from indices
        const obj: any = {};
        
        headers.forEach((header, index) => {
          const val = values[index];
          if (val === undefined) return;

          const key = header.toLowerCase().replace(/[\s\(\)%]/g, "");
          if (key === "sku") obj.sku = val;
          else if (key === "productcode" || key === "code") obj.productCode = val;
          else if (key === "name" || key === "title") obj.name = val;
          else if (key === "category") obj.category = val;
          else if (key === "brand" || key === "manufacturer") obj.brand = val;
          else if (key === "unit" || key === "units") obj.unit = val;
          else if (key === "sellingprice" || key === "price" || key === "sellsprice") obj.price = parseFloat(val) || 0;
          else if (key === "costprice" || key === "basecost") obj.costPrice = parseFloat(val) || 0;
          else if (key === "stock" || key === "qty") obj.stock = parseInt(val) || 0;
          else if (key === "minstock") obj.minStock = parseInt(val) || 10;
          else if (key === "maxstock") obj.maxStock = parseInt(val) || 200;
          else if (key === "reorderlevel") obj.reorderLevel = parseInt(val) || 25;
          else if (key === "tax") obj.tax = parseFloat(val) || 18;
          else if (key === "discount") obj.discount = parseFloat(val) || 0;
          else if (key === "warranty") obj.warranty = val;
          else if (key === "vendor" || key === "supplier") obj.vendor = val;
          else if (key === "specs" || key === "specifications" || key === "description") obj.specs = val;
        });

        if (obj.name && obj.price) {
          parsedProducts.push(obj);
        }
      }

      if (parsedProducts.length === 0) {
        triggerError("No valid product specifications could be parsed from the CSV input.");
        setImportLoading(false);
        return;
      }

      if (onBulkImportProducts) {
        const res = await onBulkImportProducts(parsedProducts);
        setImportResult(res);
        if (res.success) {
          triggerSuccess(`Successfully completed bulk sync! ${res.importedCount} new, ${res.updatedCount} updated.`);
          setCsvRaw("");
          setSelectedIds([]);
        } else {
          triggerError("Database rejection during sheet upload.");
        }
      } else {
        // Mock success fallback for offline operations
        triggerError("Enterprise bulk import server connection error. Reverting to sandbox iterative simulation.");
        setImportLoading(false);
      }
    } catch (err: any) {
      triggerError(`Parser breakdown: ${err.message || "Invalid CSV layout structure."}`);
    } finally {
      setImportLoading(false);
    }
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-6 text-left relative overflow-hidden">
      
      {/* Decorative top strip */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-brand-orange via-brand-navy to-slate-400" />

      {/* Role & Access Info Ribbon */}
      <div className="flex flex-wrap justify-between items-center gap-3 bg-slate-50 border-b border-slate-200 px-4 py-3 -mx-6 -mt-6">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-brand-orange shrink-0" />
          <div>
            <h2 className="text-sm font-black text-brand-navy uppercase tracking-tight">
              Enterprise Inventory Hub
            </h2>
            <p className="text-[10px] text-slate-500 font-mono">
              Fulfill physical allocations, control specifications, monitor warehouse levels.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-400 font-bold uppercase font-mono">RBAC Security Clearances:</span>
          <span className="px-2.5 py-1 bg-brand-navy text-white text-[9px] font-black font-mono rounded tracking-wider flex items-center gap-1.5 shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-orange" />
            {userRole.toUpperCase()} PRIVILEGE
          </span>
        </div>
      </div>

      {/* Status Action Banners */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border-l-4 border-emerald-500 text-emerald-800 text-xs font-bold rounded flex items-center gap-2 animate-fadeIn shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="p-3 bg-rose-50 border-l-4 border-rose-500 text-rose-800 text-xs font-bold rounded flex items-center gap-2 animate-fadeIn shadow-sm">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Mode Selectors */}
      <div className="flex border-b border-slate-200 gap-1">
        <button
          onClick={() => setActiveSubTab("catalog")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
            activeSubTab === "catalog"
              ? "border-brand-orange text-brand-orange font-black"
              : "border-transparent text-slate-500 hover:text-brand-navy hover:bg-slate-50"
          }`}
        >
          Inventory Catalog ({products.length})
        </button>

        {!isReadonly && (
          <button
            onClick={() => {
              resetForm();
              setActiveSubTab("form");
            }}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
              activeSubTab === "form"
                ? "border-brand-orange text-brand-orange font-black"
                : "border-transparent text-slate-500 hover:text-brand-navy hover:bg-slate-50"
            }`}
          >
            {editingProd ? "Edit Specifications" : "Import Product Specs"}
          </button>
        )}

        {!isReadonly && (
          <button
            onClick={() => setActiveSubTab("import")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
              activeSubTab === "import"
                ? "border-brand-orange text-brand-orange font-black"
                : "border-transparent text-slate-500 hover:text-brand-navy hover:bg-slate-50"
            }`}
          >
            Bulk CSV Sheet Sync
          </button>
        )}
      </div>

      {/* TAB 1: INVENTORY CATALOG (The comprehensive table) */}
      {activeSubTab === "catalog" && (
        <div className="space-y-4">
          
          {/* Operations & Filter Toolbar */}
          <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-3">
            <div className="flex flex-col lg:flex-row gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by Product, SKU, Code, Brand or Vendor specifications..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 text-xs rounded focus:outline-none focus:ring-1 focus:ring-brand-orange"
                />
              </div>

              {/* Category Filter */}
              <div className="w-full lg:w-48 flex items-center gap-1.5 bg-white px-2 border border-slate-300 rounded">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent border-0 text-xs py-1.5 outline-none focus:ring-0 cursor-pointer text-slate-600"
                >
                  <option value="All">All Categories</option>
                  {categoriesList.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Stock Alert Filter */}
              <div className="w-full lg:w-56 flex items-center gap-1.5 bg-white px-2 border border-slate-300 rounded">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={stockFilter}
                  onChange={(e) => {
                    setStockFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent border-0 text-xs py-1.5 outline-none focus:ring-0 cursor-pointer text-slate-600"
                >
                  <option value="All">All Stock Levels</option>
                  <option value="In Stock">Safe Level (In Stock)</option>
                  <option value="Low Stock">Needs Reorder (Low Stock)</option>
                  <option value="Out of Stock">Depleted (Out of Stock)</option>
                  <option value="Below Min">Critical (Below Min Stock)</option>
                  <option value="Above Max">Excessive (Above Max Stock)</option>
                </select>
              </div>
            </div>

            {/* Bulk Action Controls */}
            <div className="flex flex-wrap justify-between items-center gap-3 pt-1 border-t border-slate-200/60">
              <div className="inline-flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-bold uppercase font-mono">Bulk Controls:</span>
                <button
                  disabled={selectedIds.length === 0}
                  onClick={handleBulkDelete}
                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 text-rose-700 text-[10px] font-bold uppercase rounded border border-rose-200 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3 h-3" /> Delete Selected ({selectedIds.length})
                </button>
                <button
                  onClick={handleCSVExport}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold uppercase rounded border border-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Download className="w-3 h-3" /> Export to CSV {selectedIds.length > 0 ? `(${selectedIds.length})` : "(All)"}
                </button>
              </div>

              <div className="text-[10px] font-mono text-slate-500">
                Displaying <span className="font-bold text-brand-navy">{filteredProducts.length}</span> of <span className="font-bold text-slate-700">{products.length}</span> catalog items.
              </div>
            </div>
          </div>

          {/* Catalog Data Table */}
          <div className="overflow-x-auto border-2 border-slate-100 rounded-lg shadow-sm">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-mono font-bold uppercase text-slate-400 border-b border-slate-200 select-none">
                  <th className="p-4 w-10">
                    <input
                      type="checkbox"
                      checked={paginatedProducts.length > 0 && paginatedProducts.every(p => selectedIds.includes(p.id))}
                      onChange={handleSelectAll}
                      className="w-3.5 h-3.5 accent-brand-orange cursor-pointer"
                    />
                  </th>
                  <th className="p-4 cursor-pointer hover:bg-slate-100/50" onClick={() => requestSort("name")}>
                    <div className="flex items-center gap-1">
                      <span>Item details</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-300 shrink-0" />
                    </div>
                  </th>
                  <th className="p-4">SKU / Code</th>
                  <th className="p-4">Category / Brand</th>
                  <th className="p-4 cursor-pointer hover:bg-slate-100/50" onClick={() => requestSort("price")}>
                    <div className="flex items-center gap-1">
                      <span>Selling Price</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-300 shrink-0" />
                    </div>
                  </th>
                  <th className="p-4 cursor-pointer hover:bg-slate-100/50" onClick={() => requestSort("costPrice")}>
                    <div className="flex items-center gap-1">
                      <span>Cost / Tax</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-300 shrink-0" />
                    </div>
                  </th>
                  <th className="p-4 cursor-pointer hover:bg-slate-100/50" onClick={() => requestSort("stock")}>
                    <div className="flex items-center gap-1">
                      <span>Available Stock</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-300 shrink-0" />
                    </div>
                  </th>
                  <th className="p-4">Vendor</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-slate-400 font-mono">
                      <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      No inventory matched specifications or search filter options.
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((prod) => {
                    const isSelected = selectedIds.includes(prod.id);
                    const stockVal = prod.stock || 0;
                    const reorderVal = prod.reorderLevel || 25;
                    const minVal = prod.minStock || 10;
                    const isLowStock = stockVal <= reorderVal && stockVal > 0;
                    const isOutOfStock = stockVal === 0;
                    const isBelowMin = stockVal < minVal;

                    return (
                      <tr key={prod.id} className={`hover:bg-slate-50/50 transition-colors ${isSelected ? "bg-slate-50/70" : ""}`}>
                        <td className="p-4">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleSelectId(prod.id, e.target.checked)}
                            className="w-3.5 h-3.5 accent-brand-orange cursor-pointer"
                          />
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={prod.image}
                              alt={prod.name}
                              className="w-10 h-10 object-cover bg-slate-100 border border-slate-200 rounded"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <span className="font-bold text-brand-navy uppercase block max-w-xs truncate" title={prod.name}>
                                {prod.name}
                              </span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[9px] text-slate-400 font-mono">Unit: {prod.unit || "Pieces"}</span>
                                {prod.featured && (
                                  <span className="bg-amber-100 text-amber-800 text-[8px] font-bold px-1 rounded uppercase tracking-wide">Featured</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 font-mono">
                          <div className="font-bold text-brand-navy text-[10px]">{prod.sku || "N/A"}</div>
                          <div className="text-[9px] text-slate-400">{prod.productCode || "N/A"}</div>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 bg-slate-100 font-bold uppercase text-[9px] text-slate-600 rounded">
                            {prod.category}
                          </span>
                          <span className="block text-[10px] text-slate-500 font-bold mt-1 uppercase">{prod.brand || "Bsecure"}</span>
                        </td>
                        <td className="p-4 font-mono font-bold text-brand-navy">
                          <div>Rs. {prod.price.toLocaleString()}</div>
                          {prod.discount ? (
                            <div className="text-[9px] text-emerald-600 font-bold font-sans">-{prod.discount}% Off</div>
                          ) : null}
                        </td>
                        <td className="p-4 font-mono text-slate-600">
                          <div>Rs. {(prod.costPrice || 0).toLocaleString()}</div>
                          <div className="text-[9px] text-slate-400">Tax: {prod.tax || 18}%</div>
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-slate-700 font-mono">
                            {stockVal} {prod.unit || "Pcs"}
                          </div>
                          
                          {/* Stock alerts */}
                          <div className="mt-1">
                            {isOutOfStock ? (
                              <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 font-black text-[8px] rounded uppercase font-mono tracking-wide">Depleted</span>
                            ) : isBelowMin ? (
                              <span className="px-1.5 py-0.5 bg-rose-50 text-rose-700 font-black text-[8px] rounded uppercase font-mono tracking-wide">Below Min</span>
                            ) : isLowStock ? (
                              <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 font-black text-[8px] rounded uppercase font-mono tracking-wide">Low Stock</span>
                            ) : (
                              <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 font-black text-[8px] rounded uppercase font-mono tracking-wide">Safe Level</span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-slate-500 font-medium truncate max-w-[120px]" title={prod.vendor}>
                          {prod.vendor || "N/A"}
                        </td>
                        <td className="p-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleEditClick(prod)}
                              className="p-1.5 bg-slate-100 hover:bg-brand-orange/10 hover:text-brand-orange text-slate-500 rounded transition-colors cursor-pointer"
                              title={isReadonly ? "View Specs" : "Edit Specifications"}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            
                            {!isReadonly && (
                              <button
                                onClick={() => {
                                  if (confirm(`Purge specifications record for: ${prod.name}?`)) {
                                    onDeleteProduct(prod.id);
                                    triggerSuccess(`Successfully deleted product: ${prod.name}`);
                                  }
                                }}
                                className="p-1.5 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 text-slate-500 rounded transition-colors cursor-pointer"
                                title="Purge Record"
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

          {/* Simple Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center bg-slate-50 p-4 border border-slate-200 rounded-lg select-none">
              <span className="text-[10px] text-slate-500 font-mono">
                Page <span className="font-bold text-brand-navy">{currentPage}</span> of <span className="font-bold text-brand-navy">{totalPages}</span>
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="p-1.5 border border-slate-300 rounded hover:bg-slate-100 disabled:bg-slate-50 disabled:text-slate-300 cursor-pointer text-slate-600 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="p-1.5 border border-slate-300 rounded hover:bg-slate-100 disabled:bg-slate-50 disabled:text-slate-300 cursor-pointer text-slate-600 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Reorder and Alerts Board Panel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border border-rose-200 bg-rose-50/30 rounded-lg space-y-2">
              <h3 className="text-xs font-black text-rose-800 uppercase font-mono flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Critical Reorder Register
              </h3>
              <p className="text-[10px] text-slate-500">
                Products currently falling below reorder level specifications or minimum stocks. Ensure procurement is dispatched.
              </p>
              <div className="max-h-32 overflow-y-auto space-y-1 divide-y divide-slate-100/50 pr-2">
                {products.filter(p => (p.stock || 0) <= (p.reorderLevel || 25)).map(p => (
                  <div key={p.id} className="flex justify-between items-center text-[10px] py-1 text-slate-700">
                    <span className="font-bold truncate max-w-xs">{p.name}</span>
                    <span className="font-mono text-rose-700 font-black">Stock: {p.stock || 0} / Reorder: {p.reorderLevel || 25}</span>
                  </div>
                ))}
                {products.filter(p => (p.stock || 0) <= (p.reorderLevel || 25)).length === 0 && (
                  <div className="text-[10px] text-slate-400 italic text-center py-4">All stocks safely positioned above reorder points.</div>
                )}
              </div>
            </div>

            <div className="p-4 border border-emerald-200 bg-emerald-50/20 rounded-lg space-y-2">
              <h3 className="text-xs font-black text-emerald-800 uppercase font-mono flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Inventory Distribution Specs
              </h3>
              <p className="text-[10px] text-slate-500">
                Aesthetic overview of equipment categories committed to active local operations.
              </p>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600">
                {categoriesList.map(cat => {
                  const count = products.filter(p => p.category === cat).length;
                  const totalStock = products.filter(p => p.category === cat).reduce((sum, p) => sum + (p.stock || 0), 0);
                  return (
                    <div key={cat} className="bg-white p-2 border border-slate-200 rounded">
                      <div className="font-bold text-slate-700 truncate">{cat}</div>
                      <div className="font-mono mt-1 flex justify-between">
                        <span>Items: {count}</span>
                        <span className="font-bold">Qty: {totalStock}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: DETAILED ADD/EDIT PRODUCT SPECIFICATION FORM */}
      {activeSubTab === "form" && (
        <form onSubmit={handleFormSubmit} className="bg-slate-50 p-5 border border-slate-200 rounded-lg space-y-5">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <h3 className="text-xs font-black uppercase text-brand-navy font-mono flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-orange animate-pulse" />
              {editingProd ? "Modify Product Specifications" : "Import Product Specs To Inventory"}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setActiveSubTab("catalog");
              }}
              className="text-xs font-bold text-slate-400 hover:text-rose-500 uppercase font-mono cursor-pointer transition-colors"
            >
              Cancel
            </button>
          </div>

          {/* Form Warning/Info for Roles */}
          {(isWarehouseOnly || isAccountsOnly) && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold rounded flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="uppercase">Role Restriction Active:</p>
                {isWarehouseOnly && <p>As a Warehouse Operator, you can modify stock quantities and physical inventory limits. Financial properties are locked.</p>}
                {isAccountsOnly && <p>As an Accounts Officer, you can modify selling prices, tax structures, and costs. Physical stock values are locked.</p>}
              </div>
            </div>
          )}

          {/* 1. Core Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1 md:col-span-2">
              <label className="block text-[9px] font-black uppercase text-slate-500">Product Title *</label>
              <input
                type="text"
                required
                disabled={isReadonly}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Longi Hi-MO 6 Explorer 580W"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded focus:ring-1 focus:ring-brand-orange outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Equipment Category *</label>
              <select
                disabled={isReadonly}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded cursor-pointer focus:ring-1 focus:ring-brand-orange outline-none"
              >
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Inventory Identifiers (SKU, Code, Warranty, Vendor) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Stock Keeping Unit (SKU)</label>
              <input
                type="text"
                disabled={isReadonly}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Universal Product Code</label>
              <input
                type="text"
                disabled={isReadonly}
                value={productCode}
                onChange={(e) => setProductCode(e.target.value)}
                placeholder="e.g. PC-4819"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Manufacturer Brand</label>
              <input
                type="text"
                disabled={isReadonly}
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Jinko, Longi, Fronius"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Allocation Unit</label>
              <select
                disabled={isReadonly}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded cursor-pointer focus:ring-1 focus:ring-brand-orange outline-none"
              >
                {unitsList.map((un) => (
                  <option key={un} value={un}>{un}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Pricing & Tax Structure (Locked for Warehouse Only) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-100/60 p-3 rounded-lg border border-slate-200">
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">Base Cost Price (PKR) *</label>
              <input
                type="number"
                required
                disabled={isWarehouseOnly || isReadonly}
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="e.g. 28000"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">Sells List Price (PKR) *</label>
              <input
                type="number"
                required
                disabled={isWarehouseOnly || isReadonly}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 32000"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">GST / Sales Tax (%)</label>
              <input
                type="number"
                disabled={isWarehouseOnly || isReadonly}
                value={tax}
                onChange={(e) => setTax(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">Promotional Discount (%)</label>
              <input
                type="number"
                disabled={isWarehouseOnly || isReadonly}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="e.g. 5"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
          </div>

          {/* 4. Physical Quantities & Reorder thresholds (Locked for Accounts Only) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-100/60 p-3 rounded-lg border border-slate-200">
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">Physical Stock Count *</label>
              <input
                type="number"
                required
                disabled={isAccountsOnly || isReadonly}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="e.g. 150"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">Minimum Stock Limit</label>
              <input
                type="number"
                disabled={isAccountsOnly || isReadonly}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">Maximum Stock Limit</label>
              <input
                type="number"
                disabled={isAccountsOnly || isReadonly}
                value={maxStock}
                onChange={(e) => setMaxStock(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-600">Reorder Alert Trigger Level</label>
              <input
                type="number"
                disabled={isAccountsOnly || isReadonly}
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
          </div>

          {/* 5. Showcase Image Media & Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1">
              <MediaPicker
                value={image}
                onChange={(url) => setImage(url)}
                label="Product Showcase Image Asset"
                allowedTypes={["image/"]}
              />
            </div>
            <div className="flex flex-col gap-2 pt-6">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="featured"
                  disabled={isReadonly}
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 accent-brand-orange cursor-pointer"
                />
                <label htmlFor="featured" className="text-[11px] font-black uppercase text-brand-navy cursor-pointer select-none">
                  Highlight on public storefront
                </label>
              </div>
              <p className="text-[10px] text-slate-400">Featured items occupy the prominent slider panels in the visitor's public shop catalog pages.</p>
            </div>
          </div>

          {/* 6. Vendor & Warranty details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Authorized Vendor / Sourcing Supplier</label>
              <input
                type="text"
                disabled={isReadonly}
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="e.g. Aeon Energy Imports Ltd."
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Commercial Warranty Specifications</label>
              <input
                type="text"
                disabled={isReadonly}
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                placeholder="e.g. 12-Year Product, 25-Year Performance"
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
          </div>

          {/* 7. Descriptions & Technical Specs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Technical Specifications (BOM Highlights) *</label>
              <textarea
                required
                rows={3}
                disabled={isReadonly}
                value={specs}
                onChange={(e) => setSpecs(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded focus:ring-1 focus:ring-brand-orange outline-none font-mono"
                placeholder="e.g. Tier-1 A-Grade Mono PERC Panel, 22.5% Efficiency, Anodized aluminum frame, IP68 junction box"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-black uppercase text-slate-500">Marketing & Sales Description</label>
              <textarea
                rows={3}
                disabled={isReadonly}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded focus:ring-1 focus:ring-brand-orange outline-none"
                placeholder="Provide a comprehensive description for client quotation reviews and public storefront displays."
              />
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-2 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setActiveSubTab("catalog");
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded cursor-pointer transition-colors"
            >
              Close Form
            </button>
            <button
              type="submit"
              disabled={isReadonly}
              className="px-5 py-2 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 transition-colors shadow"
            >
              <Save className="w-4 h-4 text-brand-orange" /> Commit Specifications to Ledger
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: CSV BULK IMPORT & INTEGRATION CONTROL PANEL */}
      {activeSubTab === "import" && (
        <div className="bg-slate-50 p-5 border border-slate-200 rounded-lg space-y-5">
          <div className="space-y-1 border-b border-slate-200 pb-3">
            <h3 className="text-xs font-black uppercase text-brand-navy font-mono flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-brand-orange" />
              Corporate Bulk Data synchronization
            </h3>
            <p className="text-[10px] text-slate-500">
              Paste or input structured comma-separated-values (CSV) spreadsheet data to synchronize multiple specifications at once.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Guide column */}
            <div className="lg:col-span-1 space-y-3 bg-white p-4 border border-slate-200 rounded-lg text-[10px]">
              <h4 className="font-bold text-brand-navy uppercase font-mono flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-brand-orange" />
                CSV Format Blueprint
              </h4>
              <p className="text-slate-500 leading-relaxed">
                The spreadsheet parser will match column headings. The following columns are recommended:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-600 font-mono text-[9px]">
                <li><strong className="text-slate-800">SKU</strong> (or code)</li>
                <li><strong className="text-slate-800">Name</strong> (Title)*</li>
                <li><strong className="text-slate-800">Category</strong></li>
                <li><strong className="text-slate-800">Selling Price</strong> (price)*</li>
                <li><strong className="text-slate-800">Cost Price</strong></li>
                <li><strong className="text-slate-800">Stock</strong></li>
                <li><strong className="text-slate-800">Reorder Level</strong></li>
                <li><strong className="text-slate-800">Brand</strong></li>
                <li><strong className="text-slate-800">Unit</strong></li>
                <li><strong className="text-slate-800">Vendor</strong></li>
              </ul>
              <p className="text-[9px] text-brand-orange font-bold font-mono bg-amber-50 p-2 rounded border border-amber-100">
                * Asterisk marks strictly required parameters to create catalogs. Missing values will default.
              </p>

              <div className="pt-2">
                <span className="font-bold block text-slate-600 uppercase mb-1">Quick Sample Data:</span>
                <textarea
                  readOnly
                  rows={4}
                  className="w-full bg-slate-50 p-2 border border-slate-200 rounded font-mono text-[8px] text-slate-400 select-all"
                  value={`SKU,Name,Category,Brand,Selling Price,Cost Price,Stock,Reorder Level,Specs\nBSEC-PV-9481,Jinko Tiger Neo N-type 620W,Solar Panels,Jinko,36500,31000,100,20,"N-Type Bifacial Panel, 22.8% Efficiency"\nBSEC-INV-2041,Fronius Symo Advanced 15kW,Inverters,Fronius,480000,420000,12,3,"Commercial three phase solar inverter"`}
                />
              </div>
            </div>

            {/* Input & Action column */}
            <div className="lg:col-span-2 space-y-4">
              <div className="space-y-1">
                <label className="block text-[9px] font-black uppercase text-slate-500">Paste CSV Contents (Plain-text block)</label>
                <textarea
                  rows={10}
                  value={csvRaw}
                  onChange={(e) => setCsvRaw(e.target.value)}
                  placeholder="SKU,Name,Category,Selling Price,Cost Price,Stock..."
                  className="w-full bg-white p-3 border border-slate-300 text-xs rounded font-mono focus:ring-1 focus:ring-brand-orange outline-none"
                />
              </div>

              {/* Loader or results banner */}
              {importLoading && (
                <div className="p-3 bg-slate-100 border text-slate-600 text-xs font-bold rounded flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-brand-orange animate-spin" />
                  <span>Parsing spreadsheet structures and committing entries into inventory ledger...</span>
                </div>
              )}

              {importResult && (
                <div className={`p-4 rounded-lg border text-xs font-bold space-y-1 ${importResult.success ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
                  <h4 className="uppercase font-mono font-black">{importResult.success ? "Bulk Synchronize Succeeded" : "Bulk Parser Failure"}</h4>
                  {importResult.success ? (
                    <p>Processed successfully. Added {importResult.importedCount} new entries, updated {importResult.updatedCount} existing records in the database.</p>
                  ) : (
                    <p>{importResult.error || "The server failed to parse the CSV entries."}</p>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-between items-center">
                <div className="text-[10px] text-slate-400">
                  You can also upload .csv files directly in your browser.
                </div>
                <div className="inline-flex gap-2">
                  <button
                    onClick={() => {
                      setCsvRaw("");
                      setImportResult(null);
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded cursor-pointer transition-colors"
                  >
                    Clear Text
                  </button>
                  <button
                    onClick={handleCSVImport}
                    disabled={importLoading || !csvRaw.trim()}
                    className="px-5 py-2 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 disabled:bg-slate-200 disabled:text-slate-400 transition-all shadow"
                  >
                    <RefreshCw className={`w-4 h-4 ${importLoading ? "animate-spin" : ""}`} /> Execute Synchronize
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
