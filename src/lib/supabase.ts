import { 
  Product, 
  SolarBundle, 
  Lead, 
  BrandSettings, 
  WebsiteSettings, 
  HeroSection, 
  NavbarItem,
  Quotation,
  Project,
  MediaFile,
  AppUser,
  ActivityLog,
  Warehouse,
  WarehouseLocation,
  StockTransfer,
  StockAdjustment,
  WarehouseLog,
  Supplier,
  PurchaseOrder,
  GoodsReceiptNote,
  VendorInvoice,
  VendorPayment,
  StockReservation,
  StockLedgerEntry,
  ReorderRule,
  ValuationSummary,
  Account,
  JournalEntry,
  Expense,
  FinanceDashboardSummary,
  CustomerFinanceProfile,
  VendorFinanceProfile,
  CustomerLedgerEntry,
  VendorLedgerEntry,
  CustomerReceivable,
  VendorPayable,
  CreditApprovalRequest
} from "../types";

// Helper to obtain Authorization headers
const getAuthHeaders = () => {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("bsec_token");
  return token ? { "Authorization": `Bearer ${token}` } : {};
};

// Global API fetch wrapper with centralized session handling
export const apiFetch = async (url: string, options: RequestInit = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...getAuthHeaders(),
    ...options.headers,
  };

  try {
    const response = await fetch(url, { ...options, headers });
    
    if (response.status === 401 || response.status === 403) {
      // Clean up session on security expiration or unauthorized access
      if (typeof window !== "undefined") {
        localStorage.removeItem("bsec_token");
        localStorage.removeItem("bsec_current_user");
        
        // Dispatch custom event to notify components of auth failure
        window.dispatchEvent(new Event("bsec_auth_expired"));
      }
    }
    
    return response;
  } catch (err) {
    console.error(`API Fetch Error [${url}]:`, err);
    throw err;
  }
};

// Generic helper to parse JSON responses safely
const handleJsonResponse = async <T>(responsePromise: Promise<Response>, fallback: T): Promise<T> => {
  try {
    const res = await responsePromise;
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const errMsg = errBody.error || `HTTP error ${res.status}`;
      const isAuthError = res.status === 401 || res.status === 403 || 
                          errMsg.toLowerCase().includes("session") || 
                          errMsg.toLowerCase().includes("token") || 
                          errMsg.toLowerCase().includes("auth");
      
      if (isAuthError) {
        console.warn("API Response Auth Error (Handled Gracefully):", errMsg);
      } else {
        console.error("API Response error:", new Error(errMsg));
      }
      return fallback;
    }
    const data = await res.json();
    if (Array.isArray(fallback)) {
      return (Array.isArray(data) ? data : fallback) as unknown as T;
    }
    if (fallback !== null && typeof fallback === "object") {
      return (data !== null && typeof data === "object" ? data : fallback) as unknown as T;
    }
    return data !== undefined ? data : fallback;
  } catch (e: any) {
    const errMsg = e?.message || String(e);
    const isAuthError = errMsg.toLowerCase().includes("session") || 
                        errMsg.toLowerCase().includes("token") || 
                        errMsg.toLowerCase().includes("auth");
    if (isAuthError) {
      console.warn("API Response Auth Error (Handled Gracefully):", e);
    } else {
      console.error("API Response error:", e);
    }
    return fallback;
  }
};

export const getSupabaseClient = () => {
  // Provided for mock/legacy compatibility, now proxied securely on backend
  return null;
};

export const initializeDatabase = () => {
  // Proxied and initialized on server, no longer needed on client
};

// --- CLIENT-SIDE AUDIT LOG TRIGGER ---
export const addAuditLog = async (action: string, details: string, user = "Active Operator") => {
  // Audit logs are updated automatically by backend operations.
  // This endpoint is kept for client-side logging triggers if any component calls it.
};

// --- DATABASE ACCESS REST APIs ---

// 1. Products
export const dbGetProducts = async (): Promise<Product[]> => {
  return handleJsonResponse(apiFetch("/api/products"), []);
};

