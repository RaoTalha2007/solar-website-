export interface Product {
  id: string;
  name: string;
  category: "Solar Panels" | "Inverters" | "Batteries" | "Mounting Structures" | "Electrical Accessories" | string;
  price: number; // in PKR
  specs: string; // text description of specs
  image: string; // URL or base64 data
  isDefault?: boolean;
  brand?: string;
  stock?: number;
  status?: "In Stock" | "Low Stock" | "Out of Stock";
  featured?: boolean;
  discount?: number; // percentage
  unit?: string; // pieces, sets, meters, etc.
  sku?: string;
  productCode?: string;
  warranty?: string;
  vendor?: string;
  costPrice?: number;
  tax?: number; // tax rate percentage e.g. 18
  minStock?: number;
  maxStock?: number;
  reorderLevel?: number;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SolarBundle {
  id: string; // '2kw' | '3kw' | '5kw' or custom
  name: string;
  capacity: string;
  price: number; // in PKR
  laborCost: number; // in PKR
  items: string[]; // List of component details
  linkedProducts?: string[]; // IDs of Products linked to this bundle
  transportationCost?: number;
  installationCost?: number;
  discount?: number;
  warrantyYears?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  monthlyBill: number; // in PKR or units
  packageId: string;
  packageName: string;
  timestamp: string;
  quotationNo: string;
  slaCallStatus: "Pending" | "Contacted";
  slaSiteVisitStatus: "Pending" | "Scheduled" | "Completed";
  assignedEmployee?: string;
  status?: "New" | "Contacted" | "Survey Scheduled" | "Quoted" | "Converted" | "Lost";
  notes?: string;
  created_at?: string;
  updated_at?: string;
  // Enterprise Engineering additions
  city?: string;
  propertyType?: "Residential" | "Commercial" | "Industrial" | string;
  electricalConfig?: "Single Phase" | "Three Phase" | string;
  roofType?: string;
  roofSize?: string;
  connectedLoad?: number;
  appliances?: { name: string; quantity: number; load: number }[];
  attachments?: { name: string; url: string; type: string }[];
  customerNotes?: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  companyName?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface BOMItem {
  id: string;
  name: string;
  category: "Panels" | "Inverter" | "Battery" | "Structure" | "Protection" | "Cables" | "Accessories" | "Installation" | "Warranty" | "Other";
  quantity: number;
  price: number;
  cost: number;
  specs: string;
  warranty: string;
  image?: string;
}

export interface QuotationRevision {
  revisionNo: number;
  updatedBy: string;
  updatedAt: string;
  changeSummary: string;
  previousValues: any;
  newValues: any;
  pricingEngine: any;
  bom: BOMItem[];
}

export interface Quotation {
  id: string;
  quotationNo: string;
  leadId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  bundleId: string;
  bundleName: string;
  basePrice: number;
  laborCost: number;
  transportationCost: number;
  installationCost: number;
  discountAmount: number;
  totalPrice: number;
  status: "Draft" | "Under Review" | "Approved" | "Rejected" | "Sent" | "Viewed" | "Accepted" | "Expired" | "Project Created";
  items: string[];
  notes?: string;
  created_at: string;
  updated_at: string;

  // Enterprise additions
  packageCost?: number;
  panelCost?: number;
  inverterCost?: number;
  batteryCost?: number;
  structureCost?: number;
  protectionCost?: number;
  cableCost?: number;
  netMeteringCost?: number;
  engineeringCost?: number;
  additionalEquipmentCost?: number;
  additionalServicesCost?: number;
  taxPercent?: number;
  taxAmount?: number;
  marginPercent?: number;
  marginAmount?: number;
  
  internalCost?: number;
  estimatedProfit?: number;
  profitMarginPercent?: number;
  
  bom?: BOMItem[];
  preparedBy?: {
    name: string;
    designation: string;
    department: string;
    phone: string;
    email: string;
  };
  revisions?: QuotationRevision[];
  currentRevisionNo?: number;

  city?: string;
  propertyType?: string;
  electricalConfig?: string;
  roofType?: string;
  roofSize?: string;
  connectedLoad?: number;
  appliances?: { name: string; quantity: number; load: number }[];
  attachments?: { name: string; url: string; type: string }[];
}

export interface Project {
  id: string;
  quotationId: string;
  quotationNo: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  assignedEngineer: string;
  stage: "Pending" | "Survey" | "Installation" | "Testing" | "Completed";
  startDate?: string;
  completionDate?: string;
  documents: string[]; // urls or filenames
  images: string[]; // urls or filenames
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MediaFile {
  id: string;
  name: string;
  folder: string;
  url: string;
  size: string;
  type: string;
  created_at: string;
  favorite?: boolean;
  usage?: string[];
}

export interface UserRole {
  role: "Owner" | "Administrator" | "Manager" | "Sales Executive" | "Content Editor" | "Support Staff" | "Warehouse" | "Accounts";
  permissions: string[]; // e.g. ["cms_edit", "store_manage", "leads_view", "leads_edit", "users_manage"]
}

export interface AppUser {
  id: string;
  username: string;
  email: string;
  role: "Owner" | "Administrator" | "Manager" | "Sales Executive" | "Content Editor" | "Support Staff" | "Warehouse" | "Accounts";
  suspended: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  action: string; // e.g., "Product Created"
  details: string; // e.g., "Added panel XYZ"
  user: string; // e.g., "Owner (Admin)"
  ipAddress: string;
  timestamp: string;
}

// Brand / CMS Types
export interface BrandSettings {
  logoUrl: string;
  logoName: string;
  heroBgUrl: string;
  heroBgName: string;
  primaryColor?: string; // e.g., "#0f172a"
  accentColor?: string; // e.g., "#f97316"
}

export interface WebsiteSettings {
  companyName: string;
  companySlogan: string;
  faviconUrl: string;
  contactEmail: string;
  contactPhone: string;
  businessHours: string;
  registrationNumber: string;
  taxNumber: string;
  googleMapsLat: string;
  googleMapsLng: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  youtubeUrl: string;
  whatsappUrl: string;
  smtpHost?: string;
  smtpPort?: string;
  smtpUser?: string;
  googleAnalyticsId?: string;
  metaPixelId?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoImageUrl?: string;
  copyrightText?: string;
  
  // Phase 2 Integrations Additions
  smtpPassword?: string;
  smtpSenderName?: string;
  smtpSenderEmail?: string;
  googleSearchConsoleId?: string;
  googleMapsApiKey?: string;
  recaptchaSiteKey?: string;
  recaptchaSecretKey?: string;
  recaptchaVersion?: "v2" | "v3";
  
  // Feature Toggles
  enableSMTP?: boolean;
  enableAnalytics?: boolean;
  enableMetaPixel?: boolean;
  enableGoogleMaps?: boolean;
  enableRecaptcha?: boolean;
  enableWhatsApp?: boolean;
  enableFacebook?: boolean;
  enableInstagram?: boolean;
  enableLinkedin?: boolean;
  enableYoutube?: boolean;
  
  // New tab settings
  whatsappNewTab?: boolean;
  facebookNewTab?: boolean;
  instagramNewTab?: boolean;
  linkedinNewTab?: boolean;
  youtubeNewTab?: boolean;
  
  // WhatsApp Meta Cloud API settings
  whatsappToken?: string;
  whatsappPhoneId?: string;
  whatsappBusinessAccountId?: string;
  whatsappTemplateName?: string;
}

export interface HeroSection {
  heading: string;
  subheading: string;
  bgUrl: string;
  primaryCtaText: string;
  secondaryCtaText: string;
}

export interface NavbarItem {
  id: string;
  label: string;
  targetTab: string;
  order: number;
  dropdownItems?: { label: string; targetTab: string }[];
}

export interface CMSData {
  hero: HeroSection;
  navbarItems: NavbarItem[];
  footer: WebsiteSettings; // Shares database keys
  testimonials: { id: string; name: string; designation: string; feedback: string; rating: number }[];
  services: { id: string; title: string; desc: string; icon: string }[];
  projects: { id: string; title: string; location: string; capacity: string; image: string }[];
  faqs: { id: string; question: string; answer: string }[];
  partners: { id: string; name: string; logoUrl: string }[];
}

// --- WAREHOUSE & STOCK MANAGEMENT ---
export interface Warehouse {
  id: string;
  name: string;
  code: string;
  location: string;
  manager: string;
  capacity: number;
  currentCapacity: number;
  status: "Active" | "Inactive" | "Full" | string;
  created_at: string;
  updated_at: string;
}

export interface WarehouseLocation {
  id: string;
  warehouseId: string;
  rack: string;
  shelf: string;
  bin: string;
  productId?: string;
  qty?: number;
}

export interface StockTransfer {
  id: string;
  transferNo: string;
  productId: string;
  productName: string;
  qty: number;
  sourceWarehouseId: string;
  sourceWarehouseName: string;
  targetWarehouseId: string;
  targetWarehouseName: string;
  requestedBy: string;
  approvedBy?: string;
  status: "Pending Approval" | "Approved" | "Rejected" | "Completed" | string;
  remarks?: string;
  rejectionReason?: string;
  created_at: string;
  updated_at: string;
}

export interface StockAdjustment {
  id: string;
  productId: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  qtyChange: number;
  reason: "Damaged" | "Audit Variance" | "Theft" | "Promotional" | "System Sync" | string;
  operator: string;
  notes?: string;
  created_at: string;
}

export interface WarehouseLog {
  id: string;
  warehouseId: string;
  warehouseName: string;
  action: "Stock Transfer" | "Stock Adjustment" | "Stock Allocation" | "Warehouse Updated" | string;
  details: string;
  user: string;
  timestamp: string;
}

// --- ENTERPRISE PROCUREMENT ERP ---
export interface Supplier {
  id: string;
  name: string;
  category: "Solar Panels" | "Inverters" | "Batteries" | "Mounting Structures" | "Electrical Accessories" | "Cables" | "Services" | string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  status: "Active" | "Inactive" | string;
  rating: number; // 1 to 5 supplier performance rating
  created_at: string;
  updated_at: string;
}

export interface PurchaseOrderItem {
  id: string;
  poId: string;
  productId: string;
  productName: string;
  sku?: string;
  qtyOrdered: number;
  qtyReceived: number;
  unitPrice: number;
  totalCost: number;
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  expectedDeliveryDate: string;
  totalAmount: number;
  taxAmount: number;
  netAmount: number;
  status: "Draft" | "Pending Approval" | "Approved" | "Rejected" | "Ordered" | "Partially Received" | "Fully Received" | "Cancelled" | string;
  requestedBy: string;
  approvedBy?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  items: PurchaseOrderItem[];
}

export interface GRNItem {
  id: string;
  grnId: string;
  productId: string;
  productName: string;
  qtyReceived: number;
  rack?: string;
  shelf?: string;
  bin?: string;
}

export interface GoodsReceiptNote {
  id: string;
  grnNo: string;
  poId: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  receivedDate: string;
  receivedBy: string;
  status: "Completed" | "Pending Putaway" | string;
  notes?: string;
  items: GRNItem[];
  created_at: string;
}

export interface VendorInvoice {
  id: string;
  invoiceNo: string;
  poId: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  invoiceDate: string;
  dueDate: string;
  amount: number;
  status: "Unpaid" | "Partially Paid" | "Paid" | "Overdue" | string;
  attachmentUrl?: string; // Invoice Attachments
  notes?: string;
  created_at: string;
}

export interface VendorPayment {
  id: string;
  paymentNo: string;
  invoiceId: string;
  invoiceNo: string;
  supplierId: string;
  supplierName: string;
  amountPaid: number;
  paymentDate: string;
  paymentMethod: "Bank Transfer" | "Cash" | "Cheque" | "Online" | string;
  referenceNo?: string;
  notes?: string;
  created_at: string;
}

// --- ADVANCED INVENTORY OPERATIONS (PHASE 5) ---
export interface StockReservation {
  id: string;
  productId: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  qty: number;
  reservedFor: string;
  status: "Active" | "Fulfilled" | "Cancelled";
  operator: string;
  notes?: string;
  created_at: string;
  expires_at: string;
}

export interface StockLedgerEntry {
  id: string;
  txNo: string;
  productId: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  type: "Stock In" | "Stock Out" | "Transfer In" | "Transfer Out" | "Adjustment Increase" | "Adjustment Decrease" | "Allocation" | "Fulfillment";
  qty: number;
  costPrice: number;
  batchNo?: string;
  serialNo?: string;
  barcode?: string;
  qrCode?: string;
  expiryDate?: string;
  referenceNo?: string;
  operator: string;
  created_at: string;
}

export interface ReorderRule {
  id: string;
  productId: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  minStock: number;
  reorderLevel: number;
  maxStock: number;
  isActive: boolean;
}

export interface ValuationSummary {
  productId: string;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  fifoValue: number;
  lifoValue: number;
  avgValue: number;
  unitCostAvg: number;
}

// --- ENTERPRISE FINANCE ERP TYPES ---
export interface Account {
  id: string;
  code: string;
  name: string;
  type: "Asset" | "Liability" | "Equity" | "Revenue" | "Expense";
  group: string; // e.g. 'Cash & Bank', 'Accounts Receivable', 'Current Liabilities', 'Direct Revenues'
  parentId?: string; // For sub-accounts
  status: "Active" | "Archived";
  description: string;
  balance: number; // calculated balance
  created_at: string;
  updated_at: string;
}

export interface JournalLine {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  type: "Debit" | "Credit";
  amount: number;
  description?: string;
}

export interface JournalEntry {
  id: string;
  entryNo: string;
  date: string;
  reference: string; // e.g. "INV-102", "PAY-003", "EXP-091"
  description: string;
  status: "Draft" | "Posted";
  created_by: string;
  approved_by?: string;
  lines: JournalLine[];
  created_at: string;
}

export interface Expense {
  id: string;
  expenseNo: string;
  date: string;
  accountId: string; // Account debited (Rent, Utilities, etc.)
  accountCode: string;
  accountName: string;
  paymentAccountId: string; // Cash or Bank credited
  paymentAccountCode: string;
  paymentAccountName: string;
  category: string;
  amount: number; // before tax
  taxAmount: number; // GST/VAT
  totalAmount: number;
  paymentMethod: "Bank Transfer" | "Cash" | "Cheque" | "Online" | string;
  referenceNo?: string;
  status: "Paid" | "Pending";
  notes?: string;
  created_by: string;
  created_at: string;
}

export interface FinanceDashboardSummary {
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  revenue: number;
  expenses: number;
  netProfit: number;
  cashBalance: number;
  pendingPayments: number;
  pendingReceivables: number;
}

// --- CUSTOMER & VENDOR FINANCIAL MANAGEMENT (EPIC 6 PHASE 3) ---

export interface CustomerFinanceProfile {
  id: string;
  customerId: string; // Links to Lead (CRM converted clients)
  customerName: string;
  email?: string;
  phone?: string;
  outstandingBalance: number;
  creditLimit: number;
  availableCredit: number;
  paymentTerms: string; // e.g. "Net 30"
  gracePeriod: number; // grace period in days
  accountStatus: "Active" | "Credit Hold" | "Suspended";
  creditStatus?: string;
  totalSales: number;
  totalPayments: number;
  totalOutstanding: number;
  lastPaymentDate?: string;
  lastInvoiceDate?: string;
  lastInvoiceAmount?: number;
  financialNotes?: string;
  created_at: string;
  updated_at: string;
}

export interface VendorFinanceProfile {
  id: string;
  vendorId: string; // Links to Supplier (Procurement)
  vendorName: string;
  email?: string;
  phone?: string;
  outstandingBalance: number;
  creditLimit: number; // Supplier's limit on us
  creditTerms: string; // e.g. "Net 45"
  totalPurchases: number;
  paymentsMade: number;
  pendingBills: number;
  vendorRating: number;
  rating?: number;
  financialNotes?: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerLedgerEntry {
  id: string;
  customerId: string;
  date: string;
  type: "Opening Balance" | "Invoice" | "Payment" | "Adjustment";
  referenceNo: string;
  description: string;
  debit: number; // increases AR (Outstanding balance increases)
  credit: number; // decreases AR (Payment received)
  runningBalance: number;
  status: "Pending" | "Cleared" | "Void";
  created_at: string;
}

export interface VendorLedgerEntry {
  id: string;
  vendorId: string;
  date: string;
  type: "Opening Balance" | "Purchase Bill" | "Payment" | "Adjustment";
  referenceNo: string;
  description: string;
  debit: number; // decreases AP (Payment made)
  credit: number; // increases AP (Bill received)
  runningBalance: number;
  status: "Pending" | "Cleared" | "Void";
  created_at: string;
}

export interface CustomerReceivable {
  id: string;
  customerId: string;
  customerName: string;
  invoiceNo: string;
  quotationNo?: string;
  date: string;
  dueDate: string;
  amount: number;
  totalAmount?: number;
  paidAmount: number;
  balance: number;
  balanceDue?: number;
  status: "Paid" | "Partially Paid" | "Unpaid" | "Overdue";
  collectionStatus: "Regular" | "Follow-up Sent" | "Grace Period" | "Collection Agency" | "Written Off";
  created_at: string;
}

export interface VendorPayable {
  id: string;
  vendorId: string;
  vendorName: string;
  poNo?: string;
  billNo: string;
  payableNo?: string;
  date: string;
  dueDate: string;
  amount: number;
  totalAmount?: number;
  paidAmount: number;
  balance: number;
  balanceDue?: number;
  status: "Paid" | "Partially Paid" | "Unpaid" | "Overdue";
  paymentScheduleDate?: string;
  created_at: string;
}

export interface CreditApprovalRequest {
  id: string;
  customerId: string;
  customerName: string;
  requestedLimit: number;
  currentLimit: number;
  requestedBy: string;
  status: "Pending" | "Approved" | "Rejected";
  approvedBy?: string;
  rejectionReason?: string;
  notes?: string;
  created_at: string;
  requestDate?: string;
}

// --- ENTERPRISE HRMS PLATFORM TYPES ---

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joinedDate: string;
  status: "Active" | "On Leave" | "Suspended" | "Offboarded";
  salary: number; // monthly basic salary in PKR
  allowances: number;
  deductions: number;
  bonuses: number;
  bankName: string;
  bankAccount: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  skills: string[];
  certifications: string[];
  education: string;
  experience: string;
  documents: { name: string; url: string; category: string }[];
  exitDate?: string;
  exitReason?: string;
  clearanceStatus?: boolean;
}

export interface Attendance {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  checkIn?: string; // HH:MM
  checkOut?: string; // HH:MM
  status: "Present" | "Absent" | "Late" | "Leave";
  lateArrival: boolean;
  overtimeHours: number;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: "Annual" | "Casual" | "Sick" | "Maternity" | "Unpaid";
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  approvedBy?: string;
  created_at: string;
}

export interface Applicant {
  id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  stage: "Applied" | "Screening" | "Interviewing" | "Offered" | "Rejected" | "Hired";
  evaluationRating: number; // 1-5 stars
  resumeName?: string;
  salaryExpectation: number; // in PKR
  offerLetterSent?: boolean;
  notes?: string;
  created_at: string;
}

export interface PayrollPeriod {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string; // e.g. "2026-07"
  basicSalary: number;
  allowances: number;
  deductions: number;
  bonuses: number;
  netSalary: number;
  status: "Draft" | "Approved" | "Paid";
  paidDate?: string;
  created_at: string;
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  employeeName: string;
  reviewerId: string;
  reviewerName: string;
  period: string; // e.g. "Q1 2026"
  goals: string[];
  kpis: { kpi: string; rating: number }[];
  rating: number; // average rating 1-5
  managerComments: string;
  promotionRecommended: boolean;
  status: "Draft" | "Completed";
  created_at: string;
}

export interface TrainingCourse {
  id: string;
  courseName: string;
  description: string;
  trainers: string;
  startDate: string;
  endDate: string;
  attendees: string[]; // array of employee IDs
  status: "Upcoming" | "Active" | "Completed";
  created_at: string;
}

export interface HRAsset {
  id: string;
  name: string;
  type: "Laptop" | "Vehicle" | "Tool" | "Office Accessories";
  serialNo: string;
  value: number; // in PKR
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  assignedDate?: string;
  returnedDate?: string;
  condition: "New" | "Good" | "Fair" | "Damaged";
  notes?: string;
}

export interface CommunicationTemplate {
  id: string;
  name: string;
  type: "email" | "whatsapp" | "sms";
  subject?: string;
  body: string;
  variables: string[];
  created_at: string;
}

export interface WorkflowCondition {
  field: string;
  operator: "equals" | "contains" | "greater_than" | "less_than";
  value: string;
}

export interface WorkflowAction {
  id: string;
  type: "email" | "whatsapp" | "sms" | "assign" | "log";
  templateId?: string;
  recipient?: string;
  subject?: string;
  body?: string;
  details?: any; // for assignment or logs
}

export interface Workflow {
  id: string;
  name: string;
  trigger: string; // e.g. "lead_created", "quotation_approved", "payment_received", "inventory_low", "ticket_created", "leave_approved"
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  active: boolean;
  created_at: string;
}

export interface CommunicationQueueItem {
  id: string;
  type: "email" | "whatsapp" | "sms";
  recipient: string;
  subject?: string;
  body: string;
  status: "pending" | "processing" | "completed" | "failed";
  attempts: number;
  maxAttempts: number;
  error?: string;
  scheduledFor: string;
  created_at: string;
}

export interface CommunicationLog {
  id: string;
  type: "email" | "whatsapp" | "sms";
  recipient: string;
  subject?: string;
  body: string;
  status: "sent" | "delivered" | "failed" | "bounced" | "retrying";
  provider: string; // e.g. "Nodemailer", "Meta WhatsApp API", "Simulated"
  error?: string;
  timestamp: string;
  latency?: number;
}

export interface SchedulerJob {
  id: string;
  name: string;
  type: "daily" | "weekly" | "monthly";
  lastRun?: string;
  nextRun: string;
  active: boolean;
  description: string;
}


