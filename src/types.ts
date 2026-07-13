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
  status: "Draft" | "Pending Approval" | "Approved" | "Rejected" | "Sent";
  items: string[];
  notes?: string;
  created_at: string;
  updated_at: string;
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
  folder: "Products" | "Hero Images" | "Gallery" | "Logos" | "PDFs" | "Documents" | "Videos";
  url: string;
  size: string;
  type: string;
  created_at: string;
}

export interface UserRole {
  role: "Owner" | "Administrator" | "Manager" | "Sales Executive" | "Content Editor" | "Support Staff";
  permissions: string[]; // e.g. ["cms_edit", "store_manage", "leads_view", "leads_edit", "users_manage"]
}

export interface AppUser {
  id: string;
  username: string;
  email: string;
  role: "Owner" | "Administrator" | "Manager" | "Sales Executive" | "Content Editor" | "Support Staff";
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
  copyrightText?: string;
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