export const dbSaveProduct = async (product: Product): Promise<Product> => {
  return handleJsonResponse(apiFetch("/api/products", {
    method: "POST",
    body: JSON.stringify(product)
  }), product);
};

export const dbDeleteProduct = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/products/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbBulkDeleteProducts = async (ids: string[]): Promise<boolean> => {
  try {
    const res = await apiFetch("/api/products/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids })
    });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbBulkImportProducts = async (products: Partial<Product>[]): Promise<{ success: boolean; importedCount: number; updatedCount: number }> => {
  try {
    const res = await apiFetch("/api/products/bulk-import", {
      method: "POST",
      body: JSON.stringify({ products })
    });
    if (res.ok) {
      return await res.json();
    }
    return { success: false, importedCount: 0, updatedCount: 0 };
  } catch {
    return { success: false, importedCount: 0, updatedCount: 0 };
  }
};

// 2. Bundles (Solar Packages)
export const dbGetBundles = async (): Promise<SolarBundle[]> => {
  return handleJsonResponse(apiFetch("/api/bundles"), []);
};

export const dbSaveBundle = async (bundle: SolarBundle): Promise<SolarBundle> => {
  return handleJsonResponse(apiFetch("/api/bundles", {
    method: "POST",
    body: JSON.stringify(bundle)
  }), bundle);
};

export const dbDeleteBundle = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/bundles/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

// 3. Leads CRM
export const dbGetLeads = async (): Promise<Lead[]> => {
  return handleJsonResponse(apiFetch("/api/leads"), []);
};

export const dbSaveLead = async (lead: Lead): Promise<Lead> => {
  return handleJsonResponse(apiFetch("/api/leads", {
    method: "POST",
    body: JSON.stringify(lead)
  }), lead);
};

export const dbUpdateLeadSLA = async (
  id: string, 
  field: "slaCallStatus" | "slaSiteVisitStatus", 
  value: string
): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/leads/${id}/sla`, {
      method: "PUT",
      body: JSON.stringify({ field, value })
    });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbDeleteLead = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/leads/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

// 4. Website Settings & CMS Content
export const dbGetWebsiteSettings = async (): Promise<WebsiteSettings> => {
  const defaultSettings: WebsiteSettings = {
    companyName: "Bsecure Engineering",
    companySlogan: "Renewable Energy Systems",
    faviconUrl: "",
    contactEmail: "info@bsecure.com.pk",
    contactPhone: "+92 370 0349043",
    businessHours: "Mon - Sat: 9:00 AM - 6:00 PM",
    registrationNumber: "SEC-908124-B",
    taxNumber: "NTN-5901234-9",
    googleMapsLat: "24.8607",
    googleMapsLng: "67.0011",
    facebookUrl: "",
    instagramUrl: "",
    linkedinUrl: "",
    youtubeUrl: "",
    whatsappUrl: "",
    copyrightText: "© 2026 Bsecure Engineering. All rights reserved."
  };
  return handleJsonResponse(apiFetch("/api/website-settings"), defaultSettings);
};

export const dbSaveWebsiteSettings = async (settings: WebsiteSettings): Promise<WebsiteSettings> => {
  return handleJsonResponse(apiFetch("/api/website-settings", {
    method: "POST",
    body: JSON.stringify(settings)
  }), settings);
};

export const dbGetHeroSection = async (): Promise<HeroSection> => {
  const defaultHero: HeroSection = {
    heading: "Solar Solutions",
    subheading: "Renewable energy",
    bgUrl: "",
    primaryCtaText: "Calculate",
    secondaryCtaText: "Inventory"
  };
  return handleJsonResponse(apiFetch("/api/hero-section"), defaultHero);
};

export const dbSaveHeroSection = async (hero: HeroSection): Promise<HeroSection> => {
  return handleJsonResponse(apiFetch("/api/hero-section", {
    method: "POST",
    body: JSON.stringify(hero)
  }), hero);
};

export const dbGetNavbarItems = async (): Promise<NavbarItem[]> => {
  return handleJsonResponse(apiFetch("/api/navbar"), []);
};

export const dbSaveNavbarItems = async (items: NavbarItem[]): Promise<NavbarItem[]> => {
  return handleJsonResponse(apiFetch("/api/navbar", {
    method: "POST",
    body: JSON.stringify(items)
  }), items);
};

// 5. Testimonials CMS
export const dbGetTestimonials = async (): Promise<any[]> => {
  return handleJsonResponse(apiFetch("/api/testimonials"), []);
};

export const dbSaveTestimonials = async (list: any[]): Promise<void> => {
  await apiFetch("/api/testimonials", {
    method: "POST",
    body: JSON.stringify(list)
  });
};

// 6. Services CMS
export const dbGetServices = async (): Promise<any[]> => {
  return handleJsonResponse(apiFetch("/api/services"), []);
};

export const dbSaveServices = async (list: any[]): Promise<void> => {
  await apiFetch("/api/services", {
    method: "POST",
    body: JSON.stringify(list)
  });
};

// 7. Portfolio Projects CMS
export const dbGetCMSProjects = async (): Promise<any[]> => {
  return handleJsonResponse(apiFetch("/api/cms-projects"), []);
};

export const dbSaveCMSProjects = async (list: any[]): Promise<void> => {
  await apiFetch("/api/cms-projects", {
    method: "POST",
    body: JSON.stringify(list)
  });
};

// 8. FAQs Portal CMS
export const dbGetFAQs = async (): Promise<any[]> => {
  return handleJsonResponse(apiFetch("/api/faqs"), []);
};

export const dbSaveFAQs = async (list: any[]): Promise<void> => {
  await apiFetch("/api/faqs", {
    method: "POST",
    body: JSON.stringify(list)
  });
};

// 9. Partners Logos CMS
export const dbGetPartners = async (): Promise<any[]> => {
  return handleJsonResponse(apiFetch("/api/partners"), []);
};

export const dbSavePartners = async (list: any[]): Promise<void> => {
  await apiFetch("/api/partners", {
    method: "POST",
    body: JSON.stringify(list)
  });
};

// 10. Brand Settings
export const dbGetBrandSettings = async (): Promise<BrandSettings> => {
  const defaultBrand: BrandSettings = {
    logoUrl: "",
    logoName: "Bsecure",
    heroBgUrl: "",
    heroBgName: "Solar",
    primaryColor: "#0f172a",
    accentColor: "#f97316"
  };
  return handleJsonResponse(apiFetch("/api/brand-settings"), defaultBrand);
};

export const dbSaveBrandSettings = async (settings: BrandSettings): Promise<BrandSettings> => {
  return handleJsonResponse(apiFetch("/api/brand-settings", {
    method: "POST",
    body: JSON.stringify(settings)
  }), settings);
};

// 11. Media Library Management
export const dbGetMedia = async (): Promise<MediaFile[]> => {
  return handleJsonResponse(apiFetch("/api/media"), []);
};

export const dbSaveMedia = async (file: MediaFile): Promise<MediaFile> => {
  return handleJsonResponse(apiFetch("/api/media", {
    method: "POST",
    body: JSON.stringify(file)
  }), file);
};

export const dbUploadMedia = async (
  fileName: string,
  fileType: string,
  folder: string,
  base64Data: string
): Promise<MediaFile> => {
  return handleJsonResponse(apiFetch("/api/media/upload", {
    method: "POST",
    body: JSON.stringify({ fileName, fileType, folder, base64Data })
  }), null as any);
};

export const dbPublicUploadMedia = async (
  fileName: string,
  fileType: string,
  folder: string,
  base64Data: string
): Promise<MediaFile> => {
  return handleJsonResponse(apiFetch("/api/public/upload", {
    method: "POST",
    body: JSON.stringify({ fileName, fileType, folder, base64Data })
  }), null as any);
};

export const dbDeleteMedia = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/media/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbUpdateMedia = async (
  id: string,
  updates: { name?: string; folder?: string; favorite?: boolean }
): Promise<MediaFile | null> => {
  try {
    const res = await apiFetch("/api/media/update", {
      method: "POST",
      body: JSON.stringify({ id, ...updates })
    });
    if (res.ok) {
      return await res.json();
    }
    return null;
  } catch {
    return null;
  }
};

// 12. Quotations Management
export const dbGetQuotations = async (): Promise<Quotation[]> => {
  return handleJsonResponse(apiFetch("/api/quotations"), []);
};

export const dbSaveQuotation = async (quote: Quotation): Promise<Quotation> => {
  return handleJsonResponse(apiFetch("/api/quotations", {
    method: "POST",
    body: JSON.stringify(quote)
  }), quote);
};

export const dbDeleteQuotation = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/quotations/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

// 13. Deployments & Projects Tracker
export const dbGetProjects = async (): Promise<Project[]> => {
  return handleJsonResponse(apiFetch("/api/projects"), []);
};

export const dbSaveProject = async (proj: Project): Promise<Project> => {
  return handleJsonResponse(apiFetch("/api/projects", {
    method: "POST",
    body: JSON.stringify(proj)
  }), proj);
};

// 14. Activity Audit Trails
export const dbGetActivityLogs = async (): Promise<ActivityLog[]> => {
  return handleJsonResponse(apiFetch("/api/logs"), []);
};

export const dbClearActivityLogs = async (): Promise<boolean> => {
  try {
    const res = await apiFetch("/api/logs", { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

// 15. RBAC & App Users Management
export const dbGetUsers = async (): Promise<AppUser[]> => {
  return handleJsonResponse(apiFetch("/api/users"), []);
};

export const dbSaveUser = async (user: AppUser): Promise<AppUser> => {
  return handleJsonResponse(apiFetch("/api/users", {
    method: "POST",
    body: JSON.stringify(user)
  }), user);
};

export const dbDeleteUser = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/users/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

// --- WAREHOUSE ERP API INTEGRATIONS ---

export const dbGetWarehouses = async (): Promise<Warehouse[]> => {
  return handleJsonResponse(apiFetch("/api/warehouses"), []);
};

export const dbSaveWarehouse = async (wh: Warehouse): Promise<Warehouse> => {
  return handleJsonResponse(apiFetch("/api/warehouses", {
    method: "POST",
    body: JSON.stringify(wh)
  }), wh);
};

export const dbDeleteWarehouse = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/warehouses/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to delete warehouse: status ${res.status}`);
    }
    return true;
  } catch (e: any) {
    console.error(e);
    throw e;
  }
};

