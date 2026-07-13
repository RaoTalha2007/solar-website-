import { createClient } from "@supabase/supabase-js";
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
  CMSData
} from "../types";

// Check for user-configured credentials in environment or local storage
const getSupabaseConfig = () => {
  const localStorageUrl = typeof window !== 'undefined' ? localStorage.getItem("BSEC_SUPABASE_URL") : null;
  const localStorageKey = typeof window !== 'undefined' ? localStorage.getItem("BSEC_SUPABASE_ANON_KEY") : null;

  // Use Vite environment variables if present, otherwise fallback to localStorage input
  const url = (import.meta as any).env?.VITE_SUPABASE_URL || localStorageUrl || "";
  const key = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || localStorageKey || "";

  return { url, key, isConfigured: !!(url && key) };
};

export const getSupabaseClient = () => {
  const { url, key, isConfigured } = getSupabaseConfig();
  if (isConfigured) {
    try {
      return createClient(url, key);
    } catch (e) {
      console.error("Failed to initialize real Supabase client:", e);
    }
  }
  return null;
};

// --- DEFAULT SEED DATA ---
const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    name: "Longi Hi-MO 6 Explorer 580W",
    category: "Solar Panels",
    price: 32000,
    specs: "Tier-1 A-Grade Mono PERC Panel, 22.5% Efficiency, 12-Year Material Warranty, 25-Year Linear Power Warranty.",
    image: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=400&auto=format&fit=crop&q=60",
    isDefault: true,
    brand: "Longi",
    stock: 120,
    status: "In Stock",
    featured: true
  },
  {
    id: "prod-2",
    name: "Jinko Tiger Neo N-type 620W",
    category: "Solar Panels",
    price: 36500,
    specs: "N-Type Bifacial Panel, 22.8% Efficiency, Low Light Performance Optimization, 15-Year Product Warranty.",
    image: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&auto=format&fit=crop&q=60",
    isDefault: true,
    brand: "Jinko Solar",
    stock: 85,
    status: "In Stock",
    featured: true
  },
  {
    id: "prod-3",
    name: "Crown Micro 3kW Hybrid Inverter",
    category: "Inverters",
    price: 115000,
    specs: "Pure Sine Wave, 3000W output, Built-in MPPT Tracker (80A), Battery independence feature, LCD Configurable display.",
    image: "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=400&auto=format&fit=crop&q=60",
    isDefault: true,
    brand: "Crown Micro",
    stock: 22,
    status: "In Stock"
  },
  {
    id: "prod-4",
    name: "Fixon 5kW Smart Inverter LV",
    category: "Inverters",
    price: 175000,
    specs: "5000W continuous output, Dual MPPT inputs, Wi-Fi remote monitoring, compatible with lithium and tubular batteries.",
    image: "https://images.unsplash.com/photo-1590393961159-fdf2c45e5cf6?w=400&auto=format&fit=crop&q=60",
    isDefault: true,
    brand: "Fixon",
    stock: 15,
    status: "In Stock",
    featured: true
  },
  {
    id: "prod-5",
    name: "Fixon 2.5kWh 100Ah Lithium Battery",
    category: "Batteries",
    price: 185000,
    specs: "LiFePO4 Chemistry, 100Ah capacity, 24V Low Voltage system, 4000+ Cycles, Smart BMS monitoring, 5-Year warranty.",
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?w=400&auto=format&fit=crop&q=60",
    isDefault: true,
    brand: "Fixon",
    stock: 14,
    status: "Low Stock",
    featured: true
  },
  {
    id: "prod-6",
    name: "Phoenix TX-1800 Tubular Battery",
    category: "Batteries",
    price: 48000,
    specs: "Lead Acid Deep Cycle Tubular Battery, 185Ah, optimized for frequent power outages, 1-Year replacement warranty.",
    image: "https://images.unsplash.com/photo-1558441719-ff34b0524a24?w=400&auto=format&fit=crop&q=60",
    isDefault: true,
    brand: "Phoenix",
    stock: 50,
    status: "In Stock"
  }
];