export const dbGetWarehouseLocations = async (): Promise<WarehouseLocation[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/locations"), []);
};

export const dbSaveWarehouseLocation = async (loc: WarehouseLocation): Promise<WarehouseLocation> => {
  return handleJsonResponse(apiFetch("/api/inventory/locations", {
    method: "POST",
    body: JSON.stringify(loc)
  }), loc);
};

export const dbDeleteWarehouseLocation = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/inventory/locations/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbGetStockTransfers = async (): Promise<StockTransfer[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/transfers"), []);
};

export const dbCreateStockTransfer = async (transfer: Partial<StockTransfer>): Promise<StockTransfer> => {
  return handleJsonResponse(apiFetch("/api/inventory/transfers", {
    method: "POST",
    body: JSON.stringify(transfer)
  }), transfer as StockTransfer);
};

export const dbProcessStockTransferAction = async (id: string, action: "Approve" | "Reject" | "Complete", rejectionReason?: string): Promise<StockTransfer> => {
  return handleJsonResponse(apiFetch(`/api/inventory/transfers/${id}/action`, {
    method: "POST",
    body: JSON.stringify({ action, rejectionReason })
  }), {} as StockTransfer);
};

export const dbGetStockAdjustments = async (): Promise<StockAdjustment[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/adjustments"), []);
};