const DEFAULT_BUNDLES: SolarBundle[] = [
  {
    id: "2kw",
    name: "2kW Starter Hybrid Package",
    capacity: "2kW",
    price: 280000,
    laborCost: 25000,
    transportationCost: 8000,
    installationCost: 15000,
    discount: 5000,
    warrantyYears: 5,
    items: [
      "3x Longi 580W Tier-1 A-Grade Solar Panels (5-Year brand warranty)",
      "1x Crown/Itel/Fixon 2kW Inverter Single Phase",
      "1x Galvanized Steel L2 Mounting Structure",
      "1x Balance of System (DC/AC Cabling, Breakers, SPD, Fuse, DB Box)",
      "1x Phoenix TX-1800 Deep Cycle Tubular Battery",
      "Professional Engineering Installation & Commissioning"
    ],
    linkedProducts: ["prod-1", "prod-3", "prod-6"]
  },
  {
    id: "3kw",
    name: "3kW Smart Hybrid Package",
    capacity: "3kW",
    price: 390000,
    laborCost: 35000,
    transportationCost: 10000,
    installationCost: 20000,
    discount: 8000,
    warrantyYears: 10,
    items: [
      "6x Longi, Jinko or Eqv (620W-750W Tier-1 A-Grade with 5-Year brand warranty)",
      "1x Crown/Itel/Fixon 3kW Inverter Lv Single Phase",
      "3x Structure L2 Stand",
      "1x Balance of System (Cables, AC/DC Breakers, Boxes, SPD, Fuse)",
      "1x Battery Lithium (Krinex, Fixon, Itel) 2.5Kwh 100AH Lv",
      "Engineering Installation & Transportation"
    ],
    linkedProducts: ["prod-2", "prod-3", "prod-5"]
  },
  {
    id: "5kw",
    name: "5kW Professional Hybrid Package",
    capacity: "5kW",
    price: 590000,
    laborCost: 45000,
    transportationCost: 12000,
    installationCost: 25000,
    discount: 15000,
    warrantyYears: 15,
    items: [
      "8x Longi/Jinko 580W+ Tier-1 A-Grade High Efficiency Panels",
      "1x Fixon/Crown 5kW Hybrid Smart Inverter",
      "4x Heavy Duty Galvanized Steel L2/L3 Structures",
      "1x Premium Balance of System (Krone cables, breakers, box, lightning protection)",
      "2x Battery Lithium 2.5Kwh or High-Capacity Tubular Banks",
      "Engineering Installation, Net Metering support & Transportation"
    ],
    linkedProducts: ["prod-1", "prod-4", "prod-5"]
  }
];

const DEFAULT_LEADS: Lead[] = [
  {
    id: "lead-1",
    name: "Zafar Iqbal",
    email: "zafar.iqbal@example.com",
    phone: "03001234567",
    address: "House 45-B, Phase 5, DHA, Karachi",
    monthlyBill: 45000,
    packageId: "3kw",
    packageName: "3kW Smart Hybrid Package",
    timestamp: "2026-07-11T12:30:00Z",
    quotationNo: "BSEC-102",
    slaCallStatus: "Contacted",
    slaSiteVisitStatus: "Scheduled",
    assignedEmployee: "Nabeel Qureshi",
    status: "Survey Scheduled",
    notes: "Customer wants structural modification on roof."
  },
  {
    id: "lead-2",
    name: "Ayesha Khan",
    email: "ayesha.k@example.com",
    phone: "03219876543",
    address: "Apartment 402, Block 4, Gulshan-e-Iqbal, Karachi",
    monthlyBill: 25000,
    packageId: "2kw",
    packageName: "2kW Starter Hybrid Package",
    timestamp: "2026-07-11T16:15:00Z",
    quotationNo: "BSEC-103",
    slaCallStatus: "Pending",
    slaSiteVisitStatus: "Pending",
    assignedEmployee: "Areeba Jamil",
    status: "New",
    notes: "Requires quick installment options"
  }
];

const DEFAULT_BRAND: BrandSettings = {
  logoUrl: "", // blank defaults to custom rendering in Navbar
  logoName: "Bsecure",
  heroBgUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80",
  heroBgName: "Beautiful Solar Farm Background",
  primaryColor: "#0f172a", // Slate-900 / Navy
  accentColor: "#f97316" // Orange-500
};

const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  companyName: "Bsecure Engineering",
  companySlogan: "Secure, Smart, Sustainable Renewable Energy Systems",
  faviconUrl: "",
  contactEmail: "info@bsecure.com.pk",
  contactPhone: "+92 370 0349043",
  businessHours: "Mon - Sat: 9:00 AM - 6:00 PM",
  registrationNumber: "SEC-908124-B",
  taxNumber: "NTN-5901234-9",
  googleMapsLat: "24.8607",
  googleMapsLng: "67.0011",
  facebookUrl: "https://facebook.com/bsecure.engineering",
  instagramUrl: "https://instagram.com/bsecure.engineering",
  linkedinUrl: "https://linkedin.com/company/bsecure-engineering",
  youtubeUrl: "https://youtube.com/c/bsecure.engineering",
  whatsappUrl: "https://wa.me/923700349043",
  smtpHost: "mail.smtp2go.com",
  smtpPort: "2525",
  smtpUser: "outbound@bsecure.com.pk",
  googleAnalyticsId: "G-908123-X",
  metaPixelId: "PX-89021-P",
  seoTitle: "Bsecure Engineering | Premium Solar Solutions in Karachi",
  seoDescription: "Bsecure Engineering provides the highest grade solar panel installations, industrial-grade lithium backup storage, and net metering automation across Karachi with solid 24-hour SLAs.",
  copyrightText: "© 2026 BSECURE ENGINEERING PRIVATE LTD. All rights reserved."
};