export const dbCreateStockAdjustment = async (adj: Partial<StockAdjustment>): Promise<any> => {
  return handleJsonResponse(apiFetch("/api/inventory/adjustments", {
    method: "POST",
    body: JSON.stringify(adj)
  }), null);
};

export const dbGetWarehouseLogs = async (): Promise<WarehouseLog[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/logs"), []);
};

// --- ENTERPRISE PROCUREMENT ERP INTEGRATIONS ---

export const dbGetSuppliers = async (): Promise<Supplier[]> => {
  return handleJsonResponse(apiFetch("/api/procurement/suppliers"), []);
};

export const dbSaveSupplier = async (sup: Supplier): Promise<Supplier> => {
  return handleJsonResponse(apiFetch("/api/procurement/suppliers", {
    method: "POST",
    body: JSON.stringify(sup)
  }), sup);
};

export const dbDeleteSupplier = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/procurement/suppliers/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbGetPurchaseOrders = async (): Promise<PurchaseOrder[]> => {
  return handleJsonResponse(apiFetch("/api/procurement/orders"), []);
};

export const dbCreatePurchaseOrder = async (po: Partial<PurchaseOrder>): Promise<PurchaseOrder> => {
  return handleJsonResponse(apiFetch("/api/procurement/orders", {
    method: "POST",
    body: JSON.stringify(po)
  }), po as PurchaseOrder);
};