const DEFAULT_HERO: HeroSection = {
  heading: "Industrial Grade Solar Infrastructure for Karachi",
  subheading: "Bsecure Engineering equips homes and commercial buildings with smart hybrid systems, tier-1 panels, and lithium storage solutions. Backed by a strict 1-Hour Call Response & 24-Hour Site Survey SLA.",
  bgUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80",
  primaryCtaText: "Calculate Sizing & Price",
  secondaryCtaText: "Browse Shop Inventory"
};

const DEFAULT_NAVBAR: NavbarItem[] = [
  { id: "nav-1", label: "Home", targetTab: "home", order: 1 },
  { id: "nav-2", label: "About Us", targetTab: "about", order: 2 },
  { id: "nav-3", label: "Services", targetTab: "services", order: 3 },
  { id: "nav-4", label: "Solar Packages", targetTab: "packages", order: 4 },
  { id: "nav-5", label: "Shop Inventory", targetTab: "shop", order: 5 },
  { id: "nav-6", label: "Our Projects", targetTab: "projects", order: 6 },
  { id: "nav-7", label: "Media Gallery", targetTab: "gallery", order: 7 },
  { id: "nav-8", label: "Resource Blog", targetTab: "blog", order: 8 },
  { id: "nav-9", label: "FAQs Portal", targetTab: "faqs", order: 9 },
  { id: "nav-10", label: "Contact Us", targetTab: "contact", order: 10 }
];

const DEFAULT_TESTIMONIALS = [
  { id: "t-1", name: "Haris Mahmood", designation: "Factory Owner, Korangi", feedback: "Bsecure installed our 50kW industrial net-metered solar plant. The payback has been exactly as projected and their support staff responds within minutes.", rating: 5 },
  { id: "t-2", name: "Dr. Samina Alvi", designation: "Residential Client, DHA", feedback: "We selected Bsecure's 5kW Hybrid Lithium package. Our load shedding concerns are completely resolved. Exceptional clean installation craftsmanship.", rating: 5 },
  { id: "t-3", name: "Amanullah Siddiqui", designation: "Commercial Complex Manager", feedback: "Highly professional team of PEC licensed engineers. The Galvanized mounting stands are built to withstand high coastal winds. Highly recommended.", rating: 5 }
];

const DEFAULT_SERVICES = [
  { id: "s-1", title: "Residential Hybrid Solar", desc: "Intelligent hybrid solar packages pairing high performance Tier-1 panels with fast-charging deep tubular or smart Lithium banks to bypass load shedding.", icon: "Home" },
  { id: "s-2", title: "Commercial On-Grid Plants", desc: "Maximize your commercial real estate value with industrial-grade high-voltage solar configurations optimized for massive utility savings.", icon: "Building" },
  { id: "s-3", title: "KE Net Metering Audit", desc: "End-to-end management of your net metering request with KE, including structural testing, dual-directional meter installation, and approval.", icon: "Cpu" },
  { id: "s-4", title: "Preventive SLA Maintenance", desc: "Scheduled visual audits, panel power optimization washing, and remote battery health telemetry tracking backed by a certified engineer team.", icon: "ShieldCheck" }
];