export const dbProcessPurchaseOrderAction = async (id: string, action: "Approve" | "Reject" | "Order" | "Cancel", rejectionReason?: string): Promise<PurchaseOrder> => {
  return handleJsonResponse(apiFetch(`/api/procurement/orders/${id}/action`, {
    method: "POST",
    body: JSON.stringify({ action, rejectionReason })
  }), {} as PurchaseOrder);
};

export const dbGetGRNs = async (): Promise<GoodsReceiptNote[]> => {
  return handleJsonResponse(apiFetch("/api/procurement/grns"), []);
};

export const dbCreateGRN = async (grn: Partial<GoodsReceiptNote>): Promise<GoodsReceiptNote> => {
  return handleJsonResponse(apiFetch("/api/procurement/grns", {
    method: "POST",
    body: JSON.stringify(grn)
  }), grn as GoodsReceiptNote);
};

export const dbGetVendorInvoices = async (): Promise<VendorInvoice[]> => {
  return handleJsonResponse(apiFetch("/api/procurement/invoices"), []);
};

export const dbSaveVendorInvoice = async (invoice: Partial<VendorInvoice>): Promise<VendorInvoice> => {
  return handleJsonResponse(apiFetch("/api/procurement/invoices", {
    method: "POST",
    body: JSON.stringify(invoice)
  }), invoice as VendorInvoice);
};

export const dbGetVendorPayments = async (): Promise<VendorPayment[]> => {
  return handleJsonResponse(apiFetch("/api/procurement/payments"), []);
};

export const dbCreateVendorPayment = async (payment: Partial<VendorPayment>): Promise<VendorPayment> => {
  return handleJsonResponse(apiFetch("/api/procurement/payments", {
    method: "POST",
    body: JSON.stringify(payment)
  }), payment as VendorPayment);
};

// --- ADVANCED INVENTORY OPERATIONS (PHASE 5) ---

export const dbGetStockLedger = async (): Promise<StockLedgerEntry[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/ledger"), []);
};

export const dbGetReservations = async (): Promise<StockReservation[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/reservations"), []);
};

export const dbCreateReservation = async (reservation: Partial<StockReservation>): Promise<StockReservation> => {
  return handleJsonResponse(apiFetch("/api/inventory/reservations", {
    method: "POST",
    body: JSON.stringify(reservation)
  }), reservation as StockReservation);
};

export const dbCancelReservation = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/inventory/reservations/${id}/cancel`, { method: "POST" });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbFulfillReservation = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/inventory/reservations/${id}/fulfill`, { method: "POST" });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbStockIn = async (data: {
  productId: string;
  warehouseId: string;
  qty: number;
  costPrice: number;
  batchNo?: string;
  serialNo?: string;
  expiryDate?: string;
  rack?: string;
  shelf?: string;
  bin?: string;
  referenceNo?: string;
  barcode?: string;
  qrCode?: string;
}): Promise<any> => {
  return handleJsonResponse(apiFetch("/api/inventory/stock-in", {
    method: "POST",
    body: JSON.stringify(data)
  }), null);
};

export const dbStockOut = async (data: {
  productId: string;
  warehouseId: string;
  qty: number;
  batchNo?: string;
  serialNo?: string;
  valuationMethod: "FIFO" | "LIFO" | "Weighted Average";
  referenceNo?: string;
  notes?: string;
}): Promise<any> => {
  return handleJsonResponse(apiFetch("/api/inventory/stock-out", {
    method: "POST",
    body: JSON.stringify(data)
  }), null);
};

export const dbGetValuation = async (): Promise<ValuationSummary[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/valuation"), []);
};

export const dbGetReorderRules = async (): Promise<ReorderRule[]> => {
  return handleJsonResponse(apiFetch("/api/inventory/reorder-rules"), []);
};

export const dbSaveReorderRule = async (rule: Partial<ReorderRule>): Promise<ReorderRule> => {
  return handleJsonResponse(apiFetch("/api/inventory/reorder-rules", {
    method: "POST",
    body: JSON.stringify(rule)
  }), rule as ReorderRule);
};

export const dbGetInventoryAlerts = async (): Promise<{
  lowStockAlerts: { productId: string; productName: string; warehouseId: string; warehouseName: string; currentStock: number; reorderLevel: number; minStock: number }[];
  expiringAlerts: { productId: string; productName: string; warehouseId: string; warehouseName: string; batchNo: string; qty: number; expiryDate: string; daysLeft: number }[];
}> => {
  return handleJsonResponse(apiFetch("/api/inventory/alerts"), { lowStockAlerts: [], expiringAlerts: [] });
};

// --- ENTERPRISE FINANCE ERP INTEGRATIONS ---

export const dbGetAccounts = async (): Promise<Account[]> => {
  return handleJsonResponse(apiFetch("/api/finance/accounts"), []);
};

export const dbCreateAccount = async (account: Partial<Account>): Promise<Account> => {
  return handleJsonResponse(apiFetch("/api/finance/accounts", {
    method: "POST",
    body: JSON.stringify(account)
  }), {} as Account);
};

export const dbUpdateAccount = async (id: string, account: Partial<Account>): Promise<Account> => {
  return handleJsonResponse(apiFetch(`/api/finance/accounts/${id}`, {
    method: "PUT",
    body: JSON.stringify(account)
  }), {} as Account);
};