const DEFAULT_CMS_PROJECTS = [
  { id: "proj-1", title: "45kW On-Grid Textile Plant", location: "SITE Industrial Area, Karachi", capacity: "45kW", image: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=600&auto=format&fit=crop&q=80" },
  { id: "proj-2", title: "15kW Hybrid Luxury Villa", location: "DHA Phase 6, Karachi", capacity: "15kW", image: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=600&auto=format&fit=crop&q=80" },
  { id: "proj-3", title: "10kW Hybrid Corporate HQ", location: "Shahrah-e-Faisal, Karachi", capacity: "10kW", image: "https://images.unsplash.com/photo-1590393961159-fdf2c45e5cf6?w=600&auto=format&fit=crop&q=80" }
];

const DEFAULT_FAQS = [
  { id: "f-1", question: "How long does the KE Net Metering approval process take?", answer: "Typically, the end-to-end net metering pipeline with K-Electric (KE) takes 4 to 6 weeks. Bsecure Engineering's dedicated liaison handles all document filings, physical testing, and meter provisioning." },
  { id: "f-2", question: "What is the warranty period for the solar panels and hybrid inverters?", answer: "Our Tier-1 panels (Longi/Jinko) come with a 12-Year product warranty and a 25-Year linear performance warranty. Inverters generally include a 5-Year brand warranty, while Lithium batteries offer a 5 to 10-Year warranty." },
  { id: "f-3", question: "What is the difference between On-Grid, Off-Grid, and Hybrid systems?", answer: "On-grid solar feeds excess power to the utility grid via net metering (no batteries). Off-grid is fully self-contained (requires batteries, no grid connection). Hybrid solar combines both, keeping you powered during load-shedding while feeding surplus to the grid." },
  { id: "f-4", question: "Do you manufacture the galvanized steel mounting structures locally?", answer: "Yes. All Bsecure mounting stands are custom manufactured locally using high-grade 12-Gauge hot-dipped galvanized steel, specifically engineered to withstand coastal Karachi wind-shear of up to 130 km/h." }
];

const DEFAULT_PARTNERS = [
  { id: "p-1", name: "Longi Solar", logoUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=100&auto=format&fit=crop&q=60" },
  { id: "p-2", name: "Jinko Solar", logoUrl: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=100&auto=format&fit=crop&q=60" },
  { id: "p-3", name: "Crown Micro", logoUrl: "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=100&auto=format&fit=crop&q=60" },
  { id: "p-4", name: "Fixon", logoUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=100&auto=format&fit=crop&q=60" }
];

const DEFAULT_MEDIA: MediaFile[] = [
  { id: "m-1", name: "longi_panel_photo.jpg", folder: "Products", url: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=800&auto=format&fit=crop&q=80", size: "245 KB", type: "image/jpeg", created_at: "2026-07-11T12:00:00Z" },
  { id: "m-2", name: "hero_banner_solar.jpg", folder: "Hero Images", url: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80", size: "1.2 MB", type: "image/jpeg", created_at: "2026-07-11T12:01:00Z" },
  { id: "m-3", name: "bsecure_brochure_2026.pdf", folder: "PDFs", url: "#", size: "3.4 MB", type: "application/pdf", created_at: "2026-07-11T12:02:00Z" },
  { id: "m-4", name: "client_site_villa.jpg", folder: "Gallery", url: "https://images.unsplash.com/photo-1590393961159-fdf2c45e5cf6?w=800&auto=format&fit=crop&q=80", size: "410 KB", type: "image/jpeg", created_at: "2026-07-11T12:03:00Z" }
];

const DEFAULT_USERS: AppUser[] = [
  { id: "usr-1", username: "owner", email: "owner@bsecure.com", role: "Owner", suspended: false, created_at: "2026-07-11T10:00:00Z" },
  { id: "usr-2", username: "admin", email: "admin@bsecure.com", role: "Administrator", suspended: false, created_at: "2026-07-11T10:05:00Z" },
  { id: "usr-3", username: "nabeel", email: "nabeel@bsecure.com", role: "Sales Executive", suspended: false, created_at: "2026-07-11T11:00:00Z" },
  { id: "usr-4", username: "farhan", email: "farhan@bsecure.com", role: "Content Editor", suspended: false, created_at: "2026-07-11T11:15:00Z" }
];

const DEFAULT_QUOTATIONS: Quotation[] = [
  {
    id: "q-1",
    quotationNo: "BSEC-102",
    leadId: "lead-1",
    customerName: "Zafar Iqbal",
    customerEmail: "zafar.iqbal@example.com",
    customerPhone: "03001234567",
    customerAddress: "House 45-B, Phase 5, DHA, Karachi",
    bundleId: "3kw",
    bundleName: "3kW Smart Hybrid Package",
    basePrice: 390000,
    laborCost: 35000,
    transportationCost: 10000,
    installationCost: 20000,
    discountAmount: 8000,
    totalPrice: 447000,
    status: "Approved",
    items: [
      "6x Longi, Jinko or Eqv (620W-750W Tier-1 A-Grade with 5-Year brand warranty)",
      "1x Crown/Itel/Fixon 3kW Inverter Lv Single Phase",
      "3x Structure L2 Stand",
      "1x Balance of System (Cables, AC/DC Breakers, Boxes, SPD, Fuse)",
      "1x Battery Lithium (Krinex, Fixon, Itel) 2.5Kwh 100AH Lv",
      "Engineering Installation & Transportation"
    ],
    notes: "Requires raised concrete pillars on roof.",
    created_at: "2026-07-11T12:35:00Z",
    updated_at: "2026-07-11T12:40:00Z"
  }
];

const DEFAULT_PROJECTS: Project[] = [
  {
    id: "proj-deploy-1",
    quotationId: "q-1",
    quotationNo: "BSEC-102",
    customerName: "Zafar Iqbal",
    customerPhone: "03001234567",
    customerAddress: "House 45-B, Phase 5, DHA, Karachi",
    assignedEngineer: "Engr. Tahir Shah",
    stage: "Survey",
    startDate: "2026-07-12",
    documents: ["site_plan_zafar.pdf"],
    images: ["roof_space_survey.jpg"],
    notes: "Site physical load profile analyzed. Structure fabrication scheduled for Tuesday.",
    created_at: "2026-07-11T12:45:00Z",
    updated_at: "2026-07-11T13:00:00Z"
  }
];

const DEFAULT_ACTIVITY_LOGS: ActivityLog[] = [
  { id: "log-1", action: "System Seeded", details: "Enterprise DB structures initialized and default content loaded.", user: "System Engine", ipAddress: "127.0.0.1", timestamp: "2026-07-11T10:00:00Z" },
  { id: "log-2", action: "Owner Configured", details: "Owner security master login provisioned.", user: "Owner", ipAddress: "192.168.1.102", timestamp: "2026-07-11T10:01:00Z" }
];

// --- INITIALIZE STORAGE ENGINE ---
export const initializeDatabase = () => {
  if (typeof window === "undefined") return;
  
  if (!localStorage.getItem("bsec_products")) {
    localStorage.setItem("bsec_products", JSON.stringify(DEFAULT_PRODUCTS));
  }
  if (!localStorage.getItem("bsec_bundles")) {
    localStorage.setItem("bsec_bundles", JSON.stringify(DEFAULT_BUNDLES));
  }
  if (!localStorage.getItem("bsec_leads")) {
    localStorage.setItem("bsec_leads", JSON.stringify(DEFAULT_LEADS));
  }
  if (!localStorage.getItem("bsec_brand")) {
    localStorage.setItem("bsec_brand", JSON.stringify(DEFAULT_BRAND));
  }
  if (!localStorage.getItem("bsec_website_settings")) {
    localStorage.setItem("bsec_website_settings", JSON.stringify(DEFAULT_WEBSITE_SETTINGS));
  }
  if (!localStorage.getItem("bsec_hero")) {
    localStorage.setItem("bsec_hero", JSON.stringify(DEFAULT_HERO));
  }
  if (!localStorage.getItem("bsec_navbar")) {
    localStorage.setItem("bsec_navbar", JSON.stringify(DEFAULT_NAVBAR));
  }
  if (!localStorage.getItem("bsec_testimonials")) {
    localStorage.setItem("bsec_testimonials", JSON.stringify(DEFAULT_TESTIMONIALS));
  }
  if (!localStorage.getItem("bsec_services")) {
    localStorage.setItem("bsec_services", JSON.stringify(DEFAULT_SERVICES));
  }
  if (!localStorage.getItem("bsec_cms_projects")) {
    localStorage.setItem("bsec_cms_projects", JSON.stringify(DEFAULT_CMS_PROJECTS));
  }
  if (!localStorage.getItem("bsec_faqs")) {
    localStorage.setItem("bsec_faqs", JSON.stringify(DEFAULT_FAQS));
  }
  if (!localStorage.getItem("bsec_partners")) {
    localStorage.setItem("bsec_partners", JSON.stringify(DEFAULT_PARTNERS));
  }
  if (!localStorage.getItem("bsec_media")) {
    localStorage.setItem("bsec_media", JSON.stringify(DEFAULT_MEDIA));
  }
  if (!localStorage.getItem("bsec_users")) {
    localStorage.setItem("bsec_users", JSON.stringify(DEFAULT_USERS));
  }
  if (!localStorage.getItem("bsec_quotations")) {
    localStorage.setItem("bsec_quotations", JSON.stringify(DEFAULT_QUOTATIONS));
  }
  if (!localStorage.getItem("bsec_projects")) {
    localStorage.setItem("bsec_projects", JSON.stringify(DEFAULT_PROJECTS));
  }
  if (!localStorage.getItem("bsec_activity_logs")) {
    localStorage.setItem("bsec_activity_logs", JSON.stringify(DEFAULT_ACTIVITY_LOGS));
  }
};

// Auto boot database
initializeDatabase();

// --- AUDIT LOGGER HELPERS ---
export const addAuditLog = (action: string, details: string, user = "Active Admin") => {
  if (typeof window === "undefined") return;
  const logs = JSON.parse(localStorage.getItem("bsec_activity_logs") || "[]") as ActivityLog[];
  const newLog: ActivityLog = {
    id: "log-" + Date.now(),
    action,
    details,
    user,
    ipAddress: "110.39.12.189 (Karachi)",
    timestamp: new Date().toISOString()
  };
  logs.unshift(newLog);
  localStorage.setItem("bsec_activity_logs", JSON.stringify(logs));
};

// --- DATABASE ACCESS APIs ---

// 1. Products CRUD
export const dbGetProducts = async (): Promise<Product[]> => {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase.from("products").select("*").order("id");
      if (!error && data && data.length > 0) return data;
    } catch (e) {
      console.warn("Supabase products error, reading from local:", e);
    }
  }
  return JSON.parse(localStorage.getItem("bsec_products") || "[]");
};

export const dbSaveProduct = async (product: Product): Promise<Product> => {
  const supabase = getSupabaseClient();
  const savedProduct = { ...product, updated_at: new Date().toISOString() };
  if (!savedProduct.created_at) savedProduct.created_at = new Date().toISOString();
  
  const products = JSON.parse(localStorage.getItem("bsec_products") || "[]") as Product[];
  const index = products.findIndex(p => p.id === product.id);
  if (index >= 0) {
    products[index] = savedProduct;
    addAuditLog("Product Updated", `Updated specifications and pricing for: ${product.name}`);
  } else {
    products.push(savedProduct);
    addAuditLog("Product Created", `Created storefront stock record: ${product.name}`);
  }
  localStorage.setItem("bsec_products", JSON.stringify(products));

  if (supabase) {
    try {
      const { data, error } = await supabase.from("products").upsert(savedProduct).select().single();
      if (!error && data) return data;
    } catch (e) {
      console.error("Failed to upsert product in Supabase:", e);
    }
  }
  return savedProduct;
};

export const dbDeleteProduct = async (id: string): Promise<boolean> => {
  const supabase = getSupabaseClient();
  const products = JSON.parse(localStorage.getItem("bsec_products") || "[]") as Product[];
  const found = products.find(p => p.id === id);
  const filtered = products.filter(p => p.id !== id);
  localStorage.setItem("bsec_products", JSON.stringify(filtered));
  if (found) {
    addAuditLog("Product Deleted", `Removed inventory record: ${found.name}`);
  }

  if (supabase) {
    try {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    } catch (e) {
      console.error("Failed to delete product from Supabase:", e);
      return false;
    }
  }
  return true;
};

// 2. Bundles (Solar Packages) CRUD
export const dbGetBundles = async (): Promise<SolarBundle[]> => {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase.from("bundles").select("*").order("id");
      if (!error && data && data.length > 0) return data;
    } catch (e) {
      console.warn("Supabase bundles error, reading from local:", e);
    }
  }
  return JSON.parse(localStorage.getItem("bsec_bundles") || "[]");
};

export const dbSaveBundle = async (bundle: SolarBundle): Promise<SolarBundle> => {
  const supabase = getSupabaseClient();
  const savedBundle = { ...bundle, updated_at: new Date().toISOString() };
  if (!savedBundle.created_at) savedBundle.created_at = new Date().toISOString();
  
  const bundles = JSON.parse(localStorage.getItem("bsec_bundles") || "[]") as SolarBundle[];
  const index = bundles.findIndex(b => b.id === bundle.id);
  if (index >= 0) {
    bundles[index] = savedBundle;
    addAuditLog("Package Updated", `Configured price and BOM for Solar Package: ${bundle.name}`);
  } else {
    bundles.push(savedBundle);
    addAuditLog("Package Created", `Designed new Solar Package tier: ${bundle.name}`);
  }
  localStorage.setItem("bsec_bundles", JSON.stringify(bundles));

  if (supabase) {
    try {
      const { data, error } = await supabase.from("bundles").upsert(savedBundle).select().single();
      if (!error && data) return data;
    } catch (e) {
      console.error("Failed to save bundle in Supabase:", e);
    }
  }
  return savedBundle;
};

export const dbDeleteBundle = async (id: string): Promise<boolean> => {
  const supabase = getSupabaseClient();
  const bundles = JSON.parse(localStorage.getItem("bsec_bundles") || "[]") as SolarBundle[];
  const found = bundles.find(b => b.id === id);
  const filtered = bundles.filter(b => b.id !== id);
  localStorage.setItem("bsec_bundles", JSON.stringify(filtered));
  if (found) {
    addAuditLog("Package Deleted", `Removed package bundle: ${found.name}`);
  }

  if (supabase) {
    try {
      await supabase.from("bundles").delete().eq("id", id);
    } catch (e) {
      console.error("Failed to delete bundle from Supabase:", e);
      return false;
    }
  }
  return true;
};

// 3. Leads CRM CRM CRUD
export const dbGetLeads = async (): Promise<Lead[]> => {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase.from("leads").select("*").order("timestamp", { ascending: false });
      if (!error && data && data.length > 0) return data;
    } catch (e) {
      console.warn("Supabase leads error, reading local:", e);
    }
  }
  return JSON.parse(localStorage.getItem("bsec_leads") || "[]");
};

export const dbSaveLead = async (lead: Lead): Promise<Lead> => {
  const supabase = getSupabaseClient();
  const savedLead = { ...lead, updated_at: new Date().toISOString() };
  if (!savedLead.created_at) savedLead.created_at = new Date().toISOString();
  
  const leads = JSON.parse(localStorage.getItem("bsec_leads") || "[]") as Lead[];
  const idx = leads.findIndex(l => l.id === lead.id);
  if (idx >= 0) {
    leads[idx] = savedLead;
    addAuditLog("Lead Modified", `Updated CRM entry for customer: ${lead.name}`);
  } else {
    leads.unshift(savedLead);
    addAuditLog("Lead Captured", `New solar sizing inquiry generated by: ${lead.name}`);
  }
  localStorage.setItem("bsec_leads", JSON.stringify(leads));

  if (supabase) {
    try {
      const { data, error } = await supabase.from("leads").upsert(savedLead).select().single();
      if (!error && data) return data;
    } catch (e) {
      console.error("Failed to upsert lead to Supabase:", e);
    }
  }
  return savedLead;
};

export const dbUpdateLeadSLA = async (
  id: string, 
  field: "slaCallStatus" | "slaSiteVisitStatus", 
  value: string
): Promise<boolean> => {
  const supabase = getSupabaseClient();
  const leads = JSON.parse(localStorage.getItem("bsec_leads") || "[]") as Lead[];
  const index = leads.findIndex(l => l.id === id);
  if (index >= 0) {
    leads[index] = {
      ...leads[index],
      [field]: value as any,
      updated_at: new Date().toISOString()
    };
    localStorage.setItem("bsec_leads", JSON.stringify(leads));
    addAuditLog("Lead SLA Updated", `Updated response state of lead ${leads[index].name} (${field} = ${value})`);
  }

  if (supabase) {
    try {
      const updateData = { [field]: value, updated_at: new Date().toISOString() };
      await supabase.from("leads").update(updateData).eq("id", id);
    } catch (e) {
      console.error("Failed to update SLA in Supabase:", e);
      return false;
    }
  }
  return true;
};

export const dbDeleteLead = async (id: string): Promise<boolean> => {
  const leads = JSON.parse(localStorage.getItem("bsec_leads") || "[]") as Lead[];
  const filtered = leads.filter(l => l.id !== id);
  localStorage.setItem("bsec_leads", JSON.stringify(filtered));
  addAuditLog("Lead Deleted", `Removed CRM lead record ID: ${id}`);
  return true;
};

// 4. Website Settings & CMS Content
export const dbGetWebsiteSettings = async (): Promise<WebsiteSettings> => {
  return JSON.parse(localStorage.getItem("bsec_website_settings") || JSON.stringify(DEFAULT_WEBSITE_SETTINGS));
};

export const dbSaveWebsiteSettings = async (settings: WebsiteSettings): Promise<WebsiteSettings> => {
  localStorage.setItem("bsec_website_settings", JSON.stringify(settings));
  addAuditLog("CMS Settings Updated", "Modified general corporate branding and footer contact metadata.");
  return settings;
};

export const dbGetHeroSection = async (): Promise<HeroSection> => {
  return JSON.parse(localStorage.getItem("bsec_hero") || JSON.stringify(DEFAULT_HERO));
};

export const dbSaveHeroSection = async (hero: HeroSection): Promise<HeroSection> => {
  localStorage.setItem("bsec_hero", JSON.stringify(hero));
  addAuditLog("Hero Updated", "Reconfigured main webpage hero headings and backgrounds.");
  return hero;
};

export const dbGetNavbarItems = async (): Promise<NavbarItem[]> => {
  const items = JSON.parse(localStorage.getItem("bsec_navbar") || "[]") as NavbarItem[];
  return items.sort((a, b) => a.order - b.order);
};

export const dbSaveNavbarItems = async (items: NavbarItem[]): Promise<NavbarItem[]> => {
  localStorage.setItem("bsec_navbar", JSON.stringify(items));
  addAuditLog("Navbar Configured", "Updated main menu visual listing and priorities.");
  return items;
};

// 5. Testimonials CMS
export const dbGetTestimonials = async () => {
  return JSON.parse(localStorage.getItem("bsec_testimonials") || "[]");
};
export const dbSaveTestimonials = async (list: any) => {
  localStorage.setItem("bsec_testimonials", JSON.stringify(list));
  addAuditLog("CMS Testimonials Modified", "Updated customer reviews section on the home page.");
};

// 6. Services CMS
export const dbGetServices = async () => {
  return JSON.parse(localStorage.getItem("bsec_services") || "[]");
};
export const dbSaveServices = async (list: any) => {
  localStorage.setItem("bsec_services", JSON.stringify(list));
  addAuditLog("CMS Services Modified", "Updated catalog of service cards.");
};

// 7. Portfolio Projects CMS
export const dbGetCMSProjects = async () => {
  return JSON.parse(localStorage.getItem("bsec_cms_projects") || "[]");
};
export const dbSaveCMSProjects = async (list: any) => {
  localStorage.setItem("bsec_cms_projects", JSON.stringify(list));
  addAuditLog("CMS Portfolio Modified", "Updated active projects portfolio listing.");
};

// 8. FAQs Portal CMS
export const dbGetFAQs = async () => {
  return JSON.parse(localStorage.getItem("bsec_faqs") || "[]");
};
export const dbSaveFAQs = async (list: any) => {
  localStorage.setItem("bsec_faqs", JSON.stringify(list));
  addAuditLog("CMS FAQs Modified", "Updated FAQs section queries.");
};

// 9. Partners Logos CMS
export const dbGetPartners = async () => {
  return JSON.parse(localStorage.getItem("bsec_partners") || "[]");
};
export const dbSavePartners = async (list: any) => {
  localStorage.setItem("bsec_partners", JSON.stringify(list));
  addAuditLog("CMS Partners Modified", "Updated brand alliance logos.");
};

// 10. Brand Settings (compatible fallback)
export const dbGetBrandSettings = async (): Promise<BrandSettings> => {
  return JSON.parse(localStorage.getItem("bsec_brand") || JSON.stringify(DEFAULT_BRAND));
};

export const dbSaveBrandSettings = async (settings: BrandSettings): Promise<BrandSettings> => {
  localStorage.setItem("bsec_brand", JSON.stringify(settings));
  addAuditLog("Colors Configured", "Modified primary brand color palette theme.");
  return settings;
};

// 11. Media Library Management
export const dbGetMedia = async (): Promise<MediaFile[]> => {
  return JSON.parse(localStorage.getItem("bsec_media") || "[]");
};

export const dbSaveMedia = async (file: MediaFile): Promise<MediaFile> => {
  const files = JSON.parse(localStorage.getItem("bsec_media") || "[]") as MediaFile[];
  files.unshift(file);
  localStorage.setItem("bsec_media", JSON.stringify(files));
  addAuditLog("File Uploaded", `Added media file to directory [${file.folder}]: ${file.name}`);
  return file;
};

export const dbDeleteMedia = async (id: string): Promise<boolean> => {
  const files = JSON.parse(localStorage.getItem("bsec_media") || "[]") as MediaFile[];
  const found = files.find(f => f.id === id);
  const filtered = files.filter(f => f.id !== id);
  localStorage.setItem("bsec_media", JSON.stringify(filtered));
  if (found) {
    addAuditLog("File Deleted", `Permanently removed media asset: ${found.name}`);
  }
  return true;
};

// 12. Quotations Management
export const dbGetQuotations = async (): Promise<Quotation[]> => {
  return JSON.parse(localStorage.getItem("bsec_quotations") || "[]");
};

export const dbSaveQuotation = async (quote: Quotation): Promise<Quotation> => {
  const quotes = JSON.parse(localStorage.getItem("bsec_quotations") || "[]") as Quotation[];
  const index = quotes.findIndex(q => q.id === quote.id);
  if (index >= 0) {
    quotes[index] = { ...quote, updated_at: new Date().toISOString() };
    addAuditLog("Quotation Updated", `Modified costing variables on invoice ${quote.quotationNo}`);
  } else {
    quotes.unshift({ ...quote, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    addAuditLog("Quotation Created", `Logged new commercial offer: ${quote.quotationNo}`);
  }
  localStorage.setItem("bsec_quotations", JSON.stringify(quotes));
  return quote;
};

export const dbDeleteQuotation = async (id: string): Promise<boolean> => {
  const quotes = JSON.parse(localStorage.getItem("bsec_quotations") || "[]") as Quotation[];
  const filtered = quotes.filter(q => q.id !== id);
  localStorage.setItem("bsec_quotations", JSON.stringify(filtered));
  addAuditLog("Quotation Deleted", `Purged commercial invoice record ID: ${id}`);
  return true;
};

// 13. Deployments & Projects Tracker
export const dbGetProjects = async (): Promise<Project[]> => {
  return JSON.parse(localStorage.getItem("bsec_projects") || "[]");
};

export const dbSaveProject = async (proj: Project): Promise<Project> => {
  const projs = JSON.parse(localStorage.getItem("bsec_projects") || "[]") as Project[];
  const index = projs.findIndex(p => p.id === proj.id);
  if (index >= 0) {
    projs[index] = { ...proj, updated_at: new Date().toISOString() };
    addAuditLog("Project Stage Advanced", `Pushed project status of ${proj.customerName} to stage: ${proj.stage}`);
  } else {
    projs.unshift({ ...proj, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    addAuditLog("Project Created", `Dispatched project deployment team for customer: ${proj.customerName}`);
  }
  localStorage.setItem("bsec_projects", JSON.stringify(projs));
  return proj;
};

// 14. Activity Audit Trails
export const dbGetActivityLogs = async (): Promise<ActivityLog[]> => {
  return JSON.parse(localStorage.getItem("bsec_activity_logs") || "[]");
};

export const dbClearActivityLogs = async (): Promise<boolean> => {
  localStorage.setItem("bsec_activity_logs", JSON.stringify([]));
  addAuditLog("Logs Purged", "Cleared security log database history trail.");
  return true;
};

// 15. RBAC & App Users Management
export const dbGetUsers = async (): Promise<AppUser[]> => {
  return JSON.parse(localStorage.getItem("bsec_users") || "[]");
};

export const dbSaveUser = async (user: AppUser): Promise<AppUser> => {
  const users = JSON.parse(localStorage.getItem("bsec_users") || "[]") as AppUser[];
  const index = users.findIndex(u => u.id === user.id);
  if (index >= 0) {
    users[index] = user;
    addAuditLog("User Settings Updated", `Modified role status of operator account: ${user.username}`);
  } else {
    users.push(user);
    addAuditLog("User Added", `Created new secure RBAC console login: ${user.username}`);
  }
  localStorage.setItem("bsec_users", JSON.stringify(users));
  return user;
};

export const dbDeleteUser = async (id: string): Promise<boolean> => {
  const users = JSON.parse(localStorage.getItem("bsec_users") || "[]") as AppUser[];
  const found = users.find(u => u.id === id);
  const filtered = users.filter(u => u.id !== id);
  localStorage.setItem("bsec_users", JSON.stringify(filtered));
  if (found) {
    addAuditLog("User Deleted", `Terminated access credential rights for: ${found.username}`);
  }
  return true;
};