export const dbDeleteAccount = async (id: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/finance/accounts/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbGetJournalEntries = async (): Promise<JournalEntry[]> => {
  return handleJsonResponse(apiFetch("/api/finance/journals"), []);
};

export const dbCreateJournalEntry = async (entry: Partial<JournalEntry>): Promise<JournalEntry> => {
  return handleJsonResponse(apiFetch("/api/finance/journals", {
    method: "POST",
    body: JSON.stringify(entry)
  }), {} as JournalEntry);
};

export const dbGetExpenses = async (): Promise<Expense[]> => {
  return handleJsonResponse(apiFetch("/api/finance/expenses"), []);
};

export const dbCreateExpense = async (expense: Partial<Expense>): Promise<Expense> => {
  return handleJsonResponse(apiFetch("/api/finance/expenses", {
    method: "POST",
    body: JSON.stringify(expense)
  }), {} as Expense);
};

export const dbGetFinanceDashboard = async (): Promise<FinanceDashboardSummary> => {
  return handleJsonResponse(apiFetch("/api/finance/dashboard-summary"), {
    totalAssets: 0,
    totalLiabilities: 0,
    totalEquity: 0,
    revenue: 0,
    expenses: 0,
    netProfit: 0,
    cashBalance: 0,
    pendingPayments: 0,
    pendingReceivables: 0
  });
};

// --- CUSTOMER & VENDOR FINANCIAL OPERATIONS ---

export const dbGetCustomerFinanceProfiles = async (): Promise<CustomerFinanceProfile[]> => {
  return handleJsonResponse(apiFetch("/api/finance/customers/profiles"), []);
};

export const dbGetVendorFinanceProfiles = async (): Promise<VendorFinanceProfile[]> => {
  return handleJsonResponse(apiFetch("/api/finance/vendors/profiles"), []);
};

export const dbGetCustomerLedger = async (customerId?: string, filters?: { startDate?: string; endDate?: string }): Promise<CustomerLedgerEntry[]> => {
  const query = new URLSearchParams();
  if (customerId) query.append("customerId", customerId);
  if (filters?.startDate) query.append("startDate", filters.startDate);
  if (filters?.endDate) query.append("endDate", filters.endDate);
  return handleJsonResponse(apiFetch(`/api/finance/customers/ledger?${query.toString()}`), []);
};

export const dbGetVendorLedger = async (vendorId?: string, filters?: { startDate?: string; endDate?: string }): Promise<VendorLedgerEntry[]> => {
  const query = new URLSearchParams();
  if (vendorId) query.append("vendorId", vendorId);
  if (filters?.startDate) query.append("startDate", filters.startDate);
  if (filters?.endDate) query.append("endDate", filters.endDate);
  return handleJsonResponse(apiFetch(`/api/finance/vendors/ledger?${query.toString()}`), []);
};

export const dbGetReceivables = async (): Promise<CustomerReceivable[]> => {
  return handleJsonResponse(apiFetch("/api/finance/receivables"), []);
};

export const dbGetPayables = async (): Promise<VendorPayable[]> => {
  return handleJsonResponse(apiFetch("/api/finance/payables"), []);
};

export const dbCreateCustomerPayment = async (data: {
  customerId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNo?: string;
  notes?: string;
  invoiceId?: string; // Opt link to a specific receivable
}): Promise<any> => {
  return handleJsonResponse(apiFetch("/api/finance/customers/payment", {
    method: "POST",
    body: JSON.stringify(data)
  }), null);
};

export const dbCreateVendorFinancePayment = async (data: {
  vendorId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNo?: string;
  notes?: string;
  payableId?: string; // Opt link to specific payable
}): Promise<any> => {
  return handleJsonResponse(apiFetch("/api/finance/vendors/payment", {
    method: "POST",
    body: JSON.stringify(data)
  }), null);
};

export const dbUpdateCustomerCreditLimit = async (customerId: string, creditLimit: number, paymentTerms?: string, accountStatus?: string, gracePeriod?: number): Promise<any> => {
  return handleJsonResponse(apiFetch(`/api/finance/customers/${customerId}/credit`, {
    method: "PUT",
    body: JSON.stringify({ creditLimit, paymentTerms, accountStatus, gracePeriod })
  }), null);
};

export const dbUpdateVendorCreditLimit = async (vendorId: string, creditLimit: number, creditTerms?: string): Promise<any> => {
  return handleJsonResponse(apiFetch(`/api/finance/vendors/${vendorId}/credit`, {
    method: "PUT",
    body: JSON.stringify({ creditLimit, creditTerms })
  }), null);
};

export const dbGetCreditApprovalRequests = async (): Promise<CreditApprovalRequest[]> => {
  return handleJsonResponse(apiFetch("/api/finance/credit-approvals"), []);
};

export const dbCreateCreditApprovalRequest = async (data: { customerId: string; requestedLimit: number; notes?: string }): Promise<CreditApprovalRequest> => {
  return handleJsonResponse(apiFetch("/api/finance/credit-approvals", {
    method: "POST",
    body: JSON.stringify(data)
  }), {} as CreditApprovalRequest);
};

export const dbProcessCreditApprovalRequest = async (id: string, action: "Approve" | "Reject", rejectionReason?: string): Promise<boolean> => {
  try {
    const res = await apiFetch(`/api/finance/credit-approvals/${id}/action`, {
      method: "POST",
      body: JSON.stringify({ action, rejectionReason })
    });
    return res.ok;
  } catch {
    return false;
  }
};

export const dbGetAgingReport = async (): Promise<{
  customersAging: { customerId: string; customerName: string; current: number; pd30: number; pd60: number; pd90: number; pd90plus: number; total: number }[];
  vendorsAging: { vendorId: string; vendorName: string; current: number; pd30: number; pd60: number; pd90: number; pd90plus: number; total: number }[];
}> => {
  return handleJsonResponse(apiFetch("/api/finance/aging-report"), { customersAging: [], vendorsAging: [] });
};



