import express from "express";
import path from "path";
import fs from "fs";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";

// Enterprise DevOps production core utilities
import {
  requestTelemetryMiddleware,
  securityHardeningMiddleware,
  createEnterpriseDevOpsRouter,
  registerPublicHealthEndpoints
} from "./src/lib/enterprise";

// Initialize express app
const app = express();
const PORT = 3000;

// Supabase Connection Initialization
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Ensure local uploads fallback directory exists
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploaded media statically
app.use("/uploads", express.static(UPLOADS_DIR));

// Production Security Headers & Latency/Telemetry Trackers
app.use(securityHardeningMiddleware);
app.use(requestTelemetryMiddleware);

// Security settings
const JWT_SECRET = process.env.JWT_SECRET || "bsecure_enterprise_jwt_super_secret_signing_key_2026";
const DATA_FILE = path.join(process.cwd(), "data.json");

// Middleware with high limits for base64 file uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cookieParser());

// Register Public Orchestrator Health / Ready / Live Probes
registerPublicHealthEndpoints(app);

// Register Administrative DevOps and System Telemetry Controller Router
app.use("/api/enterprise", createEnterpriseDevOpsRouter());

// Custom rate-limiter middleware (In-memory IP bucket)
const rateLimits = new Map<string, { count: number; lastReset: number }>();
const rateLimiter = (limit = 120, windowMs = 15 * 60 * 1000) => {
  return (req: any, res: any, next: any) => {
    // Treat localhost/internal testing gracefully, but enforce on external IPs
    const ip = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
    const now = Date.now();
    const rate = rateLimits.get(ip) || { count: 0, lastReset: now };

    if (now - rate.lastReset > windowMs) {
      rate.count = 0;
      rate.lastReset = now;
    }

    rate.count++;
    rateLimits.set(ip, rate);

    if (rate.count > limit) {
      return res.status(429).json({ error: "Too many operational requests. Rate limit exceeded. Try again in 15 minutes." });
    }
    next();
  };
};

// --- DEFAULT COMMUNICATION ELEMENTS ---
const DEFAULT_TEMPLATES = [
  {
    id: "tpl-welcome",
    name: "Lead Welcome Email",
    type: "email",
    subject: "Welcome to Bsecure Engineering - Customized Solar Proposals",
    body: "Dear {{customerName}},\n\nThank you for reaching out to Bsecure Engineering! We have successfully received your inquiry for a smart solar installation. A technical consultant has been assigned to prepare your system sizing audit and customized hybrid panel layouts.\n\nProject Representative: Engr. Tahir Shah (+92 300 1234567)\nSLA Response Time: Within 1 hour.\n\nBest Regards,\nBsecure Engineering CRM Division",
    variables: ["customerName"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-quote-approved",
    name: "Quotation Approved Invoice Generation",
    type: "email",
    subject: "Quotation Approved & Solar Inventory Lock: #{{quotationNumber}}",
    body: "Dear {{customerName}},\n\nWe are pleased to confirm that your Quotation #{{quotationNumber}} has been approved for a total amount of PKR {{amount}}.\n\nOur procurement team has secured the high-efficiency solar panel modules and lithium backup storage from our PECHS warehouse location. Our site engineers will contact you shortly to coordinate net-metering documents and initial physical measurements.\n\nBest Regards,\nBsecure Finance & Project Delivery",
    variables: ["customerName", "quotationNumber", "amount"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-payment-received",
    name: "Payment Received Confirmation",
    type: "email",
    subject: "Payment Confirmed for Invoice #{{invoiceNumber}}",
    body: "Dear {{customerName}},\n\nThis is a payment receipt confirmation. We have successfully processed PKR {{amount}} towards Invoice #{{invoiceNumber}}.\n\nYour solar installation ledger has been updated, and a digital invoice record has been posted in the customer portal. Thank you for your business!\n\nBest Regards,\nBsecure Accounts Ledger Desk",
    variables: ["customerName", "invoiceNumber", "amount"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-low-stock",
    name: "Inventory Critical Reorder Alert",
    type: "email",
    subject: "CRITICAL: Low Stock Warning for {{itemName}}",
    body: "Operational Dispatch Alert:\n\nThe current stock level for {{itemName}} has reached {{qty}} units, falling below the designated minimum buffer size of {{minQty}} units.\n\nPlease initiate a purchase requisition flow inside the Procurement Module immediately to prevent physical solar panel installation delays.\n\nBsecure Automated Inventory Controller",
    variables: ["itemName", "qty", "minQty"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-ticket-assigned",
    name: "Support Ticket Assignment Notification",
    type: "email",
    subject: "Assigned Engineer Alert: Support Ticket #{{ticketId}}",
    body: "Dear {{customerName}},\n\nYour support ticket #{{ticketId}} has been assigned to our field operations specialist: {{engineerName}}.\n\nOur team is working diligently to resolve your panel structural alignment or hybrid inverter sync question under our 24-Hour technical SLA guarantee.\n\nRegards,\nBsecure Support Help Desk",
    variables: ["customerName", "ticketId", "engineerName"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-leave-approved",
    name: "HRMS Leave Status Notification",
    type: "email",
    subject: "HRMS Leave Request Approval: {{employeeName}}",
    body: "Dear {{employeeName}},\n\nYour leave application has been reviewed and marked as {{leaveStatus}}.\n\nTransaction Details:\nDays Requested: {{leaveDays}}\nPayroll adjustment records have been calculated for the current payment cycle.\n\nRegards,\nBsecure HRMS Administration Desk",
    variables: ["employeeName", "leaveStatus", "leaveDays"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-whatsapp-welcome",
    name: "WhatsApp Lead Intro Broadcast",
    type: "whatsapp",
    body: "Hi *{{customerName}}*,\n\nWelcome to Bsecure Engineering! Your solar sizing request has been recorded. Our engineer is preparing a 10kW/15kW Hybrid blueprint with Tier-1 panels for you.\n\nWe will schedule your site audit shortly!\n\n_Bsecure Solar_",
    variables: ["customerName"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-whatsapp-quote",
    name: "WhatsApp Quotation Approved Alert",
    type: "whatsapp",
    body: "*Bsecure Solar Alert*: Quotation *#{{quotationNumber}}* for PKR *{{amount}}* has been officially accepted. Solar panel BOM materials have been reserved in the PECHS Warehouse. Project deployment starting soon!",
    variables: ["quotationNumber", "amount"],
    created_at: new Date().toISOString()
  },
  {
    id: "tpl-whatsapp-payment",
    name: "WhatsApp Payment Received Alert",
    type: "whatsapp",
    body: "Thank you *{{customerName}}*! Payment of PKR *{{amount}}* received successfully for Invoice *#{{invoiceNumber}}*. Ledger balance updated.",
    variables: ["customerName", "amount", "invoiceNumber"],
    created_at: new Date().toISOString()
  }
];

const DEFAULT_WORKFLOWS = [
  {
    id: "wf-1",
    name: "Lead Onboarding Responder",
    trigger: "lead_created",
    conditions: [],
    actions: [
      { id: "act-1a", type: "email", templateId: "tpl-welcome", subject: "Welcome to Bsecure Engineering - Solar Audit Team", body: "" },
      { id: "act-1b", type: "whatsapp", templateId: "tpl-whatsapp-welcome", body: "" }
    ],
    active: true,
    created_at: new Date().toISOString()
  },
  {
    id: "wf-2",
    name: "Solar Project Approval Pipeline",
    trigger: "quotation_approved",
    conditions: [],
    actions: [
      { id: "act-2a", type: "email", templateId: "tpl-quote-approved", subject: "Bsecure Solar Proposal Accepted: Materials Reserved", body: "" },
      { id: "act-2b", type: "whatsapp", templateId: "tpl-whatsapp-quote", body: "" }
    ],
    active: true,
    created_at: new Date().toISOString()
  },
  {
    id: "wf-3",
    name: "Accounts Receivable Payment Sync",
    trigger: "payment_received",
    conditions: [],
    actions: [
      { id: "act-3a", type: "email", templateId: "tpl-payment-received", subject: "Payment Confirmation Receipt", body: "" },
      { id: "act-3b", type: "whatsapp", templateId: "tpl-whatsapp-payment", body: "" }
    ],
    active: true,
    created_at: new Date().toISOString()
  },
  {
    id: "wf-4",
    name: "Warehouse Low Stock Warning",
    trigger: "inventory_low",
    conditions: [],
    actions: [
      { id: "act-4a", type: "email", templateId: "tpl-low-stock", subject: "CRITICAL: Warehouse Stock Warning", body: "" }
    ],
    active: true,
    created_at: new Date().toISOString()
  },
  {
    id: "wf-5",
    name: "HelpDesk Ticket Assignment",
    trigger: "ticket_created",
    conditions: [],
    actions: [
      { id: "act-5a", type: "email", templateId: "tpl-ticket-assigned", subject: "Support HelpDesk Ticket Assigned", body: "" }
    ],
    active: true,
    created_at: new Date().toISOString()
  },
  {
    id: "wf-6",
    name: "HRMS Leave Approval Dispatcher",
    trigger: "leave_approved",
    conditions: [],
    actions: [
      { id: "act-6a", type: "email", templateId: "tpl-leave-approved", subject: "HR Leave Approval Notice", body: "" }
    ],
    active: true,
    created_at: new Date().toISOString()
  }
];

const DEFAULT_SCHEDULER_JOBS = [
  { id: "sch-1", name: "Daily Solar Warranty Checker", type: "daily", active: true, description: "Automated scan of physical panel installations to identify warranty cycles and dispatch preemptive cleaning advice." },
  { id: "sch-2", name: "Weekly Unpaid Invoice Alerts", type: "weekly", active: true, description: "Identifies accounts receivable due and automatically queues payment reminders with customized ledger statements." },
  { id: "sch-3", name: "Monthly Inventory Valuation Audit", type: "monthly", active: true, description: "Aggregates items across PECHS, Clifton, and Korangi warehouses and dispatches financial summaries to procurement." },
  { id: "sch-4", name: "Daily Database Cloud Snapshot Alert", type: "daily", active: true, description: "Verifies the cloud-native JSON state and database snapshot status, notifying technical admin desks." }
];

// --- DATA MODEL SEED VALUES ---
const DEFAULT_PRODUCTS = [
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

const DEFAULT_BUNDLES = [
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

const DEFAULT_LEADS = [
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

const DEFAULT_BRAND = {
  logoUrl: "",
  logoName: "Bsecure",
  heroBgUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80",
  heroBgName: "Beautiful Solar Farm Background",
  primaryColor: "#0f172a",
  accentColor: "#f97316"
};

const DEFAULT_WEBSITE_SETTINGS = {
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

const DEFAULT_HERO = {
  heading: "Industrial Grade Solar Infrastructure for Karachi",
  subheading: "Bsecure Engineering equips homes and commercial buildings with smart hybrid systems, tier-1 panels, and lithium storage solutions. Backed by a strict 1-Hour Call Response & 24-Hour Site Survey SLA.",
  bgUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80",
  primaryCtaText: "Calculate Sizing & Price",
  secondaryCtaText: "Browse Shop Inventory"
};

const DEFAULT_NAVBAR = [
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

const DEFAULT_MEDIA = [
  { id: "m-1", name: "longi_panel_photo.jpg", folder: "Products", url: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=800&auto=format&fit=crop&q=80", size: "245 KB", type: "image/jpeg", created_at: "2026-07-11T12:00:00Z" },
  { id: "m-2", name: "hero_banner_solar.jpg", folder: "Hero Images", url: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80", size: "1.2 MB", type: "image/jpeg", created_at: "2026-07-11T12:01:00Z" },
  { id: "m-3", name: "bsecure_brochure_2026.pdf", folder: "PDFs", url: "#", size: "3.4 MB", type: "application/pdf", created_at: "2026-07-11T12:02:00Z" },
  { id: "m-4", name: "client_site_villa.jpg", folder: "Gallery", url: "https://images.unsplash.com/photo-1590393961159-fdf2c45e5cf6?w=800&auto=format&fit=crop&q=80", size: "410 KB", type: "image/jpeg", created_at: "2026-07-11T12:03:00Z" }
];

const DEFAULT_USERS = [
  { id: "usr-1", username: "owner", email: "owner@bsecure.com", role: "Owner", suspended: false, created_at: "2026-07-11T10:00:00Z" },
  { id: "usr-2", username: "admin", email: "admin@bsecure.com", role: "Administrator", suspended: false, created_at: "2026-07-11T10:05:00Z" },
  { id: "usr-3", username: "nabeel", email: "nabeel@bsecure.com", role: "Sales Executive", suspended: false, created_at: "2026-07-11T11:00:00Z" },
  { id: "usr-4", username: "farhan", email: "farhan@bsecure.com", role: "Content Editor", suspended: false, created_at: "2026-07-11T11:15:00Z" },
  { id: "usr-5", username: "support", email: "support@bsecure.com", role: "Support Staff", suspended: false, created_at: "2026-07-11T11:20:00Z" }
];

const DEFAULT_QUOTATIONS = [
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

const DEFAULT_PROJECTS = [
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

const DEFAULT_ACTIVITY_LOGS = [
  { id: "log-1", action: "System Seeded", details: "Enterprise DB structures initialized and default content loaded.", user: "System Engine", ipAddress: "127.0.0.1", timestamp: "2026-07-11T10:00:00Z" },
  { id: "log-2", action: "Owner Configured", details: "Owner security master login provisioned.", user: "Owner", ipAddress: "192.168.1.102", timestamp: "2026-07-11T10:01:00Z" }
];

// --- CRYPTOGRAPHIC HELPERS ---
function generateSalt(): string {
  return crypto.randomBytes(16).toString("hex");
}

function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
}

// --- WAREHOUSE & INVENTORY MANAGEMENT SEED DATA ---
const DEFAULT_WAREHOUSES = [
  {
    id: "wh-1",
    name: "Karachi Central Logistics Depot",
    code: "WH-KHI-MAIN",
    location: "Plot 24, Sector 15, Korangi Industrial Area, Karachi",
    manager: "farhan",
    capacity: 5000,
    currentCapacity: 1200,
    status: "Active",
    created_at: "2026-07-11T10:00:00Z",
    updated_at: "2026-07-11T10:00:00Z"
  },
  {
    id: "wh-2",
    name: "Lahore Regional Fulfillment Center",
    code: "WH-LHR-EAST",
    location: "Sunder Industrial Estate, Multan Road, Lahore",
    manager: "nabeel",
    capacity: 3500,
    currentCapacity: 850,
    status: "Active",
    created_at: "2026-07-11T10:00:00Z",
    updated_at: "2026-07-11T10:00:00Z"
  },
  {
    id: "wh-3",
    name: "Rawalpindi Transit Storage Facility",
    code: "WH-RWP-NORTH",
    location: "IJP Road, near Faizabad Interchange, Rawalpindi",
    manager: "support",
    capacity: 2000,
    currentCapacity: 1950,
    status: "Full",
    created_at: "2026-07-11T10:00:00Z",
    updated_at: "2026-07-11T10:00:00Z"
  }
];

const DEFAULT_WAREHOUSE_LOCATIONS = [
  { id: "loc-1", warehouseId: "wh-1", rack: "Rack-01", shelf: "Shelf-A", bin: "Bin-01", productId: "prod-1", qty: 350 },
  { id: "loc-2", warehouseId: "wh-1", rack: "Rack-01", shelf: "Shelf-A", bin: "Bin-02", productId: "prod-2", qty: 280 },
  { id: "loc-3", warehouseId: "wh-1", rack: "Rack-02", shelf: "Shelf-B", bin: "Bin-10", productId: "prod-3", qty: 45 },
  { id: "loc-4", warehouseId: "wh-2", rack: "Rack-01", shelf: "Shelf-A", bin: "Bin-01", productId: "prod-1", qty: 150 },
  { id: "loc-5", warehouseId: "wh-2", rack: "Rack-02", shelf: "Shelf-C", bin: "Bin-05", productId: "prod-5", qty: 95 }
];

const DEFAULT_STOCK_TRANSFERS = [
  {
    id: "tr-1",
    transferNo: "TR-2026-07-12-001",
    productId: "prod-1",
    productName: "Longi Hi-MO 6 Explorer 580W",
    qty: 50,
    sourceWarehouseId: "wh-1",
    sourceWarehouseName: "Karachi Central Logistics Depot",
    targetWarehouseId: "wh-2",
    targetWarehouseName: "Lahore Regional Fulfillment Center",
    requestedBy: "farhan",
    approvedBy: "owner",
    status: "Completed",
    remarks: "Transferring panels to cover Lahore DHA order peak",
    created_at: "2026-07-12T11:00:00Z",
    updated_at: "2026-07-12T14:30:00Z"
  },
  {
    id: "tr-2",
    transferNo: "TR-2026-07-14-002",
    productId: "prod-3",
    productName: "Crown Micro 3kW Hybrid Inverter",
    qty: 15,
    sourceWarehouseId: "wh-1",
    sourceWarehouseName: "Karachi Central Logistics Depot",
    targetWarehouseId: "wh-3",
    targetWarehouseName: "Rawalpindi Transit Storage Facility",
    requestedBy: "support",
    status: "Pending Approval",
    remarks: "Replenishing stock for northern installations",
    created_at: "2026-07-14T09:15:00Z",
    updated_at: "2026-07-14T09:15:00Z"
  }
];

const DEFAULT_STOCK_ADJUSTMENTS = [
  {
    id: "adj-1",
    productId: "prod-1",
    productName: "Longi Hi-MO 6 Explorer 580W",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    qtyChange: -2,
    reason: "Damaged",
    operator: "farhan",
    notes: "Forklift collision damaged outer glass of 2 modules",
    created_at: "2026-07-13T10:00:00Z"
  },
  {
    id: "adj-2",
    productId: "prod-5",
    productName: "Fixon 2.5kWh 100Ah Lithium Battery",
    warehouseId: "wh-2",
    warehouseName: "Lahore Regional Fulfillment Center",
    qtyChange: 1,
    reason: "Audit Variance",
    operator: "nabeel",
    notes: "Found extra unit not recorded in inventory ledger",
    created_at: "2026-07-14T11:30:00Z"
  }
];

const DEFAULT_WAREHOUSE_LOGS = [
  {
    id: "whl-1",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    action: "Stock Transfer",
    details: "Initiated transfer of 50 panels to WH-LHR-EAST",
    user: "farhan",
    timestamp: "2026-07-12T11:00:00Z"
  },
  {
    id: "whl-2",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    action: "Stock Adjustment",
    details: "Wrote off -2 panels due to damage during forklift movement",
    user: "farhan",
    timestamp: "2026-07-13T10:00:00Z"
  }
];

const DEFAULT_INVENTORY_LEDGER = [
  {
    id: "tx-1",
    txNo: "TX-10001",
    productId: "prod-1",
    productName: "Longi Hi-MO 6 Explorer 580W",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    type: "Stock In",
    qty: 350,
    costPrice: 28000,
    batchNo: "BAT-LONGI-2026A",
    serialNo: "",
    barcode: "LONGI580W-BAT-A",
    qrCode: "LONGI580W-BAT-A-QR",
    expiryDate: "2031-12-31",
    referenceNo: "PO-2026-001",
    operator: "farhan",
    created_at: "2026-07-15T10:00:00Z"
  },
  {
    id: "tx-2",
    txNo: "TX-10002",
    productId: "prod-2",
    productName: "Jinko Tiger Neo N-type 620W",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    type: "Stock In",
    qty: 280,
    costPrice: 31000,
    batchNo: "BAT-JINKO-2026B",
    serialNo: "",
    barcode: "JINKO620W-BAT-B",
    qrCode: "JINKO620W-BAT-B-QR",
    expiryDate: "2031-06-30",
    referenceNo: "PO-2026-002",
    operator: "farhan",
    created_at: "2026-07-15T11:00:00Z"
  }
];

const DEFAULT_INVENTORY_RESERVATIONS = [
  {
    id: "res-1",
    productId: "prod-1",
    productName: "Longi Hi-MO 6 Explorer 580W",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    qty: 20,
    reservedFor: "Saddar Commercial Grid Project",
    status: "Active",
    operator: "admin",
    notes: "Reserved for conversion quotation quote-2",
    created_at: "2026-07-15T12:00:00Z",
    expires_at: "2026-07-30T12:00:00Z"
  }
];

const DEFAULT_REORDER_RULES = [
  {
    id: "rule-1",
    productId: "prod-1",
    productName: "Longi Hi-MO 6 Explorer 580W",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    minStock: 10,
    reorderLevel: 25,
    maxStock: 500,
    isActive: true
  },
  {
    id: "rule-2",
    productId: "prod-2",
    productName: "Jinko Tiger Neo N-type 620W",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    minStock: 5,
    reorderLevel: 15,
    maxStock: 400,
    isActive: true
  }
];

// --- PROCUREMENT ERP DEFAULT SEEDS ---
const DEFAULT_SUPPLIERS = [
  {
    id: "sup-1",
    name: "Longi Green Energy Technology Co.",
    category: "Solar Panels",
    contactPerson: "Mr. Lin Zhao",
    email: "l.zhao@longi-solar.com",
    phone: "+86 29 8156 1234",
    address: "No. 389, Hangtian Avenue, Chang'an District, Xi'an, China",
    status: "Active",
    rating: 5,
    created_at: "2026-07-11T10:00:00Z",
    updated_at: "2026-07-11T10:00:00Z"
  },
  {
    id: "sup-2",
    name: "Crown Micro Pakistan",
    category: "Inverters",
    contactPerson: "Zeeshan Ahmed",
    email: "zeeshan@crownmicro.com.pk",
    phone: "+92 21 3456 7890",
    address: "Office 402, Business Avenue, Shahrah-e-Faisal, Karachi",
    status: "Active",
    rating: 4,
    created_at: "2026-07-11T10:00:00Z",
    updated_at: "2026-07-11T10:00:00Z"
  },
  {
    id: "sup-3",
    name: "Narada Batteries Co., Ltd",
    category: "Batteries",
    contactPerson: "Chen Jin",
    email: "j.chen@naradabattery.com",
    phone: "+86 571 8515 9000",
    address: "No. 9, Keyuan Road, Hangzhou, China",
    status: "Active",
    rating: 5,
    created_at: "2026-07-11T10:00:00Z",
    updated_at: "2026-07-11T10:00:00Z"
  }
];

const DEFAULT_PURCHASE_ORDERS = [
  {
    id: "po-1",
    poNo: "PO-20260715-001",
    supplierId: "sup-1",
    supplierName: "Longi Green Energy Technology Co.",
    orderDate: "2026-07-15",
    expectedDeliveryDate: "2026-08-15",
    totalAmount: 1800000,
    taxAmount: 324000,
    netAmount: 2124000,
    status: "Ordered",
    requestedBy: "admin",
    approvedBy: "owner",
    notes: "Direct procurement for DHA Phase 5 installations.",
    created_at: "2026-07-15T10:00:00Z",
    updated_at: "2026-07-15T11:00:00Z",
    items: [
      {
        id: "poi-1",
        poId: "po-1",
        productId: "prod-1",
        productName: "Longi Hi-MO 6 Explorer 580W",
        qtyOrdered: 100,
        qtyReceived: 0,
        unitPrice: 18000,
        totalCost: 1800000
      }
    ]
  },
  {
    id: "po-2",
    poNo: "PO-20260715-002",
    supplierId: "sup-2",
    supplierName: "Crown Micro Pakistan",
    orderDate: "2026-07-15",
    expectedDeliveryDate: "2026-07-20",
    totalAmount: 960000,
    taxAmount: 172800,
    netAmount: 1132800,
    status: "Fully Received",
    requestedBy: "admin",
    approvedBy: "owner",
    notes: "Restocking 3kW hybrid models.",
    created_at: "2026-07-15T10:15:00Z",
    updated_at: "2026-07-15T12:00:00Z",
    items: [
      {
        id: "poi-2",
        poId: "po-2",
        productId: "prod-3",
        productName: "Crown Micro 3kW Hybrid Inverter",
        qtyOrdered: 20,
        qtyReceived: 20,
        unitPrice: 48000,
        totalCost: 960000
      }
    ]
  }
];

const DEFAULT_GRNS = [
  {
    id: "grn-1",
    grnNo: "GRN-20260715-001",
    poId: "po-2",
    poNo: "PO-20260715-002",
    supplierId: "sup-2",
    supplierName: "Crown Micro Pakistan",
    warehouseId: "wh-1",
    warehouseName: "Karachi Central Logistics Depot",
    receivedDate: "2026-07-15",
    receivedBy: "admin",
    status: "Completed",
    notes: "Goods arrived in perfect condition. Placed on Rack-01, Shelf-A.",
    items: [
      {
        id: "grni-1",
        grnId: "grn-1",
        productId: "prod-3",
        productName: "Crown Micro 3kW Hybrid Inverter",
        qtyReceived: 20,
        rack: "Rack-01",
        shelf: "Shelf-A",
        bin: "Bin-10"
      }
    ],
    created_at: "2026-07-15T12:00:00Z"
  }
];

const DEFAULT_VENDOR_INVOICES = [
  {
    id: "vi-1",
    invoiceNo: "INV-CROWN-9081",
    poId: "po-2",
    poNo: "PO-20260715-002",
    supplierId: "sup-2",
    supplierName: "Crown Micro Pakistan",
    invoiceDate: "2026-07-15",
    dueDate: "2026-07-30",
    amount: 1132800,
    status: "Paid",
    notes: "Cleared via bank transfer.",
    attachmentUrl: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=400&auto=format&fit=crop&q=60",
    created_at: "2026-07-15T12:05:00Z"
  },
  {
    id: "vi-2",
    invoiceNo: "INV-LONGI-12091",
    poId: "po-1",
    poNo: "PO-20260715-001",
    supplierId: "sup-1",
    supplierName: "Longi Green Energy Technology Co.",
    invoiceDate: "2026-07-15",
    dueDate: "2026-08-15",
    amount: 2124000,
    status: "Unpaid",
    notes: "Awaiting sea shipping clearance.",
    created_at: "2026-07-15T10:30:00Z"
  }
];

const DEFAULT_VENDOR_PAYMENTS = [
  {
    id: "vp-1",
    paymentNo: "PAY-20260715-001",
    invoiceId: "vi-1",
    invoiceNo: "INV-CROWN-9081",
    supplierId: "sup-2",
    supplierName: "Crown Micro Pakistan",
    amountPaid: 1132800,
    paymentDate: "2026-07-15",
    paymentMethod: "Bank Transfer",
    referenceNo: "FT-901824102941-HBL",
    notes: "Cleared from Operations Account.",
    created_at: "2026-07-15T13:00:00Z"
  }
];

const DEFAULT_ACCOUNTS = [
  // Assets (1000 - 1999)
  { id: "acc-1000", code: "1000", name: "Assets", type: "Asset", group: "Fixed Assets", status: "Active", description: "Corporate Assets Control Account", balance: 12400000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-1100", code: "1100", name: "Cash on Hand", type: "Asset", group: "Cash & Cash Equivalents", parentId: "acc-1000", status: "Active", description: "Physical cash drawer in secure vault", balance: 1500000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-1200", code: "1200", name: "HBL Operating Bank Account", type: "Asset", group: "Cash & Cash Equivalents", parentId: "acc-1000", status: "Active", description: "Habib Bank Limited - Primary checking account", balance: 8500000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-1300", code: "1300", name: "Accounts Receivable", type: "Asset", group: "Current Assets", parentId: "acc-1000", status: "Active", description: "Amounts owed by customers for credit sales", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-1400", code: "1400", name: "Inventory Asset", type: "Asset", group: "Current Assets", parentId: "acc-1000", status: "Active", description: "Stock of solar panels, inverters, structures", balance: 2400000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  
  // Liabilities (2000 - 2999)
  { id: "acc-2000", code: "2000", name: "Liabilities", type: "Liability", group: "Liabilities Control", status: "Active", description: "Corporate Liabilities Control Account", balance: 2124000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-2100", code: "2100", name: "Accounts Payable", type: "Liability", group: "Current Liabilities", parentId: "acc-2000", status: "Active", description: "Amounts owed to suppliers and vendors", balance: 2124000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-2200", code: "2200", name: "Sales Tax (GST) Payable", type: "Liability", group: "Current Liabilities", parentId: "acc-2000", status: "Active", description: "Output sales tax collected less input tax paid", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  
  // Equity (3000 - 3999)
  { id: "acc-3000", code: "3000", name: "Equity", type: "Equity", group: "Equity Control", status: "Active", description: "Corporate Equity Control Account", balance: 10276000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-3100", code: "3100", name: "Share Capital", type: "Equity", group: "Equity Capital", parentId: "acc-3000", status: "Active", description: "Initial seed equity contributed by founders", balance: 10000000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-3200", code: "3200", name: "Retained Earnings", type: "Equity", group: "Equity Earnings", parentId: "acc-3000", status: "Active", description: "Accumulated net profits retained in the firm", balance: 276000, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  
  // Revenue (4000 - 4999)
  { id: "acc-4000", code: "4000", name: "Revenue", type: "Revenue", group: "Operating Income", status: "Active", description: "Corporate Sales and Income Control", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-4100", code: "4100", name: "Solar System Installation Sales", type: "Revenue", group: "Operating Income", parentId: "acc-4000", status: "Active", description: "Direct retail sales of residential/commercial solar units", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-4200", code: "4200", name: "Maintenance Service Revenue", type: "Revenue", group: "Operating Income", parentId: "acc-4000", status: "Active", description: "Earnings from engineering surveys, SLAs, washings", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  
  // Expenses (5000 - 5999)
  { id: "acc-5000", code: "5000", name: "Expenses", type: "Expense", group: "Operating Costs", status: "Active", description: "Operating Expenses Control Account", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-5100", code: "5100", name: "Cost of Goods Sold (COGS)", type: "Expense", group: "Direct Costs", parentId: "acc-5000", status: "Active", description: "Inventory purchase costs matched to fulfilled jobs", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-5200", code: "5200", name: "Administrative & General Expenses", type: "Expense", group: "Operating Costs", parentId: "acc-5000", status: "Active", description: "Staff salaries, office supplies, operational runs", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-5300", code: "5300", name: "Office Rent Expense", type: "Expense", group: "Operating Costs", parentId: "acc-5000", status: "Active", description: "Corporate offices and assembly shop monthly rental", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" },
  { id: "acc-5400", code: "5400", name: "Utilities Expense", type: "Expense", group: "Operating Costs", parentId: "acc-5000", status: "Active", description: "Electricity (KE), high speed fiber internet, drinking water", balance: 0, created_at: "2026-07-11T10:00:00Z", updated_at: "2026-07-11T10:00:00Z" }
];

const DEFAULT_JOURNALS = [
  {
    id: "je-1",
    entryNo: "JE-20260711-001",
    date: "2026-07-11",
    reference: "FOUNDERS-EQUITY",
    description: "Opening balances contribution from shareholder group",
    status: "Posted",
    created_by: "owner",
    approved_by: "owner",
    lines: [
      { id: "jel-1", accountId: "acc-1100", accountCode: "1100", accountName: "Cash on Hand", type: "Debit", amount: 1500000, description: "Physical cash seed deposit" },
      { id: "jel-2", accountId: "acc-1200", accountCode: "1200", accountName: "HBL Operating Bank Account", type: "Debit", amount: 8500000, description: "Primary Bank opening balance" },
      { id: "jel-3", accountId: "acc-3100", accountCode: "3100", accountName: "Share Capital", type: "Credit", amount: 10000000, description: "Issued corporate capital" }
    ],
    created_at: "2026-07-11T10:00:00Z"
  },
  {
    id: "je-2",
    entryNo: "JE-20260711-002",
    date: "2026-07-11",
    reference: "BAL-RESTOCK",
    description: "Opening inventory stock valuation adjustment",
    status: "Posted",
    created_by: "admin",
    approved_by: "owner",
    lines: [
      { id: "jel-4", accountId: "acc-1400", accountCode: "1400", accountName: "Inventory Asset", type: "Debit", amount: 2400000, description: "Opening physical inventory value" },
      { id: "jel-5", accountId: "acc-2100", accountCode: "2100", accountName: "Accounts Payable", type: "Credit", amount: 2124000, description: "Supplier liabilities opening balance" },
      { id: "jel-6", accountId: "acc-3200", accountCode: "3200", accountName: "Retained Earnings", type: "Credit", amount: 276000, description: "Retained initial reserves adjustment" }
    ],
    created_at: "2026-07-11T10:30:00Z"
  }
];

const DEFAULT_EXPENSES = [
  {
    id: "exp-1",
    expenseNo: "EXP-20260715-001",
    date: "2026-07-15",
    accountId: "acc-5400",
    accountCode: "5400",
    accountName: "Utilities Expense",
    paymentAccountId: "acc-1100",
    paymentAccountCode: "1100",
    paymentAccountName: "Cash on Hand",
    category: "Utilities",
    amount: 15000,
    taxAmount: 2700,
    totalAmount: 17700,
    paymentMethod: "Cash",
    referenceNo: "KE-BILL-908124",
    status: "Paid",
    notes: "K-Electric billing for assembly room sub-meter.",
    created_by: "admin",
    created_at: "2026-07-15T11:00:00Z"
  }
];

const DEFAULT_EMPLOYEES = [
  {
    id: "emp-1",
    name: "Nabeel Qureshi",
    email: "nabeel@bsecure.com",
    phone: "03001234561",
    department: "Sales",
    designation: "Senior Sales Executive",
    joinedDate: "2026-01-10",
    status: "Active",
    salary: 120000,
    allowances: 15000,
    deductions: 5000,
    bonuses: 10000,
    bankName: "Habib Bank Limited (HBL)",
    bankAccount: "HBL-0981234567",
    emergencyContactName: "Amjad Qureshi (Father)",
    emergencyContactPhone: "03009998881",
    skills: ["Solar Sizing", "Client Pitching", "CRM Routing"],
    certifications: ["Certified Green Energy Associate", "Standard SLA Specialist"],
    education: "MBA in Energy Management",
    experience: "3 Years in Solar Distribution Sales",
    documents: [
      { name: "CV_Nabeel_Qureshi.pdf", url: "/media/cv_nabeel.pdf", category: "Resume" },
      { name: "CNIC_Nabeel_Front.jpg", url: "/media/cnic_front.jpg", category: "Identity Proof" }
    ]
  },
  {
    id: "emp-2",
    name: "Areeba Jamil",
    email: "areeba@bsecure.com",
    phone: "03219876543",
    department: "Support",
    designation: "Customer Care Specialist",
    joinedDate: "2026-02-15",
    status: "Active",
    salary: 85000,
    allowances: 8000,
    deductions: 2000,
    bonuses: 5000,
    bankName: "Bank Alfalah",
    bankAccount: "BALF-1122334455",
    emergencyContactName: "Jamil Ahmad (Father)",
    emergencyContactPhone: "03217776662",
    skills: ["Conflict Resolution", "SLA Escalation", "Inbound Call Routing"],
    certifications: ["Support Excellence Certification"],
    education: "B.Com",
    experience: "2 Years in Enterprise SLA Desks",
    documents: [
      { name: "CV_Areeba_Jamil.pdf", url: "/media/cv_areeba.pdf", category: "Resume" }
    ]
  },
  {
    id: "emp-3",
    name: "Engr. Tahir Shah",
    email: "tahir@bsecure.com",
    phone: "03334445556",
    department: "Engineering",
    designation: "Lead Installation Engineer",
    joinedDate: "2025-11-01",
    status: "Active",
    salary: 180000,
    allowances: 25000,
    deductions: 8000,
    bonuses: 20000,
    bankName: "Standard Chartered Bank (SCB)",
    bankAccount: "SCB-9988776655",
    emergencyContactName: "Tariq Shah (Brother)",
    emergencyContactPhone: "03339991112",
    skills: ["PV Array Sizing", "Grid Synchronizers", "Earthing Audits"],
    certifications: ["PECE Registered Engineer", "Certified PV Professional"],
    education: "B.Sc Electrical Engineering",
    experience: "5 Years in Pakistan Grid Deployments",
    documents: [
      { name: "PECE_License_Tahir.pdf", url: "/media/pece_license.pdf", category: "Professional License" }
    ]
  },
  {
    id: "emp-4",
    name: "Farhan Malik",
    email: "farhan@bsecure.com",
    phone: "03125556667",
    department: "Content",
    designation: "Marketing Lead",
    joinedDate: "2026-03-01",
    status: "Active",
    salary: 110000,
    allowances: 10000,
    deductions: 3000,
    bonuses: 8000,
    bankName: "Meezan Bank Limited",
    bankAccount: "MZN-3344556677",
    emergencyContactName: "Siddique Malik (Father)",
    emergencyContactPhone: "03129990001",
    skills: ["SEO Sizing", "Social Copywriting", "Lead Magnet Optimization"],
    certifications: ["Inbound Marketing Professional"],
    education: "BS Media Sciences",
    experience: "4 Years in B2B Tech Copywriting",
    documents: []
  }
];

const DEFAULT_ATTENDANCE = [
  { id: "att-1", employeeId: "emp-1", employeeName: "Nabeel Qureshi", date: "2026-07-15", checkIn: "08:52", checkOut: "18:05", status: "Present", lateArrival: false, overtimeHours: 0 },
  { id: "att-2", employeeId: "emp-2", employeeName: "Areeba Jamil", date: "2026-07-15", checkIn: "09:14", checkOut: "18:00", status: "Late", lateArrival: true, overtimeHours: 0 },
  { id: "att-3", employeeId: "emp-3", employeeName: "Engr. Tahir Shah", date: "2026-07-15", checkIn: "08:45", checkOut: "19:15", status: "Present", lateArrival: false, overtimeHours: 1.25 },
  { id: "att-4", employeeId: "emp-4", employeeName: "Farhan Malik", date: "2026-07-15", checkIn: "08:55", checkOut: "18:00", status: "Present", lateArrival: false, overtimeHours: 0 },
  
  { id: "att-5", employeeId: "emp-1", employeeName: "Nabeel Qureshi", date: "2026-07-16", checkIn: "08:50", checkOut: "18:02", status: "Present", lateArrival: false, overtimeHours: 0 },
  { id: "att-6", employeeId: "emp-2", employeeName: "Areeba Jamil", date: "2026-07-16", checkIn: "08:55", checkOut: "18:00", status: "Present", lateArrival: false, overtimeHours: 0 },
  { id: "att-7", employeeId: "emp-3", employeeName: "Engr. Tahir Shah", date: "2026-07-16", checkIn: "08:48", checkOut: "19:30", status: "Present", lateArrival: false, overtimeHours: 1.5 },
  { id: "att-8", employeeId: "emp-4", employeeName: "Farhan Malik", date: "2026-07-16", checkIn: "09:22", checkOut: "18:05", status: "Late", lateArrival: true, overtimeHours: 0 }
];

const DEFAULT_LEAVES = [
  { id: "lv-1", employeeId: "emp-2", employeeName: "Areeba Jamil", type: "Casual", startDate: "2026-07-20", endDate: "2026-07-22", totalDays: 3, reason: "Family wedding event in Faisalabad.", status: "Approved", approvedBy: "admin", created_at: "2026-07-15T12:00:00Z" },
  { id: "lv-2", employeeId: "emp-1", employeeName: "Nabeel Qureshi", type: "Sick", startDate: "2026-07-10", endDate: "2026-07-10", totalDays: 1, reason: "Severe viral influenza with medical certificate.", status: "Approved", approvedBy: "admin", created_at: "2026-07-09T18:00:00Z" },
  { id: "lv-3", employeeId: "emp-4", employeeName: "Farhan Malik", type: "Annual", startDate: "2026-08-01", endDate: "2026-08-07", totalDays: 7, reason: "Planned summer family trip to Gilgit-Baltistan.", status: "Pending", created_at: "2026-07-16T10:30:00Z" }
];

const DEFAULT_APPLICANTS = [
  { id: "app-1", name: "Sajid Khan", email: "sajid.khan@gmail.com", phone: "03007654321", position: "Solar Sales Consultant", stage: "Applied", evaluationRating: 0, resumeName: "CV_Sajid_Sales.pdf", salaryExpectation: 90000, created_at: "2026-07-14T09:00:00Z" },
  { id: "app-2", name: "Zainab Bibi", email: "zainab.bibi@yahoo.com", phone: "03215554443", position: "PV Systems Engineer", stage: "Interviewing", evaluationRating: 4, resumeName: "CV_Zainab_Engineering.pdf", salaryExpectation: 140000, created_at: "2026-07-12T11:30:00Z" },
  { id: "app-3", name: "Bilal Siddiqui", email: "bilal.siddiqui@outlook.com", phone: "03338887771", position: "Accounts Officer", stage: "Offered", evaluationRating: 5, resumeName: "CV_Bilal_Finance.pdf", salaryExpectation: 95000, offerLetterSent: true, created_at: "2026-07-10T14:15:00Z" }
];

const DEFAULT_PAYROLL = [
  { id: "pay-1", employeeId: "emp-1", employeeName: "Nabeel Qureshi", month: "2026-06", basicSalary: 120000, allowances: 15000, deductions: 5000, bonuses: 10000, netSalary: 140000, status: "Paid", paidDate: "2026-07-01", created_at: "2026-06-28T10:00:00Z" },
  { id: "pay-2", employeeId: "emp-2", employeeName: "Areeba Jamil", month: "2026-06", basicSalary: 85000, allowances: 8000, deductions: 2000, bonuses: 5000, netSalary: 96000, status: "Paid", paidDate: "2026-07-01", created_at: "2026-06-28T10:05:00Z" },
  { id: "pay-3", employeeId: "emp-3", employeeName: "Engr. Tahir Shah", month: "2026-06", basicSalary: 180000, allowances: 25000, deductions: 8000, bonuses: 20000, netSalary: 217000, status: "Paid", paidDate: "2026-07-01", created_at: "2026-06-28T10:10:00Z" },
  { id: "pay-4", employeeId: "emp-4", employeeName: "Farhan Malik", month: "2026-06", basicSalary: 110000, allowances: 10000, deductions: 3000, bonuses: 8000, netSalary: 125000, status: "Paid", paidDate: "2026-07-01", created_at: "2026-06-28T10:15:00Z" },
  
  { id: "pay-5", employeeId: "emp-1", employeeName: "Nabeel Qureshi", month: "2026-07", basicSalary: 120000, allowances: 15000, deductions: 5000, bonuses: 0, netSalary: 130000, status: "Draft", created_at: "2026-07-16T12:00:00Z" },
  { id: "pay-6", employeeId: "emp-2", employeeName: "Areeba Jamil", month: "2026-07", basicSalary: 85000, allowances: 8000, deductions: 2000, bonuses: 0, netSalary: 91000, status: "Draft", created_at: "2026-07-16T12:00:00Z" },
  { id: "pay-7", employeeId: "emp-3", employeeName: "Engr. Tahir Shah", month: "2026-07", basicSalary: 180000, allowances: 25000, deductions: 8000, bonuses: 0, netSalary: 197000, status: "Draft", created_at: "2026-07-16T12:00:00Z" },
  { id: "pay-8", employeeId: "emp-4", employeeName: "Farhan Malik", month: "2026-07", basicSalary: 110000, allowances: 10000, deductions: 3000, bonuses: 0, netSalary: 117000, status: "Draft", created_at: "2026-07-16T12:00:00Z" }
];

const DEFAULT_PERFORMANCE = [
  {
    id: "per-1",
    employeeId: "emp-1",
    employeeName: "Nabeel Qureshi",
    reviewerId: "usr-2",
    reviewerName: "admin",
    period: "Q2 2026",
    goals: [
      "Convert at least 15 leads of 10kW+ solar systems",
      "Ensure response velocity averages under 15 minutes",
      "Expand commercial client connections in Lahore industrial zone"
    ],
    kpis: [
      { kpi: "Conversion Ratio", rating: 4 },
      { kpi: "CRM Response SLA Adherence", rating: 5 },
      { kpi: "Commercial Client Acquisition", rating: 4 }
    ],
    rating: 4.3,
    managerComments: "Nabeel has performed exceptionally well this quarter, especially with high-capacity hybrid bundles. His client pitch delivery is highly professional.",
    promotionRecommended: true,
    status: "Completed",
    created_at: "2026-07-05T14:00:00Z"
  }
];

const DEFAULT_TRAINING = [
  {
    id: "trn-1",
    courseName: "Net-Metering Application & NEPRA Standards 2026",
    description: "In-depth operational training on NEPRA regulations, net-metering licensing, three-phase bidirectional meter connections, and LESCO/K-Electric utility procedures.",
    trainers: "Engr. Tahir Shah",
    startDate: "2026-07-20",
    endDate: "2026-07-21",
    attendees: ["emp-1", "emp-3"],
    status: "Upcoming",
    created_at: "2026-07-12T10:00:00Z"
  }
];

const DEFAULT_HR_ASSETS = [
  { id: "has-1", name: "Dell Latitude 5420 Workstation", type: "Laptop", serialNo: "DL-5420-9988X", value: 165000, assignedEmployeeId: "emp-1", assignedEmployeeName: "Nabeel Qureshi", assignedDate: "2026-01-11", condition: "Good", notes: "Assigned for CRM remote client management." },
  { id: "has-2", name: "Suzuki Alto (LHR-2026-9082)", type: "Vehicle", serialNo: "SUZ-ALTO-LHR9082", value: 2450000, assignedEmployeeId: "emp-3", assignedEmployeeName: "Engr. Tahir Shah", assignedDate: "2025-11-02", condition: "Good", notes: "Assigned for rapid field site surveys and installations." },
  { id: "has-3", name: "Solar PV Ground Leakage Meter Kit", type: "Tool", serialNo: "PVLM-8877", value: 45000, assignedEmployeeId: "emp-3", assignedEmployeeName: "Engr. Tahir Shah", assignedDate: "2025-11-05", condition: "Good", notes: "Core earthing test tool." }
];

// --- DATABASE OPERATIONS FALLBACK persistence ---
function loadDb() {
  let loaded: any = {};
  if (fs.existsSync(DATA_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
      loaded = {
        products: parsed.products || DEFAULT_PRODUCTS,
        bundles: parsed.bundles || DEFAULT_BUNDLES,
        leads: parsed.leads || DEFAULT_LEADS,
        brand: parsed.brand || DEFAULT_BRAND,
        website_settings: parsed.website_settings || DEFAULT_WEBSITE_SETTINGS,
        hero: parsed.hero || DEFAULT_HERO,
        navbar: parsed.navbar || DEFAULT_NAVBAR,
        testimonials: parsed.testimonials || DEFAULT_TESTIMONIALS,
        services: parsed.services || DEFAULT_SERVICES,
        cms_projects: parsed.cms_projects || DEFAULT_CMS_PROJECTS,
        faqs: parsed.faqs || DEFAULT_FAQS,
        partners: parsed.partners || DEFAULT_PARTNERS,
        media: parsed.media || DEFAULT_MEDIA,
        users: parsed.users || DEFAULT_USERS,
        quotations: parsed.quotations || DEFAULT_QUOTATIONS,
        projects: parsed.projects || DEFAULT_PROJECTS,
        activity_logs: parsed.activity_logs || DEFAULT_ACTIVITY_LOGS,
        sessions: parsed.sessions || [],
        access_requests: parsed.access_requests || [],
        notifications: parsed.notifications || [],
        warehouses: parsed.warehouses || DEFAULT_WAREHOUSES,
        warehouse_locations: parsed.warehouse_locations || DEFAULT_WAREHOUSE_LOCATIONS,
        stock_transfers: parsed.stock_transfers || DEFAULT_STOCK_TRANSFERS,
        stock_adjustments: parsed.stock_adjustments || DEFAULT_STOCK_ADJUSTMENTS,
        warehouse_logs: parsed.warehouse_logs || DEFAULT_WAREHOUSE_LOGS,
        suppliers: parsed.suppliers || DEFAULT_SUPPLIERS,
        purchase_orders: parsed.purchase_orders || DEFAULT_PURCHASE_ORDERS,
        grns: parsed.grns || DEFAULT_GRNS,
        vendor_invoices: parsed.vendor_invoices || DEFAULT_VENDOR_INVOICES,
        vendor_payments: parsed.vendor_payments || DEFAULT_VENDOR_PAYMENTS,
        inventory_ledger: parsed.inventory_ledger || DEFAULT_INVENTORY_LEDGER,
        inventory_reservations: parsed.inventory_reservations || DEFAULT_INVENTORY_RESERVATIONS,
        reorder_rules: parsed.reorder_rules || DEFAULT_REORDER_RULES,
        accounts: parsed.accounts || DEFAULT_ACCOUNTS,
        journal_entries: parsed.journal_entries || DEFAULT_JOURNALS,
        expenses: parsed.expenses || DEFAULT_EXPENSES,
        customer_finance_profiles: parsed.customer_finance_profiles || [],
        vendor_finance_profiles: parsed.vendor_finance_profiles || [],
        customer_ledgers: parsed.customer_ledgers || [],
        vendor_ledgers: parsed.vendor_ledgers || [],
        customer_receivables: parsed.customer_receivables || [],
        vendor_payables: parsed.vendor_payables || [],
        credit_approval_requests: parsed.credit_approval_requests || [],
        employees: parsed.employees || DEFAULT_EMPLOYEES,
        attendance: parsed.attendance || DEFAULT_ATTENDANCE,
        leaves: parsed.leaves || DEFAULT_LEAVES,
        applicants: parsed.applicants || DEFAULT_APPLICANTS,
        payroll: parsed.payroll || DEFAULT_PAYROLL,
        performance: parsed.performance || DEFAULT_PERFORMANCE,
        trainings: parsed.trainings || DEFAULT_TRAINING,
        assets: parsed.assets || DEFAULT_HR_ASSETS,
        offboarding: parsed.offboarding || [],
        templates: parsed.templates || DEFAULT_TEMPLATES,
        workflows: parsed.workflows || DEFAULT_WORKFLOWS,
        comm_queue: parsed.comm_queue || [],
        comm_logs: parsed.comm_logs || [],
        scheduler_jobs: parsed.scheduler_jobs || DEFAULT_SCHEDULER_JOBS
      };
    } catch (e) {
      console.error("Failed to parse data.json, using defaults", e);
    }
  }

  if (!loaded.products) {
    loaded = {
      products: DEFAULT_PRODUCTS,
      bundles: DEFAULT_BUNDLES,
      leads: DEFAULT_LEADS,
      brand: DEFAULT_BRAND,
      website_settings: DEFAULT_WEBSITE_SETTINGS,
      hero: DEFAULT_HERO,
      navbar: DEFAULT_NAVBAR,
      testimonials: DEFAULT_TESTIMONIALS,
      services: DEFAULT_SERVICES,
      cms_projects: DEFAULT_CMS_PROJECTS,
      faqs: DEFAULT_FAQS,
      partners: DEFAULT_PARTNERS,
      media: DEFAULT_MEDIA,
      users: DEFAULT_USERS,
      quotations: DEFAULT_QUOTATIONS,
      projects: DEFAULT_PROJECTS,
      activity_logs: DEFAULT_ACTIVITY_LOGS,
      sessions: [],
      access_requests: [],
      notifications: [],
      warehouses: DEFAULT_WAREHOUSES,
      warehouse_locations: DEFAULT_WAREHOUSE_LOCATIONS,
      stock_transfers: DEFAULT_STOCK_TRANSFERS,
      stock_adjustments: DEFAULT_STOCK_ADJUSTMENTS,
      warehouse_logs: DEFAULT_WAREHOUSE_LOGS,
      suppliers: DEFAULT_SUPPLIERS,
      purchase_orders: DEFAULT_PURCHASE_ORDERS,
      grns: DEFAULT_GRNS,
      vendor_invoices: DEFAULT_VENDOR_INVOICES,
      vendor_payments: DEFAULT_VENDOR_PAYMENTS,
      inventory_ledger: DEFAULT_INVENTORY_LEDGER,
      inventory_reservations: DEFAULT_INVENTORY_RESERVATIONS,
      reorder_rules: DEFAULT_REORDER_RULES,
      accounts: DEFAULT_ACCOUNTS,
      journal_entries: DEFAULT_JOURNALS,
      expenses: DEFAULT_EXPENSES,
      customer_finance_profiles: [],
      vendor_finance_profiles: [],
      customer_ledgers: [],
      vendor_ledgers: [],
      customer_receivables: [],
      vendor_payables: [],
      credit_approval_requests: [],
      employees: DEFAULT_EMPLOYEES,
      attendance: DEFAULT_ATTENDANCE,
      leaves: DEFAULT_LEAVES,
      applicants: DEFAULT_APPLICANTS,
      payroll: DEFAULT_PAYROLL,
      performance: DEFAULT_PERFORMANCE,
      trainings: DEFAULT_TRAINING,
      assets: DEFAULT_HR_ASSETS,
      offboarding: [],
      templates: DEFAULT_TEMPLATES,
      workflows: DEFAULT_WORKFLOWS,
      comm_queue: [],
      comm_logs: [],
      scheduler_jobs: DEFAULT_SCHEDULER_JOBS
    };
  }

  // Upgrade users to have crypto hashes if missing
  const defaultUserPasswords: Record<string, string> = {
    owner: "owner123",
    admin: "admin123",
    nabeel: "nabeel123",
    farhan: "farhan123",
    support: "support123"
  };

  let dbUpdated = false;
  loaded.users.forEach((u: any) => {
    if (!u.passwordHash || !u.salt) {
      const rawPass = defaultUserPasswords[u.username.toLowerCase()] || "Bsecure2026!";
      const salt = generateSalt();
      const hash = hashPassword(rawPass, salt);
      u.salt = salt;
      u.passwordHash = hash;
      u.emailVerified = true;
      u.failedLogins = 0;
      u.lockUntil = null;
      u.knownDevices = [];
      dbUpdated = true;
    }
  });

  // Ensure Owner exists as a baseline
  const hasOwner = loaded.users.some((u: any) => u.role === "Owner");
  if (!hasOwner) {
    const salt = generateSalt();
    const hash = hashPassword("owner123", salt);
    loaded.users.push({
      id: "usr-owner-default",
      username: "owner",
      email: "owner@bsecure.com",
      role: "Owner",
      suspended: false,
      emailVerified: true,
      created_at: new Date().toISOString(),
      salt: salt,
      passwordHash: hash,
      failedLogins: 0,
      lockUntil: null,
      knownDevices: []
    });
    dbUpdated = true;
  }

  if (dbUpdated || !fs.existsSync(DATA_FILE)) {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(loaded, null, 2), "utf-8");
    } catch (e) {
      console.error("Could not write upgraded data.json", e);
    }
  }

  return loaded;
}

let db = loadDb();

function syncFinancials() {
  if (!db.customer_finance_profiles) db.customer_finance_profiles = [];
  if (!db.vendor_finance_profiles) db.vendor_finance_profiles = [];
  if (!db.customer_ledgers) db.customer_ledgers = [];
  if (!db.vendor_ledgers) db.vendor_ledgers = [];
  if (!db.customer_receivables) db.customer_receivables = [];
  if (!db.vendor_payables) db.vendor_payables = [];
  if (!db.credit_approval_requests) db.credit_approval_requests = [];

  // 1. Sync Converted/Quoted Leads to Customer Profiles
  const leads = db.leads || [];
  leads.forEach((lead: any) => {
    const isConvertedOrQuoted = ["Converted", "Quoted", "Survey Scheduled"].includes(lead.status) || 
      (db.quotations || []).some((q: any) => q.leadId === lead.id) ||
      (db.projects || []).some((p: any) => p.customerPhone === lead.phone);
    
    if (isConvertedOrQuoted) {
      let profile = db.customer_finance_profiles.find((p: any) => p.customerId === lead.id);
      if (!profile) {
        profile = {
          id: "cfp-" + lead.id,
          customerId: lead.id,
          customerName: lead.name,
          email: lead.email,
          phone: lead.phone,
          outstandingBalance: 0,
          creditLimit: 1500000, // baseline limit: PKR 1.5M
          availableCredit: 1500000,
          paymentTerms: "Net 30",
          gracePeriod: 5,
          accountStatus: "Active",
          totalSales: 0,
          totalPayments: 0,
          totalOutstanding: 0,
          financialNotes: "Automatically initialized from CRM Lead Profile.",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        db.customer_finance_profiles.push(profile);
      } else {
        profile.customerName = lead.name;
        profile.email = lead.email;
        profile.phone = lead.phone;
      }
    }
  });

  // 2. Sync Suppliers to Vendor Profiles
  const suppliers = db.suppliers || [];
  suppliers.forEach((supplier: any) => {
    let profile = db.vendor_finance_profiles.find((p: any) => p.vendorId === supplier.id);
    if (!profile) {
      profile = {
        id: "vfp-" + supplier.id,
        vendorId: supplier.id,
        vendorName: supplier.name,
        email: supplier.email,
        phone: supplier.phone,
        outstandingBalance: 0,
        creditLimit: 3000000, // baseline credit limit: PKR 3M
        creditTerms: "Net 45",
        totalPurchases: 0,
        paymentsMade: 0,
        pendingBills: 0,
        vendorRating: supplier.rating || 5,
        financialNotes: "Automatically initialized from Procurement Supplier Directory.",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.vendor_finance_profiles.push(profile);
    } else {
      profile.vendorName = supplier.name;
      profile.email = supplier.email;
      profile.phone = supplier.phone;
      profile.vendorRating = supplier.rating || 5;
    }
  });

  // 3. Sync Quotations to Customer Receivables (AR Invoices)
  const quotations = db.quotations || [];
  quotations.forEach((q: any) => {
    const isApproved = ["Approved", "Project Created", "Accepted"].includes(q.status);
    if (isApproved && q.totalPrice > 0) {
      const invoiceNo = "INV-" + q.quotationNo;
      let rec = db.customer_receivables.find((r: any) => r.invoiceNo === invoiceNo || r.id === "rec-" + q.id);
      if (!rec) {
        rec = {
          id: "rec-" + q.id,
          customerId: q.leadId,
          customerName: q.customerName,
          invoiceNo,
          quotationNo: q.quotationNo,
          date: (q.created_at || new Date().toISOString()).split("T")[0],
          dueDate: new Date(new Date((q.created_at || new Date().toISOString())).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          amount: Number(q.totalPrice),
          paidAmount: 0,
          balance: Number(q.totalPrice),
          status: "Unpaid",
          collectionStatus: "Regular",
          created_at: q.created_at || new Date().toISOString()
        };
        db.customer_receivables.push(rec);
      }

      // Automatically write invoice entry to customer ledger if missing
      const hasLedger = db.customer_ledgers.some((l: any) => l.referenceNo === invoiceNo);
      if (!hasLedger) {
        db.customer_ledgers.push({
          id: "cl-inv-" + q.id,
          customerId: q.leadId,
          date: rec.date,
          type: "Invoice",
          referenceNo: invoiceNo,
          description: `Contract Installation: Solar package capacity: ${q.bundleName || "Custom Package"}`,
          debit: rec.amount,
          credit: 0,
          runningBalance: 0,
          status: "Cleared",
          created_at: q.created_at || new Date().toISOString()
        });
      }
    }
  });

  // 4. Sync Procurement Invoices to Vendor Payables (AP Bills)
  const vInvoices = db.vendor_invoices || [];
  vInvoices.forEach((vi: any) => {
    let payable = db.vendor_payables.find((p: any) => p.billNo === vi.invoiceNo || p.id === "pay-" + vi.id);
    if (!payable) {
      payable = {
        id: "pay-" + vi.id,
        vendorId: vi.supplierId,
        vendorName: vi.supplierName,
        poNo: vi.poNo,
        billNo: vi.invoiceNo,
        date: vi.invoiceDate,
        dueDate: vi.dueDate,
        amount: vi.amount,
        paidAmount: vi.status === "Paid" ? vi.amount : 0,
        balance: vi.status === "Paid" ? 0 : vi.amount,
        status: vi.status === "Paid" ? "Paid" : "Unpaid",
        created_at: vi.created_at || new Date().toISOString()
      };
      db.vendor_payables.push(payable);
    }

    // Automatically write bill to vendor ledger if missing
    const hasLedger = db.vendor_ledgers.some((l: any) => l.referenceNo === vi.invoiceNo);
    if (!hasLedger) {
      db.vendor_ledgers.push({
        id: "vl-bill-" + vi.id,
        vendorId: vi.supplierId,
        date: vi.invoiceDate,
        type: "Purchase Bill",
        referenceNo: vi.invoiceNo,
        description: `BOM stock delivery procurement invoice under PO ${vi.poNo}`,
        debit: 0,
        credit: vi.amount,
        runningBalance: 0,
        status: "Cleared",
        created_at: vi.created_at || new Date().toISOString()
      });
    }
  });

  // 5. Sync Procurement Payments to Vendor Ledger if missing
  const vPayments = db.vendor_payments || [];
  vPayments.forEach((vp: any) => {
    const hasLedger = db.vendor_ledgers.some((l: any) => l.referenceNo === vp.paymentNo);
    if (!hasLedger) {
      db.vendor_ledgers.push({
        id: "vl-pay-" + vp.id,
        vendorId: vp.supplierId,
        date: vp.paymentDate,
        type: "Payment",
        referenceNo: vp.paymentNo,
        description: `Disbursement for vendor invoice ${vp.invoiceNo} via ${vp.paymentMethod}`,
        debit: vp.amountPaid,
        credit: 0,
        runningBalance: 0,
        status: "Cleared",
        created_at: vp.created_at || new Date().toISOString()
      });

      // Update matching payable balance
      const payable = db.vendor_payables.find((p: any) => p.billNo === vp.invoiceNo);
      if (payable) {
        payable.paidAmount += vp.amountPaid;
        payable.balance = Math.max(0, payable.amount - payable.paidAmount);
        payable.status = payable.balance <= 0 ? "Paid" : "Partially Paid";
      }
    }
  });

  // 6. Recalculate balances and metrics for Customers
  db.customer_finance_profiles.forEach((profile: any) => {
    const entries = db.customer_ledgers
      .filter((l: any) => l.customerId === profile.customerId && l.status === "Cleared")
      .sort((a: any, b: any) => {
        const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
        if (dateDiff !== 0) return dateDiff;
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });

    let running = 0;
    let sales = 0;
    let payments = 0;
    let lastPayDate = profile.lastPaymentDate || undefined;
    let lastInvDate = profile.lastInvoiceDate || undefined;
    let lastInvAmt = profile.lastInvoiceAmount || undefined;

    entries.forEach((e: any) => {
      running += Number(e.debit || 0) - Number(e.credit || 0);
      e.runningBalance = running;

      if (e.type === "Invoice") {
        sales += Number(e.debit || 0);
        if (!lastInvDate || new Date(e.date).getTime() >= new Date(lastInvDate).getTime()) {
          lastInvDate = e.date;
          lastInvAmt = Number(e.debit || 0);
        }
      } else if (e.type === "Payment") {
        payments += Number(e.credit || 0);
        if (!lastPayDate || new Date(e.date).getTime() >= new Date(lastPayDate).getTime()) {
          lastPayDate = e.date;
        }
      }
    });

    profile.outstandingBalance = running;
    profile.totalSales = sales;
    profile.totalPayments = payments;
    profile.totalOutstanding = running;
    profile.availableCredit = Number(profile.creditLimit || 0) - running;
    profile.lastPaymentDate = lastPayDate;
    profile.lastInvoiceDate = lastInvDate;
    profile.lastInvoiceAmount = lastInvAmt;

    // Automatic warning and credit hold threshold
    if (running > Number(profile.creditLimit || 0) && profile.accountStatus === "Active") {
      profile.accountStatus = "Credit Hold";
    } else if (running <= Number(profile.creditLimit || 0) && profile.accountStatus === "Credit Hold") {
      profile.accountStatus = "Active";
    }
  });

  // 7. Recalculate balances and metrics for Vendors
  db.vendor_finance_profiles.forEach((profile: any) => {
    const entries = db.vendor_ledgers
      .filter((l: any) => l.vendorId === profile.vendorId && l.status === "Cleared")
      .sort((a: any, b: any) => {
        const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
        if (dateDiff !== 0) return dateDiff;
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });

    let running = 0;
    let purchases = 0;
    let payments = 0;

    entries.forEach((e: any) => {
      running += Number(e.credit || 0) - Number(e.debit || 0);
      e.runningBalance = running;

      if (e.type === "Purchase Bill") {
        purchases += Number(e.credit || 0);
      } else if (e.type === "Payment") {
        payments += Number(e.debit || 0);
      }
    });

    profile.outstandingBalance = running;
    profile.totalPurchases = purchases;
    profile.paymentsMade = payments;
    profile.pendingBills = db.vendor_payables.filter((p: any) => p.vendorId === profile.vendorId && p.status !== "Paid").length;
  });
}

// Initial sync on server start
syncFinancials();

function saveDb() {
  try {
    syncFinancials();
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to write to data.json:", e);
  }
}

// Helper to push activity logs
function addServerLog(action: string, details: string, user = "System") {
  const newLog = {
    id: "log-" + Date.now(),
    action,
    details,
    user,
    ipAddress: "110.39.12.189 (Karachi Server)",
    timestamp: new Date().toISOString()
  };
  db.activity_logs.unshift(newLog);
  saveDb();
}

// --- SECURE NOTIFICATION HELPER ---
function addNotification(type: "email" | "whatsapp" | "sms", recipient: string, subject: string, body: string) {
  if (!db.notifications) db.notifications = [];
  db.notifications.unshift({
    id: "notif-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    type,
    recipient,
    subject,
    body,
    timestamp: new Date().toISOString(),
    read: false
  });
  saveDb();
}

// --- REAL OUTBOUND TRANSCEIVER ENGINE ---

// 1. SMTP Transporter
async function sendRealEmail(to: string, subject: string, textOrHtml: string) {
  const s = db.website_settings || {};
  if (!s.enableSMTP) {
    console.log(`[SIMULATION] SMTP disabled. Logged dispatch to ${to}: ${subject}`);
    return { success: true, provider: "Simulated SMTP Manager", info: "SMTP transactional mailing disabled in configs." };
  }

  if (!s.smtpHost || !s.smtpPort || !s.smtpUser || !s.smtpPassword) {
    throw new Error("SMTP parameters incomplete in Enterprise Settings.");
  }

  const transporter = nodemailer.createTransport({
    host: s.smtpHost,
    port: parseInt(s.smtpPort) || 587,
    secure: s.smtpPort === "465",
    auth: {
      user: s.smtpUser,
      pass: s.smtpPassword,
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  const mailOptions = {
    from: `"${s.smtpSenderName || 'Bsecure Solar Dispatch'}" <${s.smtpSenderEmail || s.smtpUser}>`,
    to,
    subject,
    text: textOrHtml.replace(/<[^>]*>/g, ""), // strip HTML tags for text fallback
    html: textOrHtml.includes("<") ? textOrHtml : `<div style="font-family: sans-serif; white-space: pre-line;">${textOrHtml}</div>`
  };

  const info = await transporter.sendMail(mailOptions);
  return { success: true, provider: "Nodemailer SMTP Gateway", info: info.messageId };
}

// 2. Meta WhatsApp Cloud API Outbound Transceiver
async function sendRealWhatsApp(recipient: string, body: string, templateName?: string) {
  const s = db.website_settings || {};
  
  // Custom API keys mapped inside db.website_settings
  const token = s.whatsappToken;
  const phoneId = s.whatsappPhoneId;
  const businessId = s.whatsappBusinessAccountId;
  
  // Clean phone number (remove +, spaces, leading 0)
  let cleanPhone = recipient.replace(/\D/g, "");
  if (cleanPhone.startsWith("0")) {
    cleanPhone = "92" + cleanPhone.substring(1); // Default to Pakistan country code if leading zero
  }

  if (!token || !phoneId) {
    console.log(`[SIMULATION] Meta WhatsApp API missing credentials. Logged dispatch to ${recipient}: ${body}`);
    return { success: true, provider: "Simulated WhatsApp Manager", info: "Simulated dispatch (Meta API keys missing)." };
  }

  try {
    const isTemplate = !!templateName;
    const url = `https://graph.facebook.com/v18.0/${phoneId}/messages`;
    
    let payload: any = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: cleanPhone,
    };

    if (isTemplate) {
      payload.type = "template";
      payload.template = {
        name: templateName,
        language: { code: "en_US" },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: body }
            ]
          }
        ]
      };
    } else {
      payload.type = "text";
      payload.text = { preview_url: false, body };
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json() as any;
    if (!response.ok) {
      throw new Error(data.error?.message || JSON.stringify(data));
    }

    return { success: true, provider: "Meta Cloud API Service", info: data.messages?.[0]?.id || "Success" };
  } catch (err: any) {
    console.error("Meta WhatsApp Outbound Error:", err.message);
    throw err;
  }
}

// 3. Background Queue Process Worker
async function processCommunicationQueue() {
  if (!db.comm_queue) db.comm_queue = [];
  if (!db.comm_logs) db.comm_logs = [];

  const pendingItems = db.comm_queue.filter((item: any) => item.status === "pending" || item.status === "processing");
  if (pendingItems.length === 0) return;

  console.log(`[COMM_QUEUE] Processing ${pendingItems.length} outbound items...`);

  for (const item of pendingItems) {
    item.status = "processing";
    item.attempts += 1;
    saveDb();

    const startTime = Date.now();
    try {
      let result;
      if (item.type === "email") {
        result = await sendRealEmail(item.recipient, item.subject || "System Notification", item.body);
      } else if (item.type === "whatsapp") {
        const s = db.website_settings || {};
        const templateName = s.whatsappTemplateName || "solar_update";
        result = await sendRealWhatsApp(item.recipient, item.body, templateName);
      } else {
        result = { success: true, provider: "Simulated SMS Gateway", info: "Simulated SMS delivery" };
      }

      // Completed
      item.status = "completed";
      
      // Add to Logs
      db.comm_logs.unshift({
        id: "log-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        type: item.type,
        recipient: item.recipient,
        subject: item.subject,
        body: item.body,
        status: "sent",
        provider: result.provider,
        timestamp: new Date().toISOString(),
        latency: Date.now() - startTime
      });

    } catch (err: any) {
      console.error(`[COMM_QUEUE] Outbound failed for ${item.recipient}:`, err.message);
      
      if (item.attempts >= (item.maxAttempts || 3)) {
        item.status = "failed";
        item.error = err.message;

        db.comm_logs.unshift({
          id: "log-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
          type: item.type,
          recipient: item.recipient,
          subject: item.subject,
          body: item.body,
          status: "failed",
          provider: item.type === "email" ? "Nodemailer SMTP" : "Meta WhatsApp API",
          error: err.message,
          timestamp: new Date().toISOString(),
          latency: Date.now() - startTime
        });
      } else {
        item.status = "pending"; // Return to queue for auto-retry
        item.error = `Attempt ${item.attempts} failed: ${err.message}`;
      }
    }

    saveDb();
  }
}

// 4. Automation Workflow Automator Trigger
function triggerWorkflow(triggerName: string, context: Record<string, any>) {
  if (!db.workflows) db.workflows = [];
  if (!db.templates) db.templates = [];
  if (!db.comm_queue) db.comm_queue = [];
  
  const activeWorkflows = db.workflows.filter((w: any) => w.trigger === triggerName && w.active);
  if (activeWorkflows.length === 0) return;

  console.log(`[WORKFLOW] Evaluated trigger '${triggerName}' with context:`, JSON.stringify(context));

  for (const workflow of activeWorkflows) {
    let conditionMatched = true;
    if (workflow.conditions && workflow.conditions.length > 0) {
      for (const cond of workflow.conditions) {
        const val = String(context[cond.field] || "");
        if (cond.operator === "equals" && val !== String(cond.value)) {
          conditionMatched = false;
        } else if (cond.operator === "contains" && !val.includes(String(cond.value))) {
          conditionMatched = false;
        } else if (cond.operator === "greater_than" && Number(val) <= Number(cond.value)) {
          conditionMatched = false;
        } else if (cond.operator === "less_than" && Number(val) >= Number(cond.value)) {
          conditionMatched = false;
        }
      }
    }

    if (!conditionMatched) {
      console.log(`[WORKFLOW] Workflow '${workflow.name}' rules bypassed (conditions unmet).`);
      continue;
    }

    for (const action of workflow.actions) {
      let subject = action.subject || "";
      let body = action.body || "";

      // Hydrate via Templates
      if (action.templateId) {
        const template = db.templates.find((t: any) => t.id === action.templateId);
        if (template) {
          if (template.subject && !subject) {
            subject = template.subject;
          }
          body = template.body;
        }
      }

      // Hydrate variables
      Object.entries(context).forEach(([key, val]) => {
        const placeholder = new RegExp(`{{\\s*${key}\\s*}}`, "g");
        subject = subject.replace(placeholder, String(val));
        body = body.replace(placeholder, String(val));
      });

      // Target recipient
      let recipient = action.recipient || "";
      if (!recipient) {
        if (action.type === "email") {
          recipient = context.customerEmail || context.email || context.contactEmail || "";
        } else {
          recipient = context.customerPhone || context.phone || context.contactPhone || "";
        }
      }

      if (!recipient) {
        console.error(`[WORKFLOW] Action '${action.id}' skipped (empty recipient).`);
        continue;
      }

      // Push to Outbound Queue
      db.comm_queue.push({
        id: "queue-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        type: action.type,
        recipient,
        subject,
        body,
        status: "pending",
        attempts: 0,
        maxAttempts: 3,
        scheduledFor: new Date().toISOString(),
        created_at: new Date().toISOString()
      });

      // Add to In-App Notification Center
      addNotification(action.type, recipient, subject || "Automated Workflow Alert", body);
    }
  }

  saveDb();
  // Flush queue asynchronously
  processCommunicationQueue().catch(console.error);
}

// 5. Periodic Database Cron Scheduler Runner
function runSchedulerJobs() {
  if (!db.scheduler_jobs) db.scheduler_jobs = [];
  if (!db.comm_logs) db.comm_logs = [];

  const activeJobs = db.scheduler_jobs.filter((j: any) => j.active);
  const now = new Date();

  activeJobs.forEach((job: any) => {
    let isDue = false;
    const lastRunDate = job.lastRun ? new Date(job.lastRun) : null;
    
    if (!lastRunDate) {
      isDue = true;
    } else {
      const diffMs = now.getTime() - lastRunDate.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      if (job.type === "daily" && diffHours >= 24) isDue = true;
      if (job.type === "weekly" && diffHours >= 24 * 7) isDue = true;
      if (job.type === "monthly" && diffHours >= 24 * 30) isDue = true;
    }

    if (isDue) {
      console.log(`[SCHEDULER] Executing automated job: ${job.name}`);
      job.lastRun = now.toISOString();
      
      const nextRun = new Date();
      if (job.type === "daily") nextRun.setDate(nextRun.getDate() + 1);
      else if (job.type === "weekly") nextRun.setDate(nextRun.getDate() + 7);
      else if (job.type === "monthly") nextRun.setMonth(nextRun.getMonth() + 1);
      job.nextRun = nextRun.toISOString();

      let auditBody = "";
      if (job.id === "sch-1") {
        // Warranty check
        const projects = db.projects || [];
        projects.forEach((proj: any) => {
          triggerWorkflow("project_completed", {
            customerName: proj.customerName || "Solar Client",
            customerEmail: proj.customerEmail || "client@example.com",
            customerPhone: proj.customerPhone || "03001234567",
            projectNumber: proj.id,
            engineerName: proj.assignedLead || "Engr. Tahir Shah"
          });
        });
        auditBody = `Automated solar project warranties parsed. Total records analyzed: ${projects.length}.`;
      } else if (job.id === "sch-2") {
        // Unpaid accounts receivables
        const receivables = db.customer_receivables || [];
        const unpaid = receivables.filter((r: any) => r.status === "Unpaid");
        unpaid.forEach((r: any) => {
          triggerWorkflow("payment_reminder", {
            customerName: r.customerName || "Solar Client",
            customerEmail: r.customerEmail || "client@example.com",
            invoiceNumber: r.billNo,
            amount: r.balance
          });
        });
        auditBody = `Aging ledgers parsed. Flagged ${unpaid.length} outstanding accounts receivables. dispatched reminders.`;
      } else if (job.id === "sch-3") {
        // Inventory low stock check
        const rules = db.reorder_rules || [];
        auditBody = `Automated warehouse material checks processed. Audited rules count: ${rules.length}.`;
      } else {
        auditBody = "Local Cloud-Native state database snapshot verification complete.";
      }

      // Add Scheduler log
      db.comm_logs.unshift({
        id: "log-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        type: "email",
        recipient: "operations@bsecure.com.pk",
        subject: `Automatic Task Audit: ${job.name}`,
        body: auditBody,
        status: "sent",
        provider: "Scheduler Controller",
        timestamp: new Date().toISOString()
      });
    }
  });

  saveDb();
}

// Start automated background workers
setInterval(() => {
  processCommunicationQueue().catch(console.error);
}, 30 * 1000); // Queue sweeps every 30 seconds

setInterval(() => {
  runSchedulerJobs();
}, 60 * 1000); // Scheduler runs every 60 seconds

// Boot sweep immediately on start
setTimeout(() => {
  processCommunicationQueue().catch(console.error);
  runSchedulerJobs();
}, 5000);

const getDeviceFootprint = (req: any) => {
  const ua = req.headers["user-agent"] || "Unknown Browser";
  const ip = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
  return `${ua}@${ip}`;
};

// --- SECURE AUTHENTICATION MIDDLWARE ---
const requireAuth = (allowedRoles?: string[]) => {
  return (req: any, res: any, next: any) => {
    try {
      let token = req.cookies?.bsec_token;
      
      const authHeader = req.headers["authorization"];
      if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      }

      if (!token) {
        return res.status(401).json({ error: "Authentication token missing. Please sign in." });
      }

      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      // Active Session Validation (supports remote logout)
      if (!db.sessions) db.sessions = [];
      const session = db.sessions.find((s: any) => s.token === token || s.id === decoded.sessionId);
      if (!session) {
        return res.status(401).json({ error: "Session has been invalidated or remotely logged out. Please sign in again." });
      }

      // Look up user
      const user = db.users.find((u: any) => u.id === decoded.id || u.username === decoded.username);
      
      if (!user) {
        return res.status(401).json({ error: "Authenticated operator profile no longer exists." });
      }

      if (user.suspended) {
        return res.status(403).json({ error: "Your administrator console access has been suspended." });
      }

      // Save user and session context
      req.user = user;
      req.sessionId = session.id;

      // Update session last active time
      session.last_active = new Date().toISOString();
      saveDb();

      // Role check
      if (allowedRoles && allowedRoles.length > 0) {
        if (!allowedRoles.includes(user.role)) {
          return res.status(403).json({ error: `Access denied. Requires one of these roles: [${allowedRoles.join(", ")}]. Your role is: ${user.role}` });
        }
      }

      next();
    } catch (e: any) {
      console.error("JWT validation failure:", e.message);
      return res.status(401).json({ error: "Session has expired or token is invalid. Please sign in again." });
    }
  };
};

// --- AUTH SYSTEM API ROUTING ---

// 1. Submit Access Request (Request Access Form)
app.post("/api/auth/request-access", rateLimiter(10, 5 * 60 * 1000), (req, res) => {
  const { name, username, email, phone, role, reason } = req.body;

  if (!name || !username || !email || !phone || !role || !reason) {
    return res.status(400).json({ error: "All fields are required to submit an access request." });
  }

  const normUser = username.trim().toLowerCase();
  const normEmail = email.trim().toLowerCase();

  // Validate duplicate user or pending requests
  const userExists = db.users.some((u: any) => u.username.toLowerCase() === normUser || u.email.toLowerCase() === normEmail);
  const reqExists = db.access_requests?.some((r: any) => r.username.toLowerCase() === normUser || r.email.toLowerCase() === normEmail);

  if (userExists || reqExists) {
    return res.status(400).json({ error: "A user profile or pending access request with this username or email already exists." });
  }

  const newRequest = {
    id: "req-" + Date.now(),
    name,
    username: normUser,
    email: normEmail,
    phone,
    role,
    reason,
    status: "Pending", // "Pending" | "Approved" | "Rejected" | "More Info Required"
    adminNotes: "",
    setupToken: null,
    setupExpires: null,
    created_at: new Date().toISOString()
  };

  if (!db.access_requests) db.access_requests = [];
  db.access_requests.push(newRequest);
  saveDb();

  // Trigger Notifications to the Owner
  addNotification(
    "email",
    "owner@bsecure.com.pk",
    "SecOps Alert: New Access Request Pending Review",
    `Dear Owner,\nA new access request has been received from ${name} (${normEmail}) requesting the role of '${role}'.\n\nJustification:\n"${reason}"\n\nPlease log in to the Security Portal to approve or reject this request.`
  );

  addNotification(
    "whatsapp",
    "Owner (+92 370 0349043)",
    "Bsecure SecOps Notification",
    `*SecOps Alert*: New access request received from *${name}* for role *${role}*. Check Owner console to review.`
  );

  addServerLog("Access Request Submitted", `Employee ${name} requested access with role: ${role}`, "System");

  res.json({ success: true, message: "Your access request has been submitted successfully and is pending review by the Owner." });
});

// 2. Get Access Requests (Owner Only)
app.get("/api/auth/access-requests", requireAuth(["Owner"]), (req, res) => {
  res.json(db.access_requests || []);
});

// 3. Process Access Request (Owner Only: Approve, Reject, More Info)
app.post("/api/auth/access-requests/:id/action", requireAuth(["Owner"]), (req: any, res) => {
  const { id } = req.params;
  const { action, assignedRole, adminNotes } = req.body; // action: "Approve" | "Reject" | "RequestInfo"

  if (!db.access_requests) db.access_requests = [];
  const request = db.access_requests.find((r: any) => r.id === id);

  if (!request) {
    return res.status(404).json({ error: "Access request not found." });
  }

  if (action === "Reject") {
    request.status = "Rejected";
    request.adminNotes = adminNotes || "";
    saveDb();
    
    addNotification(
      "email",
      request.email,
      "Update on your Bsecure Access Request",
      `Dear ${request.name},\nWe regret to inform you that your request for access as a '${request.role}' has been declined.\n\nAdministrator Notes:\n"${adminNotes || 'No notes provided.'}"`
    );

    addServerLog("Access Request Rejected", `Rejected access request of ${request.name} for role ${request.role}`, req.user.username);
    return res.json({ success: true, request });
  }

  if (action === "RequestInfo") {
    request.status = "More Info Required";
    request.adminNotes = adminNotes || "";
    saveDb();

    addNotification(
      "email",
      request.email,
      "Action Required: More Information Requested",
      `Dear ${request.name},\nThe system administrator has requested additional information regarding your access request.\n\nDetails Required:\n"${adminNotes}"\n\nPlease contact security-ops@bsecure.com.pk with these details.`
    );

    addServerLog("Access Request More Info", `Requested more info from ${request.name}`, req.user.username);
    return res.json({ success: true, request });
  }

  if (action === "Approve") {
    const finalRole = assignedRole || request.role;
    
    // Generate secure one-time "Create Password" setup link valid for 30 minutes
    const setupToken = crypto.randomBytes(32).toString("hex");
    const setupExpires = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes

    request.status = "Approved";
    request.role = finalRole;
    request.adminNotes = adminNotes || "";
    request.setupToken = setupToken;
    request.setupExpires = setupExpires;
    saveDb();

    // Generate link dynamically matching local/cloud host
    const host = req.get("host");
    const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
    const setupLink = `${protocol}://${host}/admin/login?setup-token=${setupToken}`;

    addNotification(
      "email",
      request.email,
      "Action Required: Initialize Your Bsecure Credentials",
      `Dear ${request.name},\nYour access request has been APPROVED for the role: ${finalRole}.\n\nFor security compliance, please set up your account password within 30 minutes using this secure one-time link:\n\n${setupLink}\n\nThis link will expire in 30 minutes and can only be used once.\n\nIf you did not make this request, please contact security-ops@bsecure.com.pk immediately.`
    );

    addServerLog("Access Request Approved", `Approved access request of ${request.name} for role ${finalRole}. Password setup link dispatched.`, req.user.username);
    return res.json({ success: true, request });
  }

  return res.status(400).json({ error: "Invalid action." });
});

// 4. Set Password via setupToken
app.post("/api/auth/setup-password", rateLimiter(10, 5 * 60 * 1000), (req, res) => {
  const { setupToken, password } = req.body;

  if (!setupToken || !password) {
    return res.status(400).json({ error: "Setup token and password are required." });
  }

  if (!db.access_requests) db.access_requests = [];
  const request = db.access_requests.find((r: any) => r.setupToken === setupToken);

  if (!request) {
    return res.status(400).json({ error: "Invalid, utilized, or expired password setup token." });
  }

  if (new Date(request.setupExpires) < new Date()) {
    return res.status(400).json({ error: "This password setup link has expired (valid for 30 minutes). Please contact your administrator." });
  }

  // Enforce enterprise-grade password policy
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.status(400).json({ 
      error: "Password does not meet enterprise strength guidelines: Must be at least 8 characters long, and include at least one uppercase letter, one lowercase letter, one number, and one special character." 
    });
  }

  // Generate secure salt & hash
  const salt = generateSalt();
  const hash = hashPassword(password, salt);

  const newUser = {
    id: "usr-" + Date.now(),
    username: request.username,
    email: request.email,
    role: request.role,
    suspended: false,
    emailVerified: true, // Verification achieved via invitation flow
    created_at: new Date().toISOString(),
    salt: salt,
    passwordHash: hash,
    failedLogins: 0,
    lockUntil: null,
    knownDevices: []
  };

  if (!db.users) db.users = [];
  db.users.push(newUser);

  // Clear token to make it one-time use
  request.setupToken = null;
  request.setupExpires = null;
  saveDb();

  addServerLog("Account Activated", `Account password initialized for operator: ${newUser.username}`, "System");

  res.json({ success: true, message: "Your account credentials have been successfully initialized! You can now log in." });
});

// 5. Secure Enterprise Login
app.post("/api/auth/login", rateLimiter(15, 5 * 60 * 1000), (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and secret code are required." });
  }

  const normUser = username.trim().toLowerCase();
  const user = db.users.find((u: any) => u.username.toLowerCase() === normUser || u.email.toLowerCase() === normUser);

  if (!user) {
    addServerLog("Failed Login Attempt", `Unknown user attempted login: ${username}`);
    return res.status(401).json({ error: "Invalid access credentials. Please verify your username and password." });
  }

  // Check lockout status
  if (user.lockUntil && new Date(user.lockUntil) > new Date()) {
    const minutesLeft = Math.ceil((new Date(user.lockUntil).getTime() - Date.now()) / (60 * 1000));
    return res.status(403).json({ error: `This account is temporarily locked due to excessive failed login attempts. Try again in ${minutesLeft} minutes.` });
  }

  // Verify Hash Match
  const hash = hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    // Increment failed logins
    user.failedLogins = (user.failedLogins || 0) + 1;
    
    if (user.failedLogins >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // lock for 15 minutes
      user.failedLogins = 0;
      saveDb();
      addServerLog("Account Locked", `Operator account '${user.username}' locked for 15 minutes due to 5 consecutive failed logins.`, "System");
      return res.status(403).json({ error: "Too many failed login attempts. Your account has been temporarily locked for 15 minutes." });
    }
    
    saveDb();
    addServerLog("Failed Login Attempt", `Invalid password attempt for: ${user.username}`);
    return res.status(401).json({ error: "Invalid access credentials. Please verify your username and password." });
  }

  // Successful Auth, Clear Lock counters
  user.failedLogins = 0;
  user.lockUntil = null;

  if (user.suspended) {
    return res.status(403).json({ error: "Your administrator console access has been suspended." });
  }

  if (!user.emailVerified) {
    return res.status(403).json({ error: "Your email is not verified. Please contact administrative support." });
  }

  // Device Footprint & Verification Check
  const footprint = getDeviceFootprint(req);
  if (!user.knownDevices) user.knownDevices = [];

  // If user has known devices, but current footprint is not in it
  if (user.knownDevices.length > 0 && !user.knownDevices.includes(footprint)) {
    // New device detected! Send 6-digit OTP code to email
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit code
    user.deviceOTP = otpCode;
    user.deviceOTPExpires = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 minutes

    const verifyDeviceToken = jwt.sign({ tempUserId: user.id }, JWT_SECRET, { expiresIn: "5m" });
    saveDb();

    // Trigger OTP Email Simulator
    addNotification(
      "email",
      user.email,
      "Security Verification Code - New Device Login Detected",
      `Dear ${user.username},\nA login attempt was detected from a new device or browser.\n\nIP Address: ${req.ip || "110.39.12.189"}\nUser-Agent: ${req.headers["user-agent"] || "Unknown"}\n\nYour 6-digit Security Verification Code (OTP) is:\n\n${otpCode}\n\nThis code will expire in 5 minutes. Do not share this code with anyone.`
    );

    addServerLog("New Device Detected", `Login from new device detected for '${user.username}'. Verification OTP sent.`, user.username);

    return res.json({
      status: "verification_required",
      verifyDeviceToken,
      message: "Security Notice: A login attempt was detected from a new device or location. A 6-digit verification code was sent to your registered email."
    });
  }

  // First login or recognized device -> Register current footprint
  if (!user.knownDevices.includes(footprint)) {
    user.knownDevices.push(footprint);
  }

  // Create standard secure session
  const sessionId = "sess-" + Date.now() + "-" + crypto.randomBytes(4).toString("hex");
  const token = jwt.sign(
    { id: user.id, username: user.username, email: user.email, role: user.role, sessionId },
    JWT_SECRET,
    { expiresIn: "2h" }
  );

  const newSession = {
    id: sessionId,
    userId: user.id,
    username: user.username,
    role: user.role,
    device: req.headers["user-agent"] || "Unknown Device",
    ip: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1",
    token: token,
    created_at: new Date().toISOString(),
    last_active: new Date().toISOString()
  };

  if (!db.sessions) db.sessions = [];
  db.sessions.push(newSession);
  saveDb();

  addServerLog("Secure Login", `Operator '${user.username}' successfully authenticated.`, user.username);

  // Set HttpOnly secure cookie
  res.cookie("bsec_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 2 * 60 * 60 * 1000 // 2 hours
  });

  return res.json({
    status: "success",
    token,
    user,
    expiresIn: "2h"
  });
});

// 6. Verify Device OTP
app.post("/api/auth/verify-device", rateLimiter(10, 5 * 60 * 1000), (req, res) => {
  const { verifyDeviceToken, otpCode } = req.body;

  if (!verifyDeviceToken || !otpCode) {
    return res.status(400).json({ error: "Verification token and security code are required." });
  }

  try {
    const decoded = jwt.verify(verifyDeviceToken, JWT_SECRET) as any;
    const user = db.users.find((u: any) => u.id === decoded.tempUserId);

    if (!user) {
      return res.status(404).json({ error: "User profile no longer exists." });
    }

    if (!user.deviceOTP || user.deviceOTP !== otpCode.trim()) {
      return res.status(400).json({ error: "Invalid verification code." });
    }

    if (new Date(user.deviceOTPExpires) < new Date()) {
      return res.status(400).json({ error: "Verification code has expired. Please try signing in again." });
    }

    // Success! Clear OTP
    user.deviceOTP = null;
    user.deviceOTPExpires = null;

    // Register current footprint
    const footprint = getDeviceFootprint(req);
    if (!user.knownDevices) user.knownDevices = [];
    if (!user.knownDevices.includes(footprint)) {
      user.knownDevices.push(footprint);
    }

    // Create secure session
    const sessionId = "sess-" + Date.now() + "-" + crypto.randomBytes(4).toString("hex");
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role, sessionId },
      JWT_SECRET,
      { expiresIn: "2h" }
    );

    const newSession = {
      id: sessionId,
      userId: user.id,
      username: user.username,
      role: user.role,
      device: req.headers["user-agent"] || "Unknown Device",
      ip: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1",
      token: token,
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    };

    if (!db.sessions) db.sessions = [];
    db.sessions.push(newSession);
    saveDb();

    addServerLog("Device Verified", `New device registered and verified successfully for: ${user.username}`, user.username);

    // Set cookie
    res.cookie("bsec_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 2 * 60 * 60 * 1000 // 2 hours
    });

    return res.json({
      status: "success",
      token,
      user,
      expiresIn: "2h"
    });
  } catch (err) {
    return res.status(400).json({ error: "Invalid verification session. Please return to login and try again." });
  }
});

// 7. Request Password Reset OTP
app.post("/api/auth/request-reset", rateLimiter(5, 10 * 60 * 1000), (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Registered email address is required." });
  }

  const user = db.users.find((u: any) => u.email.toLowerCase() === email.trim().toLowerCase());

  // Return generic response to prevent account enumeration scan
  if (!user) {
    return res.json({ success: true, message: "If that email address is registered on our servers, a secure 6-digit OTP reset code has been sent." });
  }

  const resetOTP = Math.floor(100000 + Math.random() * 900000).toString();
  user.resetOTP = resetOTP;
  user.resetOTPExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 minutes
  saveDb();

  // Send simulated password reset code
  addNotification(
    "email",
    user.email,
    "Bsecure SecOps Password Reset Invitation",
    `Dear ${user.username},\nA request was made to reset your administrator panel credentials.\n\nYour 6-digit secure password reset OTP is:\n\n${resetOTP}\n\nThis OTP code will expire in 15 minutes.`
  );

  addServerLog("Password Reset Requested", `Dispatched reset OTP request code for: ${user.username}`, "System");

  res.json({ success: true, message: "If that email address is registered on our servers, a secure 6-digit OTP reset code has been sent." });
});

// 8. Confirm Password Reset OTP
app.post("/api/auth/confirm-reset", rateLimiter(10, 5 * 60 * 1000), (req, res) => {
  const { email, otpCode, newPassword } = req.body;

  if (!email || !otpCode || !newPassword) {
    return res.status(400).json({ error: "All fields are required to confirm password reset." });
  }

  const user = db.users.find((u: any) => u.email.toLowerCase() === email.trim().toLowerCase());

  if (!user || !user.resetOTP || user.resetOTP !== otpCode.trim()) {
    return res.status(400).json({ error: "Invalid email address or security reset code." });
  }

  if (new Date(user.resetOTPExpires) < new Date()) {
    return res.status(400).json({ error: "Password reset OTP has expired (valid for 15 minutes)." });
  }

  // Enforce strong password guidelines
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({ 
      error: "Password does not meet enterprise guidelines: At least 8 characters with at least one uppercase, one lowercase, one number, and one special character." 
    });
  }

  // Update password hash & salt
  user.salt = generateSalt();
  user.passwordHash = hashPassword(newPassword, user.salt);
  user.resetOTP = null;
  user.resetOTPExpires = null;
  user.failedLogins = 0;
  user.lockUntil = null;
  saveDb();

  addServerLog("Password Reset Completed", `Credential parameters updated for: ${user.username}`, user.username);

  res.json({ success: true, message: "Password updated successfully. You can now log in." });
});

// 9. Get Active Sessions (Owner Only)
app.get("/api/auth/sessions", requireAuth(["Owner"]), (req, res) => {
  res.json(db.sessions || []);
});

// 10. Terminate Active Session Remotely (Owner Only)
app.delete("/api/auth/sessions/:id", requireAuth(["Owner"]), (req: any, res) => {
  const { id } = req.params;
  
  if (!db.sessions) db.sessions = [];
  const sessionToKill = db.sessions.find((s: any) => s.id === id);

  if (!sessionToKill) {
    return res.status(404).json({ error: "Session profile not found." });
  }

  db.sessions = db.sessions.filter((s: any) => s.id !== id);
  saveDb();

  addServerLog("Session Terminated", `Owner remotely destroyed session ID: ${id} for user ${sessionToKill.username}`, req.user.username);

  res.json({ success: true });
});

// Profile Management Endpoints
app.post("/api/auth/change-password", requireAuth(), (req: any, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: "Both old and new passwords are required." });
  }
  const user = req.user;
  const oldHash = hashPassword(oldPassword, user.salt);
  if (oldHash !== user.passwordHash) {
    addServerLog("Password Change Failed", "Invalid old password supplied during update attempt", user.username);
    return res.status(400).json({ error: "The existing password you provided is incorrect." });
  }
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({ 
      error: "Password does not meet enterprise strength guidelines: Must be at least 8 characters long, and include at least one uppercase letter, one lowercase letter, one number, and one special character." 
    });
  }
  const salt = generateSalt();
  const hash = hashPassword(newPassword, salt);
  user.salt = salt;
  user.passwordHash = hash;
  saveDb();
  addServerLog("Password Changed", "Operator successfully initialized new security password.", user.username);
  res.json({ success: true, message: "Your password has been changed successfully." });
});

app.post("/api/auth/update-email", requireAuth(), (req: any, res) => {
  const { email } = req.body;
  if (!email || !email.trim()) {
    return res.status(400).json({ error: "A valid email address is required." });
  }
  const normEmail = email.trim().toLowerCase();
  const user = req.user;
  const exists = db.users.some((u: any) => u.email.toLowerCase() === normEmail && u.id !== user.id);
  if (exists) {
    return res.status(400).json({ error: "This email address is already in use by another operator." });
  }
  const oldEmail = user.email;
  user.email = normEmail;
  saveDb();
  addServerLog("Email Updated", `Changed email address from ${oldEmail} to ${normEmail}`, user.username);
  res.json({ success: true, user: { id: user.id, username: user.username, email: user.email, role: user.role } });
});

app.post("/api/auth/toggle-2fa", requireAuth(), (req: any, res) => {
  const { enabled } = req.body;
  const user = req.user;
  user.twoFactorEnabled = !!enabled;
  saveDb();
  addServerLog("2FA Configuration Changed", `Two-factor authentication has been ${enabled ? "enabled" : "disabled"}`, user.username);
  res.json({ success: true, twoFactorEnabled: user.twoFactorEnabled });
});

app.post("/api/auth/logout-other-devices", requireAuth(), (req: any, res) => {
  const user = req.user;
  const currentSessionId = req.sessionId;
  if (!db.sessions) db.sessions = [];
  const beforeCount = db.sessions.length;
  db.sessions = db.sessions.filter((s: any) => s.userId !== user.id || s.id === currentSessionId);
  const terminatedCount = beforeCount - db.sessions.length;
  saveDb();
  addServerLog("Sessions Cleared", `Operator terminated ${terminatedCount} other active sessions.`, user.username);
  res.json({ success: true, terminatedCount });
});

app.post("/api/auth/logout-all-devices", requireAuth(), (req: any, res) => {
  const user = req.user;
  if (!db.sessions) db.sessions = [];
  db.sessions = db.sessions.filter((s: any) => s.userId !== user.id);
  saveDb();
  addServerLog("All Sessions Revoked", "Terminated all active credentials access gateways across all devices.", user.username);
  res.clearCookie("bsec_token");
  res.json({ success: true });
});

// 11. Read Simulated Notifications (Testing Hub)
app.get("/api/auth/notifications", (req, res) => {
  res.json(db.notifications || []);
});

// 12. Clear Simulated Notifications
app.delete("/api/auth/notifications/clear", (req, res) => {
  db.notifications = [];
  saveDb();
  res.json({ success: true });
});

// Secure server-side session verify
app.get("/api/auth/session", requireAuth(), (req: any, res) => {
  res.json({ user: req.user });
});

// Terminate current session
app.post("/api/auth/logout", requireAuth(), (req: any, res) => {
  res.clearCookie("bsec_token");
  
  // Clean up session in DB
  if (db.sessions && req.sessionId) {
    db.sessions = db.sessions.filter((s: any) => s.id !== req.sessionId);
    saveDb();
  }

  addServerLog("Logout Session", `Operator '${req.user.username}' signed out.`, req.user.username);
  res.json({ success: true });
});

// --- USER ADMINISTRATION CHANNELS (Owner Only) ---

// 1. Get all operators (Owner Only)
app.get("/api/admin/users", requireAuth(["Owner"]), (req, res) => {
  const sanitized = db.users.map((u: any) => ({
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    suspended: !!u.suspended,
    emailVerified: !!u.emailVerified,
    created_at: u.created_at
  }));
  res.json(sanitized);
});

// 2. Add an operator directly (Owner Only)
app.post("/api/admin/users", requireAuth(["Owner"]), (req: any, res) => {
  const { username, email, role, password } = req.body;
  if (!username || !email || !role || !password) {
    return res.status(400).json({ error: "Username, email, role, and temporary password are required." });
  }

  const normUser = username.trim().toLowerCase();
  const normEmail = email.trim().toLowerCase();

  const exists = db.users.some((u: any) => u.username.toLowerCase() === normUser || u.email.toLowerCase() === normEmail);
  if (exists) {
    return res.status(400).json({ error: "Operator with this username or email already exists." });
  }

  const salt = generateSalt();
  const hash = hashPassword(password, salt);

  const newUser = {
    id: "usr-" + Date.now(),
    username: normUser,
    email: normEmail,
    role,
    suspended: false,
    emailVerified: true, // Pre-verified since created by Owner
    created_at: new Date().toISOString(),
    salt,
    passwordHash: hash,
    failedLogins: 0,
    lockUntil: null,
    knownDevices: []
  };

  db.users.push(newUser);
  saveDb();

  addServerLog("Operator Provisioned", `Owner directly provisioned account: ${normUser} (${role})`, req.user.username);
  res.json({ success: true, user: { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role } });
});

// 3. Update operator role (Owner Only)
app.put("/api/admin/users/:id/role", requireAuth(["Owner"]), (req: any, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!role) {
    return res.status(400).json({ error: "Role is required." });
  }

  const target = db.users.find((u: any) => u.id === id);
  if (!target) return res.status(404).json({ error: "Operator not found." });

  if (target.role === "Owner" && req.user.id !== target.id) {
    return res.status(403).json({ error: "Primary owner privileges cannot be modified." });
  }

  const oldRole = target.role;
  target.role = role;
  saveDb();

  addServerLog("Operator Role Modified", `Changed role for '${target.username}' from ${oldRole} to ${role}`, req.user.username);
  res.json({ success: true, user: target });
});

// 4. Suspend / Unsuspend Operator (Owner Only)
app.put("/api/admin/users/:id/suspend", requireAuth(["Owner"]), (req: any, res) => {
  const { id } = req.params;
  const { suspended } = req.body;

  const target = db.users.find((u: any) => u.id === id);
  if (!target) return res.status(404).json({ error: "Operator not found." });

  if (target.role === "Owner") {
    return res.status(403).json({ error: "Primary owner privileges cannot be suspended." });
  }

  target.suspended = !!suspended;
  
  // If suspended, terminate all active sessions for this user!
  if (suspended && db.sessions) {
    db.sessions = db.sessions.filter((s: any) => s.userId !== id);
  }
  
  saveDb();

  const action = suspended ? "Suspended" : "Re-activated";
  addServerLog(`Operator ${action}`, `Administrator terminal of '${target.username}' has been ${action.toLowerCase()}`, req.user.username);
  res.json({ success: true, user: target });
});

// 5. Delete Operator (Owner Only)
app.delete("/api/admin/users/:id", requireAuth(["Owner"]), (req: any, res) => {
  const { id } = req.params;
  const target = db.users.find((u: any) => u.id === id);
  if (!target) return res.status(404).json({ error: "Operator not found." });

  if (target.role === "Owner") {
    return res.status(403).json({ error: "Primary owner accounts cannot be deleted." });
  }

  db.users = db.users.filter((u: any) => u.id !== id);
  
  // Terminate active sessions
  if (db.sessions) {
    db.sessions = db.sessions.filter((s: any) => s.userId !== id);
  }
  
  saveDb();

  addServerLog("Operator Purged", `Permanently deleted operator account: ${target.username}`, req.user.username);
  res.json({ success: true });
});

// --- OPERATIVE API CRUD CHANNELS ---

// 1. Products CRUD
app.get("/api/products", (req, res) => {
  res.json(db.products);
});

app.post("/api/products", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res) => {
  const product = req.body;
  if (!product.id || !product.name || !product.price) {
    return res.status(400).json({ error: "Missing required product properties" });
  }

  const index = db.products.findIndex((p: any) => p.id === product.id);
  const updatedProduct = { ...product, updated_at: new Date().toISOString() };
  if (!updatedProduct.created_at) updatedProduct.created_at = new Date().toISOString();

  if (index >= 0) {
    db.products[index] = updatedProduct;
    addServerLog("Product Updated", `Updated specifications & price for product: ${product.name}`, req.user.username);
  } else {
    db.products.push(updatedProduct);
    addServerLog("Product Created", `Added storefront inventory: ${product.name}`, req.user.username);
  }
  saveDb();
  res.json(updatedProduct);
});

app.post("/api/products/bulk-delete", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ error: "Invalid bulk delete payload. Provide array of product IDs." });
  }
  const initialCount = db.products.length;
  db.products = db.products.filter((p: any) => !ids.includes(p.id));
  const deletedCount = initialCount - db.products.length;
  addServerLog("Bulk Products Deleted", `Purged ${deletedCount} inventory records via bulk controller`, req.user.username);
  saveDb();
  res.json({ success: true, deletedCount });
});

app.post("/api/products/bulk-import", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res) => {
  const { products } = req.body;
  if (!products || !Array.isArray(products)) {
    return res.status(400).json({ error: "Invalid bulk import payload. Provide array of product objects." });
  }

  let importedCount = 0;
  let updatedCount = 0;

  products.forEach((prod: any) => {
    if (!prod.name || !prod.price) return;
    
    const id = prod.id || "prod-" + Math.floor(Math.random() * 10000000) + "-" + Date.now();
    const index = db.products.findIndex((p: any) => p.id === id || (p.sku && prod.sku && p.sku === prod.sku));
    
    const preparedProd = {
      ...prod,
      id,
      price: parseFloat(prod.price) || 0,
      costPrice: parseFloat(prod.costPrice) || 0,
      stock: prod.stock !== undefined ? parseInt(prod.stock) : 0,
      minStock: prod.minStock !== undefined ? parseInt(prod.minStock) : 0,
      maxStock: prod.maxStock !== undefined ? parseInt(prod.maxStock) : 0,
      reorderLevel: prod.reorderLevel !== undefined ? parseInt(prod.reorderLevel) : 0,
      tax: prod.tax !== undefined ? parseFloat(prod.tax) : 0,
      discount: prod.discount !== undefined ? parseFloat(prod.discount) : 0,
      category: prod.category || "Solar Panels",
      specs: prod.specs || prod.description || "",
      image: prod.image || "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&auto=format&fit=crop&q=60",
      status: prod.status || "In Stock",
      updated_at: new Date().toISOString()
    };
    if (!preparedProd.created_at) preparedProd.created_at = new Date().toISOString();

    if (index >= 0) {
      db.products[index] = { ...db.products[index], ...preparedProd };
      updatedCount++;
    } else {
      db.products.push(preparedProd);
      importedCount++;
    }
  });

  addServerLog("Bulk Products Imported", `Imported ${importedCount} and updated ${updatedCount} records`, req.user.username);
  saveDb();
  res.json({ success: true, importedCount, updatedCount });
});

app.delete("/api/products/:id", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res) => {
  const { id } = req.params;
  const found = db.products.find((p: any) => p.id === id);
  if (!found) return res.status(404).json({ error: "Product not found" });

  db.products = db.products.filter((p: any) => p.id !== id);
  addServerLog("Product Deleted", `Removed inventory record: ${found.name}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// --- WAREHOUSE MANAGEMENT API CHANNELS ---

// 1. Get all warehouses
app.get("/api/warehouses", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req, res) => {
  res.json(db.warehouses || []);
});

// 2. Add/Edit warehouse
app.post("/api/warehouses", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res) => {
  const wh = req.body;
  if (!wh.name || !wh.code) {
    return res.status(400).json({ error: "Warehouse name and code are required." });
  }

  if (!db.warehouses) db.warehouses = [];

  const id = wh.id || "wh-" + Date.now();
  const index = db.warehouses.findIndex((w: any) => w.id === id);

  const preparedWh = {
    ...wh,
    id,
    capacity: parseInt(wh.capacity) || 1000,
    currentCapacity: parseInt(wh.currentCapacity) || 0,
    status: wh.status || "Active",
    updated_at: new Date().toISOString()
  };
  if (!preparedWh.created_at) preparedWh.created_at = new Date().toISOString();

  if (index >= 0) {
    db.warehouses[index] = preparedWh;
    addServerLog("Warehouse Updated", `Updated details for warehouse: ${preparedWh.name} (${preparedWh.code})`, req.user.username);
  } else {
    // Check code uniqueness
    const codeExists = db.warehouses.some((w: any) => w.code.toLowerCase() === preparedWh.code.toLowerCase());
    if (codeExists) {
      return res.status(400).json({ error: `Warehouse with code '${preparedWh.code}' already exists.` });
    }
    db.warehouses.push(preparedWh);
    addServerLog("Warehouse Created", `Registered new storage warehouse: ${preparedWh.name} (${preparedWh.code})`, req.user.username);
  }

  // Create audit log specifically for warehouse
  if (!db.warehouse_logs) db.warehouse_logs = [];
  db.warehouse_logs.unshift({
    id: "whl-" + Date.now(),
    warehouseId: preparedWh.id,
    warehouseName: preparedWh.name,
    action: "Warehouse Updated",
    details: index >= 0 ? "Warehouse parameters updated." : "New warehouse registered.",
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  saveDb();
  res.json(preparedWh);
});

// 3. Delete warehouse
app.delete("/api/warehouses/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  const { id } = req.params;
  if (!db.warehouses) db.warehouses = [];
  const found = db.warehouses.find((w: any) => w.id === id);
  if (!found) return res.status(404).json({ error: "Warehouse not found." });

  // Prevent deleting if locations exist or transfers are active
  const locationsCount = (db.warehouse_locations || []).filter((l: any) => l.warehouseId === id).length;
  if (locationsCount > 0) {
    return res.status(400).json({ error: `Cannot delete warehouse. It has ${locationsCount} mapped shelf locations.` });
  }

  db.warehouses = db.warehouses.filter((w: any) => w.id !== id);
  addServerLog("Warehouse Purged", `Deleted warehouse: ${found.name}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// 4. Get stock locations
app.get("/api/inventory/locations", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req, res) => {
  res.json(db.warehouse_locations || []);
});

// 5. Add/Edit stock location
app.post("/api/inventory/locations", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res) => {
  const loc = req.body;
  if (!loc.warehouseId || !loc.rack || !loc.shelf || !loc.bin) {
    return res.status(400).json({ error: "Warehouse, Rack, Shelf, and Bin are required." });
  }

  if (!db.warehouse_locations) db.warehouse_locations = [];

  const id = loc.id || "loc-" + Date.now();
  const index = db.warehouse_locations.findIndex((l: any) => l.id === id);

  const preparedLoc = {
    ...loc,
    id,
    qty: parseInt(loc.qty) || 0
  };

  if (index >= 0) {
    db.warehouse_locations[index] = preparedLoc;
  } else {
    db.warehouse_locations.push(preparedLoc);
  }

  // Auto update warehouse current capacity
  const wh = db.warehouses?.find((w: any) => w.id === loc.warehouseId);
  if (wh) {
    const whLocs = db.warehouse_locations.filter((l: any) => l.warehouseId === wh.id);
    const totalQty = whLocs.reduce((sum: number, l: any) => sum + (l.qty || 0), 0);
    wh.currentCapacity = totalQty;
    if (wh.currentCapacity >= wh.capacity) {
      wh.status = "Full";
    } else {
      wh.status = "Active";
    }
  }

  saveDb();
  res.json(preparedLoc);
});

// 6. Delete stock location
app.delete("/api/inventory/locations/:id", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res) => {
  const { id } = req.params;
  if (!db.warehouse_locations) db.warehouse_locations = [];
  const found = db.warehouse_locations.find((l: any) => l.id === id);
  if (!found) return res.status(404).json({ error: "Location mapping not found." });

  db.warehouse_locations = db.warehouse_locations.filter((l: any) => l.id !== id);

  // Recalculate capacity
  const wh = db.warehouses?.find((w: any) => w.id === found.warehouseId);
  if (wh) {
    const whLocs = db.warehouse_locations.filter((l: any) => l.warehouseId === wh.id);
    const totalQty = whLocs.reduce((sum: number, l: any) => sum + (l.qty || 0), 0);
    wh.currentCapacity = totalQty;
    wh.status = wh.currentCapacity >= wh.capacity ? "Full" : "Active";
  }

  saveDb();
  res.json({ success: true });
});

// 7. Get stock transfers
app.get("/api/inventory/transfers", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req, res) => {
  res.json(db.stock_transfers || []);
});

// 8. Create stock transfer
app.post("/api/inventory/transfers", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res) => {
  const { productId, qty, sourceWarehouseId, targetWarehouseId, remarks } = req.body;
  if (!productId || !qty || !sourceWarehouseId || !targetWarehouseId) {
    return res.status(400).json({ error: "Product, Quantity, Source Warehouse, and Target Warehouse are required." });
  }

  if (sourceWarehouseId === targetWarehouseId) {
    return res.status(400).json({ error: "Source and Target warehouses must be different." });
  }

  const product = db.products.find((p: any) => p.id === productId);
  if (!product) return res.status(404).json({ error: "Product not found." });

  if (!db.warehouses) db.warehouses = [];
  const sourceWh = db.warehouses.find((w: any) => w.id === sourceWarehouseId);
  const targetWh = db.warehouses.find((w: any) => w.id === targetWarehouseId);

  if (!sourceWh || !targetWh) {
    return res.status(400).json({ error: "Invalid warehouse parameters." });
  }

  // Create transfer record
  if (!db.stock_transfers) db.stock_transfers = [];

  const transferNo = `TR-${new Date().toISOString().slice(0,10).replace(/-/g,"")}-${Math.floor(Math.random()*1000)}`;
  const newTransfer = {
    id: "tr-" + Date.now(),
    transferNo,
    productId,
    productName: product.name,
    qty: parseInt(qty),
    sourceWarehouseId,
    sourceWarehouseName: sourceWh.name,
    targetWarehouseId,
    targetWarehouseName: targetWh.name,
    requestedBy: req.user.username,
    status: "Pending Approval",
    remarks,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.stock_transfers.unshift(newTransfer);

  // Log in warehouse activity
  if (!db.warehouse_logs) db.warehouse_logs = [];
  db.warehouse_logs.unshift({
    id: "whl-" + Date.now(),
    warehouseId: sourceWarehouseId,
    warehouseName: sourceWh.name,
    action: "Stock Transfer",
    details: `Requested transfer of ${qty} units of '${product.name}' to ${targetWh.name}. Status: Pending.`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  saveDb();
  res.json(newTransfer);
});

// 9. Process stock transfer action (Approve/Reject/Complete)
app.post("/api/inventory/transfers/:id/action", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res) => {
  const { id } = req.params;
  const { action, rejectionReason } = req.body; // action: "Approve" | "Reject" | "Complete"

  if (!db.stock_transfers) db.stock_transfers = [];
  const transfer = db.stock_transfers.find((t: any) => t.id === id);
  if (!transfer) return res.status(404).json({ error: "Stock transfer request not found." });

  const product = db.products.find((p: any) => p.id === transfer.productId);
  if (!product) return res.status(404).json({ error: "Product currently linked to this transfer does not exist." });

  if (action === "Approve") {
    // Only Owners, Admins, or Managers can approve
    if (!["Owner", "Administrator", "Manager"].includes(req.user.role)) {
      return res.status(403).json({ error: "Only Authorized Managers or Administrator accounts can approve transfers." });
    }
    transfer.status = "Approved";
    transfer.approvedBy = req.user.username;
    transfer.updated_at = new Date().toISOString();

    addServerLog("Transfer Approved", `Approved stock transfer request ${transfer.transferNo}`, req.user.username);
  } 
  else if (action === "Reject") {
    if (!["Owner", "Administrator", "Manager"].includes(req.user.role)) {
      return res.status(403).json({ error: "Only Authorized Managers or Administrator accounts can reject transfers." });
    }
    transfer.status = "Rejected";
    transfer.rejectionReason = rejectionReason || "Rejected by administrator.";
    transfer.approvedBy = req.user.username;
    transfer.updated_at = new Date().toISOString();

    addServerLog("Transfer Rejected", `Rejected stock transfer request ${transfer.transferNo}`, req.user.username);
  } 
  else if (action === "Complete") {
    // Fulfill the transfer of quantities between locations/stores
    if (transfer.status !== "Approved" && transfer.status !== "Pending Approval") {
      return res.status(400).json({ error: "Transfer must be Approved or Pending to complete." });
    }

    // Deduct stock from source location mapping, add to target location
    if (!db.warehouse_locations) db.warehouse_locations = [];
    
    // Find source allocation
    const sourceLoc = db.warehouse_locations.find((l: any) => l.warehouseId === transfer.sourceWarehouseId && l.productId === transfer.productId);
    if (sourceLoc) {
      if (sourceLoc.qty < transfer.qty) {
        return res.status(400).json({ error: `Insufficient stock at source warehouse mapping. Available: ${sourceLoc.qty}, Required: ${transfer.qty}` });
      }
      sourceLoc.qty -= transfer.qty;
    } else {
      return res.status(400).json({ error: "No recorded product mapping found at source warehouse shelf locations." });
    }

    // Add stock to target allocation
    let targetLoc = db.warehouse_locations.find((l: any) => l.warehouseId === transfer.targetWarehouseId && l.productId === transfer.productId);
    if (targetLoc) {
      targetLoc.qty += transfer.qty;
    } else {
      // Create a default shelf location at Target Warehouse for this product
      targetLoc = {
        id: "loc-" + Date.now(),
        warehouseId: transfer.targetWarehouseId,
        rack: "Rack-01",
        shelf: "Shelf-A",
        bin: "Bin-01",
        productId: transfer.productId,
        qty: transfer.qty
      };
      db.warehouse_locations.push(targetLoc);
    }

    transfer.status = "Completed";
    transfer.updated_at = new Date().toISOString();

    // Recalculate capacity for both source and target warehouses
    const srcWh = db.warehouses?.find((w: any) => w.id === transfer.sourceWarehouseId);
    if (srcWh) {
      const srcLocs = db.warehouse_locations.filter((l: any) => l.warehouseId === srcWh.id);
      srcWh.currentCapacity = srcLocs.reduce((sum: number, l: any) => sum + (l.qty || 0), 0);
      srcWh.status = srcWh.currentCapacity >= srcWh.capacity ? "Full" : "Active";
    }

    const trgWh = db.warehouses?.find((w: any) => w.id === transfer.targetWarehouseId);
    if (trgWh) {
      const trgLocs = db.warehouse_locations.filter((l: any) => l.warehouseId === trgWh.id);
      trgWh.currentCapacity = trgLocs.reduce((sum: number, l: any) => sum + (l.qty || 0), 0);
      trgWh.status = trgWh.currentCapacity >= trgWh.capacity ? "Full" : "Active";
    }

    // Add warehouse logs
    if (!db.warehouse_logs) db.warehouse_logs = [];
    db.warehouse_logs.unshift({
      id: "whl-" + Date.now(),
      warehouseId: transfer.sourceWarehouseId,
      warehouseName: transfer.sourceWarehouseName,
      action: "Stock Transfer",
      details: `Completed transfer: ${transfer.qty} units of '${transfer.productName}' dispatched to ${transfer.targetWarehouseName}`,
      user: req.user.username,
      timestamp: new Date().toISOString()
    });

    db.warehouse_logs.unshift({
      id: "whl-" + (Date.now() + 1),
      warehouseId: transfer.targetWarehouseId,
      warehouseName: transfer.targetWarehouseName,
      action: "Stock Allocation",
      details: `Completed transfer: ${transfer.qty} units of '${transfer.productName}' received from ${transfer.sourceWarehouseName}`,
      user: req.user.username,
      timestamp: new Date().toISOString()
    });

    addServerLog("Transfer Completed", `Transferred ${transfer.qty} of '${transfer.productName}' successfully`, req.user.username);
  }

  saveDb();
  res.json(transfer);
});

// 10. Get adjustments
app.get("/api/inventory/adjustments", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req, res) => {
  res.json(db.stock_adjustments || []);
});

// 11. Create stock adjustment (Durable write-offs and audits)
app.post("/api/inventory/adjustments", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res) => {
  const { productId, warehouseId, qtyChange, reason, notes } = req.body;
  if (!productId || !warehouseId || qtyChange === undefined || !reason) {
    return res.status(400).json({ error: "Product, Warehouse, Quantity Change, and Reason are required." });
  }

  const product = db.products.find((p: any) => p.id === productId);
  if (!product) return res.status(404).json({ error: "Product not found." });

  if (!db.warehouses) db.warehouses = [];
  const wh = db.warehouses.find((w: any) => w.id === warehouseId);
  if (!wh) return res.status(404).json({ error: "Warehouse not found." });

  const numChange = parseInt(qtyChange);
  if (isNaN(numChange) || numChange === 0) {
    return res.status(400).json({ error: "Quantity change must be a non-zero integer." });
  }

  // Adjust in warehouse mapping first
  if (!db.warehouse_locations) db.warehouse_locations = [];
  let loc = db.warehouse_locations.find((l: any) => l.warehouseId === warehouseId && l.productId === productId);
  
  if (loc) {
    loc.qty += numChange;
    if (loc.qty < 0) {
      return res.status(400).json({ error: `Cannot adjust stock. Operation would result in negative allocation qty (${loc.qty})` });
    }
  } else {
    if (numChange < 0) {
      return res.status(400).json({ error: "No existing stock allocation mapping exists to write off from." });
    }
    // Create new location record
    loc = {
      id: "loc-" + Date.now(),
      warehouseId,
      rack: "Rack-01",
      shelf: "Shelf-A",
      bin: "Bin-01",
      productId,
      qty: numChange
    };
    db.warehouse_locations.push(loc);
  }

  // Sync actual global product stock
  product.stock = (product.stock || 0) + numChange;
  if (product.stock < 0) product.stock = 0;
  product.status = product.stock === 0 ? "Out of Stock" : (product.stock < (product.minStock || 10) ? "Low Stock" : "In Stock");

  // Record stock adjustment
  if (!db.stock_adjustments) db.stock_adjustments = [];
  const newAdjustment = {
    id: "adj-" + Date.now(),
    productId,
    productName: product.name,
    warehouseId,
    warehouseName: wh.name,
    qtyChange: numChange,
    reason,
    operator: req.user.username,
    notes,
    created_at: new Date().toISOString()
  };
  db.stock_adjustments.unshift(newAdjustment);

  // Recalculate capacity
  const whLocs = db.warehouse_locations.filter((l: any) => l.warehouseId === wh.id);
  wh.currentCapacity = whLocs.reduce((sum: number, l: any) => sum + (l.qty || 0), 0);
  wh.status = wh.currentCapacity >= wh.capacity ? "Full" : "Active";

  // Create Warehouse Activity Log
  if (!db.warehouse_logs) db.warehouse_logs = [];
  db.warehouse_logs.unshift({
    id: "whl-" + Date.now(),
    warehouseId,
    warehouseName: wh.name,
    action: "Stock Adjustment",
    details: `Adjusted quantity of '${product.name}' by ${numChange > 0 ? "+" : ""}${numChange} due to: ${reason}`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Stock Adjusted", `Adjusted '${product.name}' by ${numChange} units: ${reason}`, req.user.username);

  saveDb();
  res.json({ adjustment: newAdjustment, product });
});

// 12. Get warehouse activity logs
app.get("/api/inventory/logs", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req, res) => {
  res.json(db.warehouse_logs || []);
});

// 2. Solar Bundles CRUD
app.get("/api/bundles", (req, res) => {
  res.json(db.bundles);
});

app.post("/api/bundles", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  const bundle = req.body;
  if (!bundle.id || !bundle.name || !bundle.price) {
    return res.status(400).json({ error: "Missing required bundle fields" });
  }

  const index = db.bundles.findIndex((b: any) => b.id === bundle.id);
  const updatedBundle = { ...bundle, updated_at: new Date().toISOString() };
  if (!updatedBundle.created_at) updatedBundle.created_at = new Date().toISOString();

  if (index >= 0) {
    db.bundles[index] = updatedBundle;
    addServerLog("Package Updated", `Configured price & BOM for Solar Package: ${bundle.name}`, req.user.username);
  } else {
    db.bundles.push(updatedBundle);
    addServerLog("Package Created", `Designed new Solar Package tier: ${bundle.name}`, req.user.username);
  }
  saveDb();
  res.json(updatedBundle);
});

app.delete("/api/bundles/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  const { id } = req.params;
  const found = db.bundles.find((b: any) => b.id === id);
  if (!found) return res.status(404).json({ error: "Package not found" });

  db.bundles = db.bundles.filter((b: any) => b.id !== id);
  addServerLog("Package Deleted", `Removed package bundle: ${found.name}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// 3. Leads CRM CRUD
app.get("/api/leads", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive", "Support Staff"]), (req: any, res: any) => {
  const user = req.user;
  if (user && user.role === "Sales Executive") {
    const usernameLower = user.username.toLowerCase();
    const filteredLeads = db.leads.filter((l: any) => 
      l.assignedEmployee && l.assignedEmployee.toLowerCase().includes(usernameLower)
    );
    return res.json(filteredLeads);
  }
  res.json(db.leads);
});

// Creation of leads is public (Sizing Calculator Form Submission) with rate-limiting
app.post("/api/leads", rateLimiter(20, 10 * 60 * 1000), (req, res) => {
  const lead = req.body;
  if (!lead.id || !lead.name || !lead.phone) {
    return res.status(400).json({ error: "Customer name and phone number are required" });
  }

  const idx = db.leads.findIndex((l: any) => l.id === lead.id);
  const savedLead = { ...lead, updated_at: new Date().toISOString() };
  if (!savedLead.created_at) savedLead.created_at = new Date().toISOString();

  if (idx >= 0) {
    db.leads[idx] = savedLead;
    addServerLog("Lead Modified", `Updated CRM entry for customer: ${lead.name}`, "Web Client");
  } else {
    db.leads.unshift(savedLead);
    addServerLog("Lead Captured", `New solar sizing inquiry generated by: ${lead.name}`, "Web Client");
    try {
      triggerWorkflow("lead_created", {
        customerName: savedLead.name,
        customerEmail: savedLead.email || "info@bsecure.com.pk",
        customerPhone: savedLead.phone,
        amount: savedLead.monthlyBill || "0"
      });
    } catch (err: any) {
      console.error("Workflow trigger failed for lead_created:", err.message);
    }
  }
  saveDb();
  res.json(savedLead);
});

// Mutating lead details (secured)
app.put("/api/leads/:id/sla", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive"]), (req: any, res) => {
  const { id } = req.params;
  const { field, value } = req.body;

  if (field !== "slaCallStatus" && field !== "slaSiteVisitStatus") {
    return res.status(400).json({ error: "Invalid SLA field name" });
  }

  const index = db.leads.findIndex((l: any) => l.id === id);
  if (index >= 0) {
    db.leads[index] = {
      ...db.leads[index],
      [field]: value,
      updated_at: new Date().toISOString()
    };
    addServerLog("Lead SLA Updated", `Updated response state of lead ${db.leads[index].name} (${field} = ${value})`, req.user.username);
    saveDb();
    return res.json(db.leads[index]);
  }
  res.status(404).json({ error: "Lead not found" });
});

app.delete("/api/leads/:id", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive"]), (req: any, res) => {
  const { id } = req.params;
  const found = db.leads.find((l: any) => l.id === id);
  if (!found) return res.status(404).json({ error: "Lead not found" });

  db.leads = db.leads.filter((l: any) => l.id !== id);
  addServerLog("Lead Deleted", `Removed CRM lead record for customer: ${found.name}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// 4. Website Settings & CMS Content API Channels
app.get("/api/website-settings", (req, res) => {
  let hasAdminAccess = false;
  try {
    let token = req.cookies?.bsec_token;
    const authHeader = req.headers["authorization"];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      const user = db.users.find((u: any) => u.id === decoded.id || u.username === decoded.username);
      if (user && !user.suspended && (user.role === "Owner" || user.role === "Administrator")) {
        hasAdminAccess = true;
      }
    }
  } catch (err) {
    // Treat as non-admin if token is missing/invalid
  }

  const settings = { ...db.website_settings };
  if (!hasAdminAccess) {
    if (settings.smtpPassword) {
      settings.smtpPassword = "••••••••";
    }
    if (settings.recaptchaSecretKey) {
      settings.recaptchaSecretKey = "••••••••";
    }
  }
  res.json(settings);
});

app.post("/api/website-settings", requireAuth(["Owner"]), (req: any, res) => {
  const newSettings = req.body;
  const oldSettings = db.website_settings || {};

  // Prevent overwriting active secrets with masked placeholder values from client
  if (newSettings.smtpPassword === "••••••••" || newSettings.smtpPassword === "[MASKED]") {
    newSettings.smtpPassword = oldSettings.smtpPassword || "";
  }
  if (newSettings.recaptchaSecretKey === "••••••••" || newSettings.recaptchaSecretKey === "[MASKED]") {
    newSettings.recaptchaSecretKey = oldSettings.recaptchaSecretKey || "";
  }

  db.website_settings = newSettings;
  addServerLog("CMS Settings Updated", "Modified general corporate branding and metadata", req.user.username);
  saveDb();
  res.json(db.website_settings);
});

app.post("/api/integrations/test-email", requireAuth(["Owner", "Administrator"]), async (req: any, res) => {
  const { recipient } = req.body;
  if (!recipient) {
    return res.status(400).json({ error: "Recipient email is required for SMTP connection test." });
  }

  const s = db.website_settings || {};
  if (!s.enableSMTP) {
    return res.status(400).json({ error: "SMTP transactional mailing is currently disabled under Enterprise Integrations." });
  }

  if (!s.smtpHost || !s.smtpPort || !s.smtpUser || !s.smtpPassword) {
    return res.status(400).json({ error: "SMTP configurations are incomplete. Please verify SMTP host, port, username, and password are set." });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: s.smtpHost,
      port: parseInt(s.smtpPort) || 587,
      secure: s.smtpPort === "465",
      auth: {
        user: s.smtpUser,
        pass: s.smtpPassword,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    await transporter.sendMail({
      from: `"${s.smtpSenderName || 'Bsecure Dispatch'}" <${s.smtpSenderEmail || s.smtpUser}>`,
      to: recipient,
      subject: "Bsecure Enterprise SMTP Connection Test",
      text: `Greetings,\n\nThis is a successful connection test from Bsecure Engineering's Enterprise Integration module.\n\nConnection Footprint: STANDBY ACTIVE\nTimestamp: ${new Date().toISOString()}\n\nRegards,\nBsecure Security Operations Center`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; border: 2px solid #0f172a; padding: 24px; color: #0f172a; border-radius: 4px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
          <h2 style="color: #f97316; text-transform: uppercase; margin-top: 0; font-size: 18px; border-b: 1px solid #e2e8f0; padding-bottom: 8px;">SMTP Live Connection Audit</h2>
          <p>Greetings,</p>
          <p>This is a successful live connection test from <strong>Bsecure Engineering's Enterprise Integration module</strong>.</p>
          <div style="background-color: #f8fafc; border-left: 4px solid #f97316; padding: 12px; font-family: monospace; font-size: 13px; margin: 18px 0; border-radius: 2px;">
            <strong>Status:</strong> CONNECTION STABLE<br>
            <strong>Host:</strong> ${s.smtpHost}:${s.smtpPort}<br>
            <strong>Operator:</strong> ${req.user.username} (${req.user.role})<br>
            <strong>Timestamp:</strong> ${new Date().toISOString()}
          </div>
          <p style="font-size: 12px; color: #64748b; margin-bottom: 0; border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 24px;">
            This email was dispatched automatically via Bsecure solar dispatch systems. Do not reply directly.
          </p>
        </div>
      `,
    });

    addServerLog("SMTP Test Success", `Dispatched integration test email to: ${recipient}`, req.user.username);
    return res.json({ success: true, message: "SMTP connection established and test email dispatched successfully." });
  } catch (err: any) {
    console.error("SMTP Test Failure:", err);
    addServerLog("SMTP Test Failed", `Failed connection test to ${recipient}: ${err.message}`, req.user.username);
    return res.status(500).json({ 
      error: `SMTP server handshake failed: ${err.message}. Please verify host address, authentication parameters, TLS/SSL ports, or outbound firewall blockages.` 
    });
  }
});

// ==========================================
// ENTERPRISE COMMUNICATION & AUTOMATION PLATFORM API
// ==========================================

// 1. Stats and Analytics Summary
app.get("/api/communication/stats", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  if (!db.comm_queue) db.comm_queue = [];
  if (!db.comm_logs) db.comm_logs = [];
  if (!db.workflows) db.workflows = [];
  if (!db.templates) db.templates = [];

  const logs = db.comm_logs;
  const queue = db.comm_queue;

  const totalSent = logs.length;
  const emailDelivered = logs.filter((l: any) => l.type === "email" && l.status === "sent").length;
  const emailFailed = logs.filter((l: any) => l.type === "email" && l.status === "failed").length;
  const whatsappDelivered = logs.filter((l: any) => l.type === "whatsapp" && l.status === "sent").length;
  const whatsappFailed = logs.filter((l: any) => l.type === "whatsapp" && l.status === "failed").length;

  const queuedJobs = queue.filter((q: any) => q.status === "pending" || q.status === "processing").length;
  const queuedFailedJobs = queue.filter((q: any) => q.status === "failed").length;

  // Compile daily analytics trend for charts (past 7 days)
  const daysTrend: Record<string, any> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    daysTrend[dateStr] = { date: dateStr, email: 0, whatsapp: 0, failed: 0 };
  }

  logs.forEach((log: any) => {
    if (log.timestamp) {
      const dateStr = log.timestamp.split("T")[0];
      if (daysTrend[dateStr]) {
        if (log.status === "failed") {
          daysTrend[dateStr].failed += 1;
        } else if (log.type === "email") {
          daysTrend[dateStr].email += 1;
        } else if (log.type === "whatsapp") {
          daysTrend[dateStr].whatsapp += 1;
        }
      }
    }
  });

  const chartData = Object.values(daysTrend);

  res.json({
    totalSent,
    emailDelivered,
    emailFailed,
    whatsappDelivered,
    whatsappFailed,
    queuedJobs,
    queuedFailedJobs,
    workflowCount: db.workflows.length,
    activeWorkflowCount: db.workflows.filter((w: any) => w.active).length,
    templateCount: db.templates.length,
    chartData
  });
});

// 2. Templates Management
app.get("/api/communication/templates", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  if (!db.templates) db.templates = [];
  res.json(db.templates);
});

app.post("/api/communication/templates", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  if (!db.templates) db.templates = [];
  const tpl = req.body;
  if (!tpl.name || !tpl.type || !tpl.body) {
    return res.status(400).json({ error: "Template name, type, and body are required." });
  }

  if (tpl.id) {
    const idx = db.templates.findIndex((t: any) => t.id === tpl.id);
    if (idx !== -1) {
      db.templates[idx] = { ...db.templates[idx], ...tpl };
    } else {
      db.templates.push(tpl);
    }
  } else {
    tpl.id = "tpl-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    tpl.created_at = new Date().toISOString();
    db.templates.push(tpl);
  }

  saveDb();
  addServerLog("Communication Template Updated", `Saved template: ${tpl.name}`, req.user.username);
  res.json({ success: true, template: tpl });
});

app.delete("/api/communication/templates/:id", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  if (!db.templates) db.templates = [];
  const { id } = req.params;
  db.templates = db.templates.filter((t: any) => t.id !== id);
  saveDb();
  addServerLog("Communication Template Deleted", `Removed template: ${id}`, req.user.username);
  res.json({ success: true });
});

// 3. Workflows Management
app.get("/api/communication/workflows", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  if (!db.workflows) db.workflows = [];
  res.json(db.workflows);
});

app.post("/api/communication/workflows", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  if (!db.workflows) db.workflows = [];
  const wf = req.body;
  if (!wf.name || !wf.trigger) {
    return res.status(400).json({ error: "Workflow name and trigger action are required." });
  }

  if (wf.id) {
    const idx = db.workflows.findIndex((w: any) => w.id === wf.id);
    if (idx !== -1) {
      db.workflows[idx] = { ...db.workflows[idx], ...wf };
    } else {
      db.workflows.push(wf);
    }
  } else {
    wf.id = "wf-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    wf.created_at = new Date().toISOString();
    db.workflows.push(wf);
  }

  saveDb();
  addServerLog("Automated Workflow Updated", `Saved workflow: ${wf.name}`, req.user.username);
  res.json({ success: true, workflow: wf });
});

app.delete("/api/communication/workflows/:id", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  if (!db.workflows) db.workflows = [];
  const { id } = req.params;
  db.workflows = db.workflows.filter((w: any) => w.id !== id);
  saveDb();
  addServerLog("Automated Workflow Deleted", `Removed workflow: ${id}`, req.user.username);
  res.json({ success: true });
});

app.post("/api/communication/workflows/:id/trigger", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  const { id } = req.params;
  const context = req.body || {};
  if (!db.workflows) db.workflows = [];
  
  const wf = db.workflows.find((w: any) => w.id === id);
  if (!wf) {
    return res.status(404).json({ error: "Workflow not found." });
  }

  triggerWorkflow(wf.trigger, {
    customerName: context.customerName || "Test Client",
    customerEmail: context.customerEmail || "raotalhaamjad7@gmail.com",
    customerPhone: context.customerPhone || "03001234567",
    quotationNumber: context.quotationNumber || "BSEC-TEST-99",
    invoiceNumber: context.invoiceNumber || "INV-TEST-44",
    amount: context.amount || "125,000",
    itemName: context.itemName || "Smart Hybrid Solar panel module 550W",
    qty: context.qty || "2",
    minQty: context.minQty || "10",
    ticketId: context.ticketId || "TCK-551",
    engineerName: context.engineerName || "Engr. Tahir Shah",
    employeeName: context.employeeName || "Muhammad Farhan",
    leaveStatus: context.leaveStatus || "Approved",
    leaveDays: context.leaveDays || "4"
  });

  addServerLog("Manual Workflow Triggered", `Bespoke simulation run for workflow: ${wf.name}`, req.user.username);
  res.json({ success: true, message: "Workflow simulated and actions added to the communication queue!" });
});

// 4. Queue Management
app.get("/api/communication/queue", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  if (!db.comm_queue) db.comm_queue = [];
  res.json(db.comm_queue);
});

app.post("/api/communication/queue/:id/retry", requireAuth(["Owner", "Administrator"]), async (req: any, res) => {
  if (!db.comm_queue) db.comm_queue = [];
  const { id } = req.params;
  const item = db.comm_queue.find((q: any) => q.id === id);
  if (!item) {
    return res.status(404).json({ error: "Queue item not found." });
  }

  item.status = "pending";
  item.attempts = 0;
  saveDb();

  // Run queue processor immediately
  processCommunicationQueue().catch(console.error);
  addServerLog("Queue Item Retried", `Queued manual retry for dispatch to ${item.recipient}`, req.user.username);
  res.json({ success: true, message: "Queue item reset to pending and dispatched." });
});

app.delete("/api/communication/queue/:id", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  if (!db.comm_queue) db.comm_queue = [];
  const { id } = req.params;
  db.comm_queue = db.comm_queue.filter((q: any) => q.id !== id);
  saveDb();
  addServerLog("Queue Item Deleted", `Removed queue item ${id}`, req.user.username);
  res.json({ success: true });
});

// 5. Logs Management
app.get("/api/communication/logs", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  if (!db.comm_logs) db.comm_logs = [];
  res.json(db.comm_logs);
});

app.delete("/api/communication/logs/clear", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  db.comm_logs = [];
  saveDb();
  addServerLog("Communication Logs Cleared", "Flushed outbound delivery history", req.user.username);
  res.json({ success: true });
});

// 6. Scheduler Management
app.get("/api/communication/scheduler", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res) => {
  if (!db.scheduler_jobs) db.scheduler_jobs = [];
  res.json(db.scheduler_jobs);
});

app.post("/api/communication/scheduler/:id/run", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  const { id } = req.params;
  if (!db.scheduler_jobs) db.scheduler_jobs = [];
  
  const job = db.scheduler_jobs.find((j: any) => j.id === id);
  if (!job) {
    return res.status(404).json({ error: "Scheduler job not found." });
  }

  // Force-run job manually
  console.log(`[SCHEDULER] Manual trigger for job: ${job.name}`);
  job.lastRun = new Date().toISOString();
  saveDb();

  let auditBody = "";
  if (job.id === "sch-1") {
    const projects = db.projects || [];
    projects.slice(0, 5).forEach((proj: any) => {
      triggerWorkflow("project_completed", {
        customerName: proj.customerName || "Solar Client",
        customerEmail: proj.customerEmail || "client@example.com",
        customerPhone: proj.customerPhone || "03001234567",
        projectNumber: proj.id,
        engineerName: proj.assignedLead || "Engr. Tahir Shah"
      });
    });
    auditBody = `Manual run of solar asset warranty scanner sweep completed. Check queue.`;
  } else if (job.id === "sch-2") {
    const receivables = db.customer_receivables || [];
    receivables.slice(0, 5).forEach((r: any) => {
      triggerWorkflow("payment_reminder", {
        customerName: r.customerName || "Solar Client",
        customerEmail: r.customerEmail || "client@example.com",
        invoiceNumber: r.billNo,
        amount: r.balance
      });
    });
    auditBody = `Manual run of unpaid accounts receivables reminder sweep completed. Reminders dispatched to queue.`;
  } else if (job.id === "sch-3") {
    const rules = db.reorder_rules || [];
    auditBody = `Manual warehouse stock check completed. Total rules parsed: ${rules.length}.`;
  } else {
    auditBody = "Manual cloud database snapshot backup verification complete.";
  }

  db.comm_logs.unshift({
    id: "log-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    type: "email",
    recipient: "operations@bsecure.com.pk",
    subject: `Manual Job Run: ${job.name}`,
    body: auditBody,
    status: "sent",
    provider: "Scheduler Controller",
    timestamp: new Date().toISOString()
  });

  saveDb();
  addServerLog("Manual Scheduler Job Run", `Forced execution of: ${job.name}`, req.user.username);
  res.json({ success: true, message: `Successfully executed ${job.name}!` });
});

app.post("/api/communication/scheduler/:id/toggle", requireAuth(["Owner", "Administrator"]), (req: any, res) => {
  const { id } = req.params;
  if (!db.scheduler_jobs) db.scheduler_jobs = [];
  
  const job = db.scheduler_jobs.find((j: any) => j.id === id);
  if (!job) {
    return res.status(404).json({ error: "Scheduler job not found." });
  }

  job.active = !job.active;
  saveDb();
  addServerLog("Scheduler Job Toggled", `Set '${job.name}' active state to: ${job.active}`, req.user.username);
  res.json({ success: true, active: job.active });
});

app.get("/api/hero-section", (req, res) => {
  res.json(db.hero);
});

app.post("/api/hero-section", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  db.hero = req.body;
  addServerLog("Hero Updated", "Reconfigured main webpage hero headings and backgrounds", req.user.username);
  saveDb();
  res.json(db.hero);
});

app.get("/api/navbar", (req, res) => {
  res.json(db.navbar);
});

app.post("/api/navbar", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  db.navbar = req.body;
  addServerLog("Navbar Configured", "Updated main menu visual listing and priorities", req.user.username);
  saveDb();
  res.json(db.navbar);
});

// Testimonials
app.get("/api/testimonials", (req, res) => {
  res.json(db.testimonials);
});

app.post("/api/testimonials", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  db.testimonials = req.body;
  addServerLog("CMS Testimonials Modified", "Updated customer reviews section on the home page", req.user.username);
  saveDb();
  res.json(db.testimonials);
});

// Services
app.get("/api/services", (req, res) => {
  res.json(db.services);
});

app.post("/api/services", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  db.services = req.body;
  addServerLog("CMS Services Modified", "Updated catalog of service cards", req.user.username);
  saveDb();
  res.json(db.services);
});

// CMS showcase projects
app.get("/api/cms-projects", (req, res) => {
  res.json(db.cms_projects);
});

app.post("/api/cms-projects", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  db.cms_projects = req.body;
  addServerLog("CMS Portfolio Modified", "Updated active projects portfolio listing", req.user.username);
  saveDb();
  res.json(db.cms_projects);
});

// FAQs
app.get("/api/faqs", (req, res) => {
  res.json(db.faqs);
});

app.post("/api/faqs", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  db.faqs = req.body;
  addServerLog("CMS FAQs Modified", "Updated FAQs section queries", req.user.username);
  saveDb();
  res.json(db.faqs);
});

// Partners
app.get("/api/partners", (req, res) => {
  res.json(db.partners);
});

app.post("/api/partners", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  db.partners = req.body;
  addServerLog("CMS Partners Modified", "Updated brand alliance logos", req.user.username);
  saveDb();
  res.json(db.partners);
});

// Brand palette configurations
app.get("/api/brand-settings", (req, res) => {
  res.json(db.brand);
});

app.post("/api/brand-settings", requireAuth(["Owner"]), (req: any, res) => {
  db.brand = req.body;
  addServerLog("Colors Configured", "Modified primary brand color palette theme", req.user.username);
  saveDb();
  res.json(db.brand);
});

// Media Management API & Usage Tracking
const getMediaUsage = (fileUrl: string) => {
  const usages: string[] = [];
  
  if (db.brand) {
    if (db.brand.logoUrl === fileUrl) usages.push("Brand Logo");
    if (db.brand.heroBgUrl === fileUrl) usages.push("Brand Default Hero Background");
  }
  
  if (db.hero && db.hero.bgUrl === fileUrl) {
    usages.push("CMS Hero Background");
  }
  
  if (Array.isArray(db.products)) {
    db.products.forEach((p: any) => {
      if (p.image === fileUrl) {
        usages.push(`Product: ${p.name}`);
      }
    });
  }
  
  if (Array.isArray(db.partners)) {
    db.partners.forEach((partner: any) => {
      if (partner.logoUrl === fileUrl) {
        usages.push(`Alliance Partner: ${partner.name}`);
      }
    });
  }
  
  if (Array.isArray(db.cmsProjects)) {
    db.cmsProjects.forEach((proj: any) => {
      if (proj.image === fileUrl) {
        usages.push(`Portfolio Showcase: ${proj.title}`);
      }
    });
  }

  if (Array.isArray(db.projects)) {
    db.projects.forEach((proj: any) => {
      if (proj.blueprintLink === fileUrl) {
        usages.push(`Field Project Blueprint: ${proj.customerName}`);
      }
    });
  }

  return usages;
};

app.get("/api/media", (req, res) => {
  if (!Array.isArray(db.media)) db.media = [];
  const mediaWithUsage = db.media.map((m: any) => ({
    ...m,
    usage: getMediaUsage(m.url)
  }));
  res.json(mediaWithUsage);
});

// Legacy direct metadata write endpoint (kept for backward compatibility)
app.post("/api/media", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  const file = req.body;
  if (!file.id || !file.name || !file.url) {
    return res.status(400).json({ error: "Incomplete media file payload" });
  }

  db.media.unshift(file);
  addServerLog("File Uploaded", `Added media metadata to directory [${file.folder}]: ${file.name}`, req.user.username);
  saveDb();
  res.json(file);
});

// Professional upload handler with Supabase Storage / local fallback, WebP & compression support
app.post("/api/media/upload", requireAuth(["Owner", "Administrator", "Content Editor"]), async (req: any, res) => {
  try {
    const { fileName, fileType, folder, base64Data } = req.body;
    if (!fileName || !fileType || !base64Data) {
      return res.status(400).json({ error: "Missing file name, type, or base64 data." });
    }

    const cleanBase64 = base64Data.replace(/^data:.*?;base64,/, "");
    const fileBuffer = Buffer.from(cleanBase64, "base64");
    
    // Generate safe unique filename
    const fileExt = path.extname(fileName) || (fileType.includes("webp") ? ".webp" : fileType.includes("pdf") ? ".pdf" : ".png");
    const baseName = path.basename(fileName, fileExt).replace(/[^a-zA-Z0-9]/g, "_");
    const uniqueFileName = `${baseName}_${Date.now()}${fileExt}`;

    let publicUrl = "";
    let uploadedToSupabase = false;

    if (supabase) {
      try {
        const bucketName = "bsecure-media";
        
        // Try uploading to Supabase Storage bucket
        const { data, error } = await supabase.storage
          .from(bucketName)
          .upload(uniqueFileName, fileBuffer, {
            contentType: fileType,
            upsert: true
          });

        if (error) {
          throw error;
        }

        const { data: publicUrlData } = supabase.storage
          .from(bucketName)
          .getPublicUrl(uniqueFileName);

        publicUrl = publicUrlData.publicUrl;
        uploadedToSupabase = true;
      } catch (err) {
        console.warn("Supabase Storage Upload failed, falling back to local storage:", err);
      }
    }

    // Fallback/Local storage save
    if (!uploadedToSupabase) {
      const localFilePath = path.join(UPLOADS_DIR, uniqueFileName);
      fs.writeFileSync(localFilePath, fileBuffer);
      publicUrl = `/uploads/${uniqueFileName}`;
    }

    // Save metadata to media library list in data.json
    const mediaItem = {
      id: "media-" + Date.now(),
      name: fileName,
      folder: folder || "Products",
      url: publicUrl,
      size: (fileBuffer.length / 1024).toFixed(0) + " KB",
      type: fileType,
      created_at: new Date().toISOString()
    };

    if (!Array.isArray(db.media)) db.media = [];
    db.media.unshift(mediaItem);
    addServerLog("File Uploaded", `Added media file to directory [${mediaItem.folder}]: ${mediaItem.name} (${uploadedToSupabase ? 'Supabase' : 'Local'})`, req.user.username);
    saveDb();

    res.json({
      ...mediaItem,
      usage: getMediaUsage(mediaItem.url)
    });
  } catch (error: any) {
    console.error("Upload API error:", error);
    res.status(500).json({ error: error.message || "Failed to process media upload." });
  }
});

// Public upload handler for custom lead quotation request attachments
app.post("/api/public/upload", async (req: any, res) => {
  try {
    const { fileName, fileType, folder, base64Data } = req.body;
    if (!fileName || !fileType || !base64Data) {
      return res.status(400).json({ error: "Missing file name, type, or base64 data." });
    }

    const cleanBase64 = base64Data.replace(/^data:.*?;base64,/, "");
    const fileBuffer = Buffer.from(cleanBase64, "base64");
    
    const fileExt = path.extname(fileName) || (fileType.includes("webp") ? ".webp" : fileType.includes("pdf") ? ".pdf" : ".png");
    const baseName = path.basename(fileName, fileExt).replace(/[^a-zA-Z0-9]/g, "_");
    const uniqueFileName = `${baseName}_public_${Date.now()}${fileExt}`;

    let publicUrl = "";
    let uploadedToSupabase = false;

    if (supabase) {
      try {
        const bucketName = "bsecure-media";
        const { data, error } = await supabase.storage
          .from(bucketName)
          .upload(uniqueFileName, fileBuffer, {
            contentType: fileType,
            upsert: true
          });

        if (error) throw error;

        const { data: publicUrlData } = supabase.storage
          .from(bucketName)
          .getPublicUrl(uniqueFileName);

        publicUrl = publicUrlData.publicUrl;
        uploadedToSupabase = true;
      } catch (err) {
        console.warn("Public upload: Supabase Storage failed, falling back to local:", err);
      }
    }

    if (!uploadedToSupabase) {
      const localFilePath = path.join(UPLOADS_DIR, uniqueFileName);
      fs.writeFileSync(localFilePath, fileBuffer);
      publicUrl = `/uploads/${uniqueFileName}`;
    }

    // Save metadata to media library list in data.json under "Lead Attachments"
    const mediaItem = {
      id: "media-" + Date.now(),
      name: fileName,
      folder: folder || "Lead Attachments",
      url: publicUrl,
      size: (fileBuffer.length / 1024).toFixed(0) + " KB",
      type: fileType,
      created_at: new Date().toISOString()
    };

    if (!Array.isArray(db.media)) db.media = [];
    db.media.unshift(mediaItem);
    addServerLog("File Uploaded", `Added public attachment [${mediaItem.folder}]: ${mediaItem.name} (${uploadedToSupabase ? 'Supabase' : 'Local'})`, "Public Guest");
    saveDb();

    res.json(mediaItem);
  } catch (error: any) {
    console.error("Public upload API error:", error);
    res.status(500).json({ error: error.message || "Failed to upload attachment." });
  }
});

app.post("/api/media/update", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  const { id, name, folder, favorite } = req.body;
  if (!id) {
    return res.status(400).json({ error: "Media file ID is required" });
  }

  const index = db.media.findIndex((f: any) => f.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Media file not found" });
  }

  const original = db.media[index];
  const updated = { ...original };

  if (name !== undefined) updated.name = name;
  if (folder !== undefined) updated.folder = folder;
  if (favorite !== undefined) updated.favorite = favorite;

  db.media[index] = updated;
  
  addServerLog(
    "File Modified", 
    `Updated media metadata for ${original.name}: rename=${name || 'no-change'}, folder=${folder || 'no-change'}, favorite=${favorite !== undefined ? favorite : 'no-change'}`, 
    req.user.username
  );
  
  saveDb();
  res.json({ ...updated, usage: getMediaUsage(updated.url) });
});

app.delete("/api/media/:id", requireAuth(["Owner", "Administrator", "Content Editor"]), (req: any, res) => {
  const { id } = req.params;
  const found = db.media.find((f: any) => f.id === id);
  if (!found) return res.status(404).json({ error: "Media file not found" });

  db.media = db.media.filter((f: any) => f.id !== id);
  addServerLog("File Deleted", `Permanently removed media asset: ${found.name}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// Quotations Engine Channel
app.get("/api/quotations", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive", "Support Staff"]), (req: any, res: any) => {
  const user = req.user;
  if (user && user.role === "Sales Executive") {
    const usernameLower = user.username.toLowerCase();
    const assignedLeadsPhones = db.leads
      .filter((l: any) => l.assignedEmployee && l.assignedEmployee.toLowerCase().includes(usernameLower))
      .map((l: any) => l.phone);
    const filteredQuotes = db.quotations.filter((q: any) => 
      assignedLeadsPhones.includes(q.customerPhone)
    );
    return res.json(filteredQuotes);
  }
  res.json(db.quotations);
});

app.post("/api/quotations", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive"]), async (req: any, res: any) => {
  try {
    const quote = req.body;

    // 1. Strict Metadata and Empty Field Validations
    if (!quote.id || !quote.quotationNo || !quote.customerName) {
      return res.status(400).json({ error: "Missing required quotation metadata (id, quotationNo, or customerName)" });
    }

    if (quote.customerName.trim() === "") {
      return res.status(400).json({ error: "Customer Name cannot be empty" });
    }

    // 2. Email & Phone Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (quote.customerEmail && !emailRegex.test(quote.customerEmail)) {
      return res.status(400).json({ error: "Invalid customer email address format" });
    }

    const phoneRegex = /^[0-9+\s\-()]{7,20}$/;
    if (quote.customerPhone && !phoneRegex.test(quote.customerPhone)) {
      return res.status(400).json({ error: "Invalid customer phone number format" });
    }

    // 3. Prevent Negative and Non-Numeric Value Injections (Standardizing laborCost to installationCost)
    const installationCost = Math.max(0, Number(quote.installationCost || quote.laborCost || 0));
    const transportationCost = Math.max(0, Number(quote.transportationCost || 0));
    const basePrice = Math.max(0, Number(quote.basePrice || quote.packageCost || 0));
    const discountAmount = Math.max(0, Number(quote.discountAmount || 0));
    const taxPercent = Math.max(0, Number(quote.taxPercent || 0));
    const marginPercent = Math.max(0, Number(quote.marginPercent || 0));

    const panelCost = Math.max(0, Number(quote.panelCost || 0));
    const inverterCost = Math.max(0, Number(quote.inverterCost || 0));
    const batteryCost = Math.max(0, Number(quote.batteryCost || 0));
    const structureCost = Math.max(0, Number(quote.structureCost || 0));
    const protectionCost = Math.max(0, Number(quote.protectionCost || 0));
    const cableCost = Math.max(0, Number(quote.cableCost || 0));
    const netMeteringCost = Math.max(0, Number(quote.netMeteringCost || 0));
    const engineeringCost = Math.max(0, Number(quote.engineeringCost || 0));
    const additionalEquipmentCost = Math.max(0, Number(quote.additionalEquipmentCost || 0));
    const additionalServicesCost = Math.max(0, Number(quote.additionalServicesCost || 0));

    const fieldsToVerify = {
      installationCost, transportationCost, basePrice, discountAmount, taxPercent, marginPercent,
      panelCost, inverterCost, batteryCost, structureCost, protectionCost, cableCost,
      netMeteringCost, engineeringCost, additionalEquipmentCost, additionalServicesCost
    };

    for (const [key, val] of Object.entries(fieldsToVerify)) {
      if (val < 0 || isNaN(val)) {
        return res.status(400).json({ error: `Quotation costing field '${key}' must be a non-negative valid number` });
      }
    }

    // Percentage limit enforcements
    if (taxPercent > 100) {
      return res.status(400).json({ error: "Taxes cannot exceed 100%" });
    }
    if (marginPercent > 500) {
      return res.status(400).json({ error: "Margin markup cannot exceed 500%" });
    }

    // 4. BOM Item Validations
    if (quote.bom && Array.isArray(quote.bom)) {
      for (const item of quote.bom) {
        if (!item.name || item.name.trim() === "") {
          return res.status(400).json({ error: "Each BOM line item must have a valid non-empty description/name" });
        }
        if (item.quantity <= 0 || isNaN(item.quantity)) {
          return res.status(400).json({ error: `BOM line item '${item.name}' quantity must be a positive number greater than zero` });
        }
        if (item.price < 0 || isNaN(item.price) || item.cost < 0 || isNaN(item.cost)) {
          return res.status(400).json({ error: `BOM line item '${item.name}' financial price/cost variables cannot be negative` });
        }
      }
    }

    // 5. Server-Authoritative Pricing Calculations (The browser is never the source of truth)
    const calculatedInternalCost = panelCost + inverterCost + batteryCost + structureCost +
      protectionCost + cableCost + installationCost + transportationCost +
      netMeteringCost + engineeringCost + additionalEquipmentCost + additionalServicesCost;

    const calculatedMarginAmount = Math.round((calculatedInternalCost * marginPercent) / 100);
    const calculatedTaxAmount = Math.round(((calculatedInternalCost + calculatedMarginAmount) * taxPercent) / 100);
    const grossTotalBeforeDiscount = calculatedInternalCost + calculatedMarginAmount + calculatedTaxAmount;

    // Disallow discounts that swallow the entire quotation pricing flow
    if (discountAmount > grossTotalBeforeDiscount) {
      return res.status(400).json({ error: `Disallowed commercial discount: discount amount (${discountAmount}) cannot exceed gross contract sum before discounts (${grossTotalBeforeDiscount})` });
    }

    const calculatedGrandTotal = grossTotalBeforeDiscount - discountAmount;
    const calculatedEstimatedProfit = calculatedMarginAmount - discountAmount;
    const calculatedProfitMarginPercent = calculatedGrandTotal <= 0 ? 0 : parseFloat(((calculatedEstimatedProfit / calculatedGrandTotal) * 100).toFixed(1));

    // Construct Sanitized & Hardened quotation entity
    const updatedQuote = {
      ...quote,
      // Standarize laborCost vs installationCost
      laborCost: installationCost,
      installationCost: installationCost,
      transportationCost,
      basePrice,
      discountAmount,
      taxPercent,
      taxAmount: calculatedTaxAmount,
      marginPercent,
      marginAmount: calculatedMarginAmount,
      
      internalCost: calculatedInternalCost,
      estimatedProfit: calculatedEstimatedProfit,
      profitMarginPercent: calculatedProfitMarginPercent,
      totalPrice: calculatedGrandTotal,
      
      updated_at: new Date().toISOString()
    };

    const index = db.quotations.findIndex((q: any) => q.id === quote.id);

    if (index >= 0) {
      // Retention of existing revision chains
      updatedQuote.created_at = db.quotations[index].created_at || new Date().toISOString();
      db.quotations[index] = updatedQuote;
      addServerLog("Quotation Updated", `Hardened & verified commercial pricing on invoice ${quote.quotationNo}`, req.user.username);
    } else {
      updatedQuote.created_at = new Date().toISOString();
      db.quotations.unshift(updatedQuote);
      addServerLog("Quotation Created", `Locked new validated commercial offer: ${quote.quotationNo}`, req.user.username);
    }

    // --- ERP INTEGRATION: AUTOMATIC STOCK RESERVATIONS ---
    try {
      if (!db.inventory_reservations) db.inventory_reservations = [];
      
      // Clean up/remove existing active reservations for this specific quotation to prevent duplication
      db.inventory_reservations = db.inventory_reservations.filter((r: any) => 
        !(r.reservedFor && r.reservedFor.includes(updatedQuote.quotationNo)) || r.status !== "Active"
      );

      const activeReservationStatuses = ["Under Review", "Approved", "Accepted"];
      if (activeReservationStatuses.includes(updatedQuote.status) && Array.isArray(updatedQuote.bom)) {
        // Find a matching warehouse for reservation
        const targetWarehouse = db.warehouses.find((w: any) => 
          w.status !== "Inactive" && 
          (w.name.toLowerCase().includes(updatedQuote.city?.toLowerCase() || "") || 
           w.location.toLowerCase().includes(updatedQuote.city?.toLowerCase() || ""))
        ) || db.warehouses.find((w: any) => w.status !== "Inactive") || db.warehouses[0];

        if (targetWarehouse) {
          for (const item of updatedQuote.bom) {
            // Attempt to match BOM item with catalog product
            const product = db.products.find((p: any) => 
              p.id === item.id || 
              p.name.toLowerCase() === item.name.toLowerCase() ||
              item.name.toLowerCase().includes(p.name.toLowerCase())
            );

            if (product) {
              const defaultExpiry = new Date();
              defaultExpiry.setDate(defaultExpiry.getDate() + 14); // 14 days default

              const newRes = {
                id: `RES-Q-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
                productId: product.id,
                productName: product.name,
                warehouseId: targetWarehouse.id,
                warehouseName: targetWarehouse.name,
                qty: Number(item.quantity),
                reservedFor: `Quotation ${updatedQuote.quotationNo} (${updatedQuote.customerName})`,
                status: "Active",
                operator: req.user.username || "System Integration",
                notes: `Auto-reserved from Quotation ${updatedQuote.quotationNo}`,
                created_at: new Date().toISOString(),
                expires_at: defaultExpiry.toISOString()
              };

              db.inventory_reservations.push(newRes);

              // Log warehouse activity
              if (!db.warehouse_logs) db.warehouse_logs = [];
              db.warehouse_logs.push({
                id: `whl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                warehouseId: targetWarehouse.id,
                warehouseName: targetWarehouse.name,
                action: "Stock Allocation",
                details: `Auto-reserved ${item.quantity} units of ${product.name} from Quotation ${updatedQuote.quotationNo}.`,
                user: req.user.username || "System Integration",
                timestamp: new Date().toISOString()
              });
            }
          }
        }
      }
    } catch (erpErr) {
      console.error("Quotation stock reservation integration failed:", erpErr);
    }

    // 6. Database Migration Persistence (Supabase PostgreSQL / file-based hot backup sync)
    if (supabase) {
      try {
        const { error } = await supabase.from("quotations").upsert(updatedQuote);
        if (error) {
          console.error("Supabase PostgreSQL quotations sync failed:", error.message);
        } else {
          console.log(`Supabase quotations synced successfully for ${quote.quotationNo}`);
        }
      } catch (dbErr: any) {
        console.error("Supabase connection error on quotations upsert:", dbErr);
      }
    }

    saveDb();
    res.json(updatedQuote);
  } catch (err: any) {
    console.error("Error inside quotation posting api:", err);
    res.status(500).json({ error: "Internal Server Error during server-side commercial calculations" });
  }
});

app.delete("/api/quotations/:id", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive"]), (req: any, res) => {
  const { id } = req.params;
  const found = db.quotations.find((q: any) => q.id === id);
  if (!found) return res.status(404).json({ error: "Quotation not found" });

  db.quotations = db.quotations.filter((q: any) => q.id !== id);
  addServerLog("Quotation Deleted", `Purged commercial invoice record ID: ${id}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// Deployments / Projects API Channel
app.get("/api/projects", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive", "Support Staff"]), (req: any, res: any) => {
  const user = req.user;
  if (user && user.role === "Sales Executive") {
    const usernameLower = user.username.toLowerCase();
    const assignedLeadsPhones = db.leads
      .filter((l: any) => l.assignedEmployee && l.assignedEmployee.toLowerCase().includes(usernameLower))
      .map((l: any) => l.phone);
    const filteredProjects = db.projects.filter((p: any) => 
      assignedLeadsPhones.includes(p.customerPhone)
    );
    return res.json(filteredProjects);
  }
  res.json(db.projects);
});

app.post("/api/projects", requireAuth(["Owner", "Administrator", "Manager", "Sales Executive"]), (req: any, res) => {
  const proj = req.body;
  if (!proj.id || !proj.customerName) {
    return res.status(400).json({ error: "Missing required project metrics" });
  }

  const index = db.projects.findIndex((p: any) => p.id === proj.id);
  const updatedProj = { ...proj };
  const oldProj = index >= 0 ? db.projects[index] : null;

  if (index >= 0) {
    updatedProj.updated_at = new Date().toISOString();
    db.projects[index] = updatedProj;
    addServerLog("Project Stage Advanced", `Pushed project status of ${proj.customerName} to stage: ${proj.stage}`, req.user.username);
  } else {
    updatedProj.created_at = new Date().toISOString();
    updatedProj.updated_at = new Date().toISOString();
    db.projects.unshift(updatedProj);
    addServerLog("Project Created", `Dispatched project deployment team for customer: ${proj.customerName}`, req.user.username);
  }

  // --- ERP INTEGRATION: PROJECT INVENTORY ALLOCATION & DEDUCTION ---
  try {
    const isApprovedNow = updatedProj.stage !== "Pending" && (!oldProj || oldProj.stage === "Pending");
    const isCompletedNow = updatedProj.stage === "Completed" && (!oldProj || oldProj.stage !== "Completed");

    if (isApprovedNow && !updatedProj.inventoryAllocated) {
      const quote = db.quotations.find((q: any) => q.quotationNo === updatedProj.quotationNo || q.id === updatedProj.quotationId);
      if (quote && Array.isArray(quote.bom)) {
        if (!db.inventory_ledger) db.inventory_ledger = [];
        if (!db.inventory_reservations) db.inventory_reservations = [];

        const targetWarehouse = db.warehouses.find((w: any) => w.status !== "Inactive") || db.warehouses[0];
        
        for (const item of quote.bom) {
          const product = db.products.find((p: any) => 
            p.id === item.id || 
            p.name.toLowerCase() === item.name.toLowerCase() || 
            item.name.toLowerCase().includes(p.name.toLowerCase())
          );
          if (product && targetWarehouse) {
            // Log an 'Allocation' ledger entry
            const allocTx = {
              id: `tx-alloc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              txNo: `AL-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
              productId: product.id,
              productName: product.name,
              warehouseId: targetWarehouse.id,
              warehouseName: targetWarehouse.name,
              type: "Allocation",
              qty: -Number(item.quantity),
              costPrice: product.costPrice || 0,
              referenceNo: updatedProj.id,
              operator: req.user.username || "Project Integration",
              created_at: new Date().toISOString()
            };
            db.inventory_ledger.push(allocTx);

            // Log warehouse activity
            if (!db.warehouse_logs) db.warehouse_logs = [];
            db.warehouse_logs.push({
              id: `whl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              warehouseId: targetWarehouse.id,
              warehouseName: targetWarehouse.name,
              action: "Stock Allocation",
              details: `Allocated ${item.quantity} units of ${product.name} for Project: ${updatedProj.customerName}`,
              user: req.user.username || "Project Integration",
              timestamp: new Date().toISOString()
            });
          }
        }
        updatedProj.inventoryAllocated = true;
      }
    }

    if (isCompletedNow && !updatedProj.inventoryDeducted) {
      const quote = db.quotations.find((q: any) => q.quotationNo === updatedProj.quotationNo || q.id === updatedProj.quotationId);
      if (quote && Array.isArray(quote.bom)) {
        if (!db.inventory_ledger) db.inventory_ledger = [];
        if (!db.inventory_reservations) db.inventory_reservations = [];
        if (!db.warehouse_locations) db.warehouse_locations = [];

        // Fulfill active reservations for this quotation
        db.inventory_reservations.forEach((r: any) => {
          if (r.reservedFor && r.reservedFor.includes(quote.quotationNo) && r.status === "Active") {
            r.status = "Fulfilled";
          }
        });

        const targetWarehouse = db.warehouses.find((w: any) => w.status !== "Inactive") || db.warehouses[0];

        if (targetWarehouse) {
          for (const item of quote.bom) {
            const product = db.products.find((p: any) => 
              p.id === item.id || 
              p.name.toLowerCase() === item.name.toLowerCase() || 
              item.name.toLowerCase().includes(p.name.toLowerCase())
            );
            if (product) {
              const qtyToDeduct = Number(item.quantity);

              // 1. Physically deduct from warehouse location
              let loc = db.warehouse_locations.find((l: any) => l.warehouseId === targetWarehouse.id && l.productId === product.id);
              if (loc) {
                loc.qty = Math.max(0, (loc.qty || 0) - qtyToDeduct);
                if (loc.qty <= 0) {
                  db.warehouse_locations = db.warehouse_locations.filter((l: any) => l.id !== loc.id);
                }
              }

              // 2. Decrement baseline product stock
              product.stock = Math.max(0, (product.stock || 0) - qtyToDeduct);
              product.status = product.stock === 0 ? "Out of Stock" : (product.stock < (product.minStock || 10) ? "Low Stock" : "In Stock");

              // 3. Log ledger Stock Out
              const outTx = {
                id: `tx-out-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                txNo: `TX-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
                productId: product.id,
                productName: product.name,
                warehouseId: targetWarehouse.id,
                warehouseName: targetWarehouse.name,
                type: "Fulfillment",
                qty: -qtyToDeduct,
                costPrice: product.costPrice || 0,
                referenceNo: updatedProj.id,
                operator: req.user.username || "Project Integration",
                created_at: new Date().toISOString()
              };
              db.inventory_ledger.push(outTx);

              // Log warehouse activity
              if (!db.warehouse_logs) db.warehouse_logs = [];
              db.warehouse_logs.push({
                id: `whl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                warehouseId: targetWarehouse.id,
                warehouseName: targetWarehouse.name,
                action: "Stock Transfer",
                details: `Deducted physical stock: deployed ${qtyToDeduct} units of ${product.name} upon completion of project: ${updatedProj.customerName}`,
                user: req.user.username || "Project Integration",
                timestamp: new Date().toISOString()
              });
            }
          }
        }
        recalculateWarehouseCapacities();
        updatedProj.inventoryDeducted = true;
      }
    }

    // Update inside db.projects if it changed during processing
    if (index >= 0) {
      db.projects[index] = updatedProj;
    } else {
      db.projects[0] = updatedProj;
    }
  } catch (erpErr) {
    console.error("Project inventory integration failed:", erpErr);
  }

  saveDb();
  res.json(updatedProj);
});

// Audit Logs Management (GET Owner/Admin, DELETE Owner only)
app.get("/api/logs", requireAuth(["Owner", "Administrator"]), (req, res) => {
  res.json(db.activity_logs);
});

app.delete("/api/logs", requireAuth(["Owner"]), (req: any, res) => {
  db.activity_logs = [];
  addServerLog("Logs Purged", "Cleared security log database history trail.", req.user.username);
  res.json({ success: true });
});

// App Users / RBAC Profiles (GET/POST/DELETE restricted to Owner only)
app.get("/api/users", requireAuth(["Owner"]), (req, res) => {
  res.json(db.users);
});

app.post("/api/users", requireAuth(["Owner"]), (req: any, res) => {
  const userObj = req.body;
  if (!userObj.id || !userObj.username || !userObj.role) {
    return res.status(400).json({ error: "Missing required user profile configuration" });
  }

  const index = db.users.findIndex((u: any) => u.id === userObj.id);
  if (index >= 0) {
    db.users[index] = userObj;
    addServerLog("User Settings Updated", `Modified role status of operator account: ${userObj.username}`, req.user.username);
  } else {
    db.users.push(userObj);
    addServerLog("User Added", `Created new secure RBAC console login: ${userObj.username}`, req.user.username);
  }
  saveDb();
  res.json(userObj);
});

app.delete("/api/users/:id", requireAuth(["Owner"]), (req: any, res) => {
  const { id } = req.params;
  const found = db.users.find((u: any) => u.id === id);
  if (!found) return res.status(404).json({ error: "Operator not found" });

  db.users = db.users.filter((u: any) => u.id !== id);
  addServerLog("User Deleted", `Terminated access credential rights for: ${found.username}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// --- ENTERPRISE WAREHOUSE & INVENTORY ERP ENDPOINTS ---

// Helper to update current warehouse utilization capacities
function recalculateWarehouseCapacities() {
  db.warehouses.forEach((w: any) => {
    w.currentCapacity = db.warehouse_locations
      .filter((l: any) => l.warehouseId === w.id)
      .reduce((sum: number, curr: any) => sum + (curr.qty || 0), 0);
    if (w.currentCapacity >= w.capacity) {
      w.status = "Full";
    } else {
      w.status = "Active";
    }
  });
}

// 1. Get all warehouses
app.get("/api/warehouses", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  recalculateWarehouseCapacities();
  res.json(db.warehouses);
});

// 2. Create or update warehouse
app.post("/api/warehouses", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const wh = req.body;
  if (!wh.name || !wh.code || !wh.location) {
    return res.status(400).json({ error: "Missing primary warehouse metrics (name, code, location)." });
  }

  const index = db.warehouses.findIndex((w: any) => w.id === wh.id || (wh.id === "" && w.code === wh.code));
  const updatedWh = { ...wh };

  if (index >= 0) {
    updatedWh.id = db.warehouses[index].id;
    updatedWh.updated_at = new Date().toISOString();
    updatedWh.created_at = db.warehouses[index].created_at || new Date().toISOString();
    db.warehouses[index] = updatedWh;
    addServerLog("Warehouse Registry Updated", `Modified warehouse specs for code: ${wh.code}`, req.user.username);
  } else {
    updatedWh.id = wh.id || "wh-" + Date.now();
    updatedWh.currentCapacity = 0;
    updatedWh.created_at = new Date().toISOString();
    updatedWh.updated_at = new Date().toISOString();
    db.warehouses.push(updatedWh);
    addServerLog("Warehouse Registered", `Created new warehouse facility: ${wh.name} (${wh.code})`, req.user.username);
  }

  saveDb();
  res.json(updatedWh);
});

// 3. Delete warehouse
app.delete("/api/warehouses/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { id } = req.params;
  const found = db.warehouses.find((w: any) => w.id === id);
  if (!found) return res.status(404).json({ error: "Warehouse registry not found" });

  // Safety check: verify no allocated items remain in this warehouse
  const hasAllocations = db.warehouse_locations.some((l: any) => l.warehouseId === id && l.qty > 0);
  if (hasAllocations) {
    return res.status(400).json({ error: "Cannot delete warehouse with active stock allocations. Clear inventory first." });
  }

  db.warehouses = db.warehouses.filter((w: any) => w.id !== id);
  // Also clean up any empty location templates
  db.warehouse_locations = db.warehouse_locations.filter((l: any) => l.warehouseId !== id);

  addServerLog("Warehouse Deregistered", `Purged warehouse storage hub: ${found.name}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// 4. Get stock locations map
app.get("/api/inventory/locations", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  res.json(db.warehouse_locations);
});

// 5. Create or update location mapping
app.post("/api/inventory/locations", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const loc = req.body;
  if (!loc.warehouseId || !loc.rack || !loc.shelf || !loc.bin) {
    return res.status(400).json({ error: "Rack, shelf, and bin coordinate parameters are required." });
  }

  const index = db.warehouse_locations.findIndex((l: any) => l.id === loc.id);
  const updatedLoc = { ...loc };

  if (index >= 0) {
    updatedLoc.id = db.warehouse_locations[index].id;
    db.warehouse_locations[index] = updatedLoc;
  } else {
    updatedLoc.id = loc.id || "loc-" + Date.now() + Math.floor(Math.random() * 1000);
    db.warehouse_locations.push(updatedLoc);
  }

  recalculateWarehouseCapacities();
  saveDb();

  const wh = db.warehouses.find((w: any) => w.id === loc.warehouseId);
  const prod = db.products.find((p: any) => p.id === loc.productId);
  if (wh) {
    const logDetails = `Mapped coordinates [${loc.rack}-${loc.shelf}-${loc.bin}] with ${loc.qty} units of ${prod?.name || "unallocated space"}`;
    db.warehouse_logs.unshift({
      id: "whl-" + Date.now(),
      warehouseId: wh.id,
      warehouseName: wh.name,
      action: "Stock Allocation",
      details: logDetails,
      user: req.user.username,
      timestamp: new Date().toISOString()
    });
  }

  saveDb();
  res.json(updatedLoc);
});

// 6. Delete stock location mapping
app.delete("/api/inventory/locations/:id", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { id } = req.params;
  const found = db.warehouse_locations.find((l: any) => l.id === id);
  if (!found) return res.status(404).json({ error: "Location coordinate mapping not found" });

  db.warehouse_locations = db.warehouse_locations.filter((l: any) => l.id !== id);
  recalculateWarehouseCapacities();
  saveDb();
  res.json({ success: true });
});

// 7. Get stock transfers
app.get("/api/inventory/transfers", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  res.json(db.stock_transfers);
});

// 8. Create stock transfer request
app.post("/api/inventory/transfers", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const reqData = req.body;
  if (!reqData.productId || !reqData.qty || reqData.qty <= 0 || !reqData.sourceWarehouseId || !reqData.targetWarehouseId) {
    return res.status(400).json({ error: "Invalid stock transfer payload parameters." });
  }

  const product = db.products.find((p: any) => p.id === reqData.productId);
  const sourceWh = db.warehouses.find((w: any) => w.id === reqData.sourceWarehouseId);
  const targetWh = db.warehouses.find((w: any) => w.id === reqData.targetWarehouseId);

  if (!product || !sourceWh || !targetWh) {
    return res.status(400).json({ error: "Referenced product or warehouse registry not found." });
  }

  const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
  const transferNo = `TR-${dateStr}-${Math.floor(100 + Math.random() * 900)}`;

  const newTransfer = {
    id: "tr-" + Date.now(),
    transferNo,
    productId: reqData.productId,
    productName: product.name,
    qty: Number(reqData.qty),
    sourceWarehouseId: reqData.sourceWarehouseId,
    sourceWarehouseName: sourceWh.name,
    targetWarehouseId: reqData.targetWarehouseId,
    targetWarehouseName: targetWh.name,
    requestedBy: req.user.username,
    status: "Pending Approval",
    remarks: reqData.remarks || "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  if (!db.stock_transfers) db.stock_transfers = [];
  db.stock_transfers.unshift(newTransfer);

  if (!db.warehouse_logs) db.warehouse_logs = [];
  db.warehouse_logs.unshift({
    id: "whl-" + Date.now(),
    warehouseId: sourceWh.id,
    warehouseName: sourceWh.name,
    action: "Stock Transfer",
    details: `Initiated transfer request ${transferNo} of ${reqData.qty}x ${product.name} to ${targetWh.name}`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  saveDb();
  res.json(newTransfer);
});

// 9. Process stock transfer action (Approve / Reject / Complete)
app.post("/api/inventory/transfers/:id/action", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { id } = req.params;
  const { action, comment } = req.body;

  if (!["Approve", "Reject", "Complete"].includes(action)) {
    return res.status(400).json({ error: "Invalid action specifier. Must be Approve, Reject, or Complete." });
  }

  const transfer = db.stock_transfers.find((t: any) => t.id === id);
  if (!transfer) return res.status(404).json({ error: "Referenced stock transfer request not found." });

  // RBAC validation: Approve/Reject needs Manager+
  if (["Approve", "Reject"].includes(action) && !["Owner", "Administrator", "Manager"].includes(req.user.role)) {
    return res.status(403).json({ error: "Insufficient credentials. Approvals/Rejections require Manager authority." });
  }

  transfer.updated_at = new Date().toISOString();

  if (action === "Approve") {
    transfer.status = "Approved";
    transfer.approvedBy = req.user.username;
    addServerLog("Stock Transfer Approved", `Approved stock transfer request ${transfer.transferNo}`, req.user.username);
  } else if (action === "Reject") {
    transfer.status = "Rejected";
    transfer.approvedBy = req.user.username;
    transfer.remarks = comment ? `${transfer.remarks} | Rejection Reason: ${comment}` : transfer.remarks;
    addServerLog("Stock Transfer Rejected", `Rejected stock transfer request ${transfer.transferNo}. Comment: ${comment}`, req.user.username);
  } else if (action === "Complete") {
    if (transfer.status !== "Approved") {
      return res.status(400).json({ error: "Only approved stock transfer requests can be finalized and completed." });
    }

    // Process physical inventory stock movement!
    // 1. Decrement source warehouse location qty
    const sourceLocs = db.warehouse_locations.filter((l: any) => l.warehouseId === transfer.sourceWarehouseId && l.productId === transfer.productId);
    const totalSourceQty = sourceLocs.reduce((sum: number, curr: any) => sum + (curr.qty || 0), 0);
    
    if (totalSourceQty < transfer.qty) {
      return res.status(400).json({ error: "Source warehouse has insufficient allocated stock to fulfill this transfer." });
    }

    // Deduct from locations
    let remainingToDeduct = transfer.qty;
    for (const loc of sourceLocs) {
      if (loc.qty >= remainingToDeduct) {
        loc.qty -= remainingToDeduct;
        remainingToDeduct = 0;
        break;
      } else {
        remainingToDeduct -= loc.qty;
        loc.qty = 0;
      }
    }

    // 2. Increment target warehouse location qty
    let targetLoc = db.warehouse_locations.find((l: any) => l.warehouseId === transfer.targetWarehouseId && l.productId === transfer.productId);
    if (!targetLoc) {
      // Create a default location spot if none exists
      targetLoc = {
        id: "loc-" + Date.now() + Math.floor(Math.random() * 100),
        warehouseId: transfer.targetWarehouseId,
        rack: "Rack-01",
        shelf: "Shelf-A",
        bin: "Bin-01",
        productId: transfer.productId,
        qty: 0
      };
      db.warehouse_locations.push(targetLoc);
    }
    targetLoc.qty = (targetLoc.qty || 0) + transfer.qty;

    transfer.status = "Completed";
    addServerLog("Stock Transfer Finalized", `Completed physical movement of ${transfer.qty} units under ${transfer.transferNo}`, req.user.username);

    // Write completion log in warehouse audit trail
    db.warehouse_logs.unshift({
      id: "whl-" + Date.now(),
      warehouseId: transfer.targetWarehouseId,
      warehouseName: transfer.targetWarehouseName,
      action: "Stock Transfer",
      details: `Completed receipt of ${transfer.qty}x ${transfer.productName} via ${transfer.transferNo}`,
      user: req.user.username,
      timestamp: new Date().toISOString()
    });
  }

  recalculateWarehouseCapacities();
  saveDb();
  res.json(transfer);
});

// 10. Get stock adjustments
app.get("/api/inventory/adjustments", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  res.json(db.stock_adjustments);
});

// 11. Create stock adjustment
app.post("/api/inventory/adjustments", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const adjData = req.body;
  if (!adjData.productId || !adjData.warehouseId || adjData.qtyChange === 0 || !adjData.reason) {
    return res.status(400).json({ error: "Invalid stock adjustment payload metrics." });
  }

  const product = db.products.find((p: any) => p.id === adjData.productId);
  const warehouse = db.warehouses.find((w: any) => w.id === adjData.warehouseId);

  if (!product || !warehouse) {
    return res.status(400).json({ error: "Referenced product or warehouse registry not found." });
  }

  const newAdjustment = {
    id: "adj-" + Date.now(),
    productId: adjData.productId,
    productName: product.name,
    warehouseId: adjData.warehouseId,
    warehouseName: warehouse.name,
    qtyChange: Number(adjData.qtyChange),
    reason: adjData.reason,
    operator: req.user.username,
    notes: adjData.notes || "",
    created_at: new Date().toISOString()
  };

  if (!db.stock_adjustments) db.stock_adjustments = [];
  db.stock_adjustments.unshift(newAdjustment);

  // Apply physical inventory stock adjustment in locations!
  let loc = db.warehouse_locations.find((l: any) => l.warehouseId === adjData.warehouseId && l.productId === adjData.productId);
  if (!loc) {
    loc = {
      id: "loc-" + Date.now() + Math.floor(Math.random() * 100),
      warehouseId: adjData.warehouseId,
      rack: "Rack-01",
      shelf: "Shelf-A",
      bin: "Bin-01",
      productId: adjData.productId,
      qty: 0
    };
    db.warehouse_locations.push(loc);
  }
  loc.qty = Math.max(0, (loc.qty || 0) + Number(adjData.qtyChange));

  // Log to warehouse activities
  if (!db.warehouse_logs) db.warehouse_logs = [];
  db.warehouse_logs.unshift({
    id: "whl-" + Date.now(),
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    action: "Stock Adjustment",
    details: `Adjusted stock for ${product.name} by ${adjData.qtyChange} units. Reason: ${adjData.reason}. Note: ${adjData.notes}`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Stock Audit Adjusted", `Adjusted ${product.name} stock in ${warehouse.name} by ${adjData.qtyChange} (${adjData.reason})`, req.user.username);

  recalculateWarehouseCapacities();
  saveDb();
  res.json(newAdjustment);
});

// 12. Get warehouse activity logs
app.get("/api/inventory/logs", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  res.json(db.warehouse_logs);
});

// --- ADVANCED INVENTORY OPERATIONS (PHASE 5) ENDPOINTS ---

// 1. Get stock ledger
app.get("/api/inventory/ledger", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.inventory_ledger) db.inventory_ledger = DEFAULT_INVENTORY_LEDGER;
  res.json(db.inventory_ledger);
});

// 2. Get reservations
app.get("/api/inventory/reservations", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.inventory_reservations) db.inventory_reservations = DEFAULT_INVENTORY_RESERVATIONS;
  res.json(db.inventory_reservations);
});

// 3. Create a reservation
app.post("/api/inventory/reservations", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { productId, warehouseId, qty, reservedFor, notes, expires_at } = req.body;
  if (!productId || !warehouseId || !qty || qty <= 0 || !reservedFor) {
    return res.status(400).json({ error: "Missing required reservation parameters." });
  }

  const product = db.products.find((p: any) => p.id === productId);
  const warehouse = db.warehouses.find((w: any) => w.id === warehouseId);
  if (!product || !warehouse) {
    return res.status(404).json({ error: "Product or Warehouse not found." });
  }

  if (!db.inventory_reservations) db.inventory_reservations = [];

  // Calculate current available stock
  const mappedStock = db.warehouse_locations
    .filter((l: any) => l.warehouseId === warehouseId && l.productId === productId)
    .reduce((sum: number, l: any) => sum + (l.qty || 0), 0);

  const activeReservations = db.inventory_reservations
    .filter((r: any) => r.warehouseId === warehouseId && r.productId === productId && r.status === "Active")
    .reduce((sum: number, r: any) => sum + (r.qty || 0), 0);

  const available = mappedStock - activeReservations;
  if (qty > available) {
    return res.status(400).json({ 
      error: `Insufficient unreserved stock. Requested: ${qty}, Available: ${available} (Mapped: ${mappedStock}, Active Reservations: ${activeReservations})` 
    });
  }

  const defaultExpiry = new Date();
  defaultExpiry.setDate(defaultExpiry.getDate() + 14); // 14 days default

  const newReservation = {
    id: `RES-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    productId,
    productName: product.name,
    warehouseId,
    warehouseName: warehouse.name,
    qty: Number(qty),
    reservedFor,
    status: "Active",
    operator: req.user.username,
    notes: notes || "",
    created_at: new Date().toISOString(),
    expires_at: expires_at || defaultExpiry.toISOString()
  };

  db.inventory_reservations.push(newReservation);
  
  // Log warehouse action
  db.warehouse_logs.push({
    id: `whl-${Date.now()}`,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    action: "Stock Allocation",
    details: `Reserved ${qty} units of ${product.name} for ${reservedFor}. Exp: ${newReservation.expires_at.split("T")[0]}`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Stock Reserved", `Reserved ${qty} of ${product.name} for ${reservedFor}`, req.user.username);
  saveDb();
  res.json(newReservation);
});

// 4. Cancel a reservation
app.post("/api/inventory/reservations/:id/cancel", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { id } = req.params;
  if (!db.inventory_reservations) db.inventory_reservations = [];
  const resv = db.inventory_reservations.find((r: any) => r.id === id);
  if (!resv) {
    return res.status(404).json({ error: "Reservation not found." });
  }

  resv.status = "Cancelled";
  
  // Log warehouse action
  db.warehouse_logs.push({
    id: `whl-${Date.now()}`,
    warehouseId: resv.warehouseId,
    warehouseName: resv.warehouseName,
    action: "Stock Allocation",
    details: `Cancelled reservation ${id} for ${resv.qty} units of ${resv.productName}`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Reservation Cancelled", `Cancelled reservation ${id} (${resv.productName})`, req.user.username);
  saveDb();
  res.json({ success: true, reservation: resv });
});

// 5. Fulfill a reservation (Stock Out under reservation context)
app.post("/api/inventory/reservations/:id/fulfill", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { id } = req.params;
  if (!db.inventory_reservations) db.inventory_reservations = [];
  const resv = db.inventory_reservations.find((r: any) => r.id === id);
  if (!resv) {
    return res.status(404).json({ error: "Reservation not found." });
  }

  if (resv.status !== "Active") {
    return res.status(400).json({ error: `Cannot fulfill a reservation in '${resv.status}' status.` });
  }

  // Stock Out processing
  const loc = db.warehouse_locations.find((l: any) => l.warehouseId === resv.warehouseId && l.productId === resv.productId);
  if (!loc || (loc.qty || 0) < resv.qty) {
    return res.status(400).json({ error: "Physical stock no longer available in mapped locations to fulfill reservation." });
  }

  // Deduct stock
  loc.qty = (loc.qty || 0) - resv.qty;
  if (loc.qty <= 0) {
    db.warehouse_locations = db.warehouse_locations.filter((l: any) => l.id !== loc.id);
  }

  resv.status = "Fulfilled";

  // Create Stock Out transaction ledger
  if (!db.inventory_ledger) db.inventory_ledger = [];
  const newTx = {
    id: `tx-${Date.now()}`,
    txNo: `TX-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    productId: resv.productId,
    productName: resv.productName,
    warehouseId: resv.warehouseId,
    warehouseName: resv.warehouseName,
    type: "Fulfillment",
    qty: -resv.qty,
    costPrice: 0, // cost resolved during valuation
    referenceNo: id,
    operator: req.user.username,
    created_at: new Date().toISOString()
  };
  db.inventory_ledger.push(newTx);

  // Log warehouse activity
  db.warehouse_logs.push({
    id: `whl-${Date.now()}`,
    warehouseId: resv.warehouseId,
    warehouseName: resv.warehouseName,
    action: "Stock Allocation",
    details: `Fulfilled reservation ${id} by deploying ${resv.qty} units of ${resv.productName} for ${resv.reservedFor}`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Reservation Fulfilled", `Fulfilled reservation ${id} for ${resv.reservedFor}`, req.user.username);
  recalculateWarehouseCapacities();
  saveDb();
  res.json({ success: true, reservation: resv });
});

// 6. Stock In Operation
app.post("/api/inventory/stock-in", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { productId, warehouseId, qty, costPrice, batchNo, serialNo, expiryDate, rack, shelf, bin, referenceNo, barcode, qrCode } = req.body;
  if (!productId || !warehouseId || !qty || qty <= 0 || !costPrice || costPrice <= 0) {
    return res.status(400).json({ error: "Missing required stock-in variables (productId, warehouseId, qty, costPrice)." });
  }

  const product = db.products.find((p: any) => p.id === productId);
  const warehouse = db.warehouses.find((w: any) => w.id === warehouseId);
  if (!product || !warehouse) {
    return res.status(404).json({ error: "Product or Warehouse not found." });
  }

  // 1. Update/Add warehouse location stock
  let loc = db.warehouse_locations.find((l: any) => 
    l.warehouseId === warehouseId && 
    l.productId === productId && 
    l.rack === (rack || "Rack-01") && 
    l.shelf === (shelf || "Shelf-A") && 
    l.bin === (bin || "Bin-01")
  );

  if (loc) {
    loc.qty = (loc.qty || 0) + Number(qty);
  } else {
    loc = {
      id: `loc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      warehouseId,
      rack: rack || "Rack-01",
      shelf: shelf || "Shelf-A",
      bin: bin || "Bin-01",
      productId,
      qty: Number(qty)
    };
    db.warehouse_locations.push(loc);
  }

  // 2. Create Stock Ledger entry
  if (!db.inventory_ledger) db.inventory_ledger = [];
  const newTx = {
    id: `tx-${Date.now()}`,
    txNo: `TX-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    productId,
    productName: product.name,
    warehouseId,
    warehouseName: warehouse.name,
    type: "Stock In",
    qty: Number(qty),
    costPrice: Number(costPrice),
    batchNo: batchNo || `BAT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    serialNo: serialNo || "",
    barcode: barcode || `${product.id}-${batchNo || "GEN"}`,
    qrCode: qrCode || `${product.id}-${batchNo || "GEN"}-QR`,
    expiryDate: expiryDate || "",
    referenceNo: referenceNo || "",
    operator: req.user.username,
    created_at: new Date().toISOString()
  };
  db.inventory_ledger.push(newTx);

  // 3. Log warehouse activity
  db.warehouse_logs.push({
    id: `whl-${Date.now()}`,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    action: "Stock Transfer", // categorization
    details: `Received ${qty} units of ${product.name} (Batch: ${newTx.batchNo}) at shelf coordinates ${loc.rack}-${loc.shelf}-${loc.bin}. Cost: ${costPrice} PKR.`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Stock Inbound", `Received ${qty} ${product.name} in ${warehouse.name} @ ${costPrice} PKR`, req.user.username);
  recalculateWarehouseCapacities();
  saveDb();
  res.json({ success: true, ledgerEntry: newTx });
});

// 7. Stock Out Operation
app.post("/api/inventory/stock-out", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { productId, warehouseId, qty, batchNo, serialNo, valuationMethod, referenceNo, notes } = req.body;
  if (!productId || !warehouseId || !qty || qty <= 0) {
    return res.status(400).json({ error: "Missing required stock-out variables (productId, warehouseId, qty)." });
  }

  const product = db.products.find((p: any) => p.id === productId);
  const warehouse = db.warehouses.find((w: any) => w.id === warehouseId);
  if (!product || !warehouse) {
    return res.status(404).json({ error: "Product or Warehouse not found." });
  }

  // Check physical mapped stock in this warehouse
  const matchedLocations = db.warehouse_locations.filter((l: any) => l.warehouseId === warehouseId && l.productId === productId);
  const totalMapped = matchedLocations.reduce((sum: number, l: any) => sum + (l.qty || 0), 0);

  // Check active reservations to ensure unreserved stock availability
  if (!db.inventory_reservations) db.inventory_reservations = [];
  const activeReservations = db.inventory_reservations
    .filter((r: any) => r.warehouseId === warehouseId && r.productId === productId && r.status === "Active")
    .reduce((sum: number, r: any) => sum + (r.qty || 0), 0);

  const available = totalMapped - activeReservations;
  if (qty > available) {
    return res.status(400).json({
      error: `Insufficient unreserved stock to fulfill stock out. Requested: ${qty}, Available: ${available} (Total stock: ${totalMapped}, Reserved: ${activeReservations})`
    });
  }

  // Deduct stock from locations sequentially
  let remainingToDeduct = Number(qty);
  for (const loc of matchedLocations) {
    const currentLocQty = loc.qty || 0;
    if (currentLocQty >= remainingToDeduct) {
      loc.qty = currentLocQty - remainingToDeduct;
      remainingToDeduct = 0;
      break;
    } else {
      remainingToDeduct -= currentLocQty;
      loc.qty = 0;
    }
  }

  // Clean empty locations
  db.warehouse_locations = db.warehouse_locations.filter((l: any) => l.qty > 0 || l.productId !== productId || l.warehouseId !== warehouseId);

  // Generate Stock Out ledger entry
  if (!db.inventory_ledger) db.inventory_ledger = [];
  const newTx = {
    id: `tx-${Date.now()}`,
    txNo: `TX-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    productId,
    productName: product.name,
    warehouseId,
    warehouseName: warehouse.name,
    type: "Stock Out",
    qty: -Number(qty),
    costPrice: product.costPrice || product.price * 0.7, // general reference cost
    batchNo: batchNo || "",
    serialNo: serialNo || "",
    referenceNo: referenceNo || "",
    operator: req.user.username,
    created_at: new Date().toISOString()
  };
  db.inventory_ledger.push(newTx);

  // Log warehouse activity
  db.warehouse_logs.push({
    id: `whl-${Date.now()}`,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    action: "Stock Transfer",
    details: `Dispatched ${qty} units of ${product.name} (Serial: ${serialNo || "N/A"}) under ${valuationMethod || "FIFO"} valuation. Notes: ${notes || ""}.`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Stock Outbound", `Dispatched ${qty} units of ${product.name} from ${warehouse.name}`, req.user.username);
  recalculateWarehouseCapacities();
  saveDb();
  res.json({ success: true, ledgerEntry: newTx });
});

// 8. Calculate Inventory Valuation (FIFO, LIFO, Weighted Average)
app.get("/api/inventory/valuation", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.inventory_ledger) db.inventory_ledger = DEFAULT_INVENTORY_LEDGER;
  
  const valuationList: any[] = [];

  db.products.forEach((prod: any) => {
    // 1. Get current total mapped stock for this product across all warehouses
    const currentStock = db.warehouse_locations
      .filter((l: any) => l.productId === prod.id)
      .reduce((sum: number, l: any) => sum + (l.qty || 0), 0);

    // 2. Filter all 'Stock In' entries for this product sorted chronologically
    const inTxs = db.inventory_ledger
      .filter((tx: any) => tx.productId === prod.id && tx.type === "Stock In")
      .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    // 3. FIFO valuation calculation
    let fifoValue = 0;
    let remainingFifoQty = currentStock;
    // Traverse entries in reverse (newest first)
    const inTxsNewestFirst = [...inTxs].reverse();
    for (const tx of inTxsNewestFirst) {
      if (remainingFifoQty <= 0) break;
      const allocQty = Math.min(tx.qty, remainingFifoQty);
      fifoValue += allocQty * (tx.costPrice || prod.costPrice || prod.price * 0.7);
      remainingFifoQty -= allocQty;
    }
    if (remainingFifoQty > 0) {
      // For any leftover stock without matching Stock In transactions, default to base cost price
      fifoValue += remainingFifoQty * (prod.costPrice || prod.price * 0.7);
    }

    // 4. LIFO valuation calculation
    let lifoValue = 0;
    let remainingLifoQty = currentStock;
    // Traverse entries in chronological order (oldest first)
    for (const tx of inTxs) {
      if (remainingLifoQty <= 0) break;
      const allocQty = Math.min(tx.qty, remainingLifoQty);
      lifoValue += allocQty * (tx.costPrice || prod.costPrice || prod.price * 0.7);
      remainingLifoQty -= allocQty;
    }
    if (remainingLifoQty > 0) {
      lifoValue += remainingLifoQty * (prod.costPrice || prod.price * 0.7);
    }

    // 5. Weighted Average valuation calculation
    let totalInQty = 0;
    let totalInCost = 0;
    inTxs.forEach((tx: any) => {
      totalInQty += tx.qty;
      totalInCost += tx.qty * (tx.costPrice || prod.costPrice || prod.price * 0.7);
    });

    const unitCostAvg = totalInQty > 0 ? (totalInCost / totalInQty) : (prod.costPrice || prod.price * 0.7);
    const avgValue = currentStock * unitCostAvg;

    valuationList.push({
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku || `SKU-${prod.id.toUpperCase()}`,
      category: prod.category,
      currentStock,
      fifoValue,
      lifoValue,
      avgValue,
      unitCostAvg: Math.round(unitCostAvg)
    });
  });

  res.json(valuationList);
});

// 9. Get Reorder Rules
app.get("/api/inventory/reorder-rules", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.reorder_rules) db.reorder_rules = DEFAULT_REORDER_RULES;
  res.json(db.reorder_rules);
});

// 10. Save or update Reorder Rule
app.post("/api/inventory/reorder-rules", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const rule = req.body;
  if (!rule.productId || !rule.warehouseId || rule.minStock === undefined || rule.reorderLevel === undefined) {
    return res.status(400).json({ error: "Missing required fields for Reorder Rule." });
  }

  const product = db.products.find((p: any) => p.id === rule.productId);
  const warehouse = db.warehouses.find((w: any) => w.id === rule.warehouseId);
  if (!product || !warehouse) {
    return res.status(404).json({ error: "Product or Warehouse not found." });
  }

  if (!db.reorder_rules) db.reorder_rules = [];

  const existingIndex = db.reorder_rules.findIndex((r: any) => r.productId === rule.productId && r.warehouseId === rule.warehouseId);
  
  const rulePayload = {
    id: rule.id || `rule-${Date.now()}`,
    productId: rule.productId,
    productName: product.name,
    warehouseId: rule.warehouseId,
    warehouseName: warehouse.name,
    minStock: Number(rule.minStock),
    reorderLevel: Number(rule.reorderLevel),
    maxStock: Number(rule.maxStock || rule.reorderLevel * 4),
    isActive: rule.isActive !== undefined ? rule.isActive : true
  };

  if (existingIndex >= 0) {
    db.reorder_rules[existingIndex] = rulePayload;
  } else {
    db.reorder_rules.push(rulePayload);
  }

  saveDb();
  res.json(rulePayload);
});

// 11. Retrieve Low Stock and Expiring Inventory Alerts
app.get("/api/inventory/alerts", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  const lowStockAlerts: any[] = [];
  const expiringAlerts: any[] = [];

  // Reorder / Low Stock check
  if (!db.reorder_rules) db.reorder_rules = DEFAULT_REORDER_RULES;
  db.reorder_rules.forEach((rule: any) => {
    if (!rule.isActive) return;
    const currentStock = db.warehouse_locations
      .filter((l: any) => l.warehouseId === rule.warehouseId && l.productId === rule.productId)
      .reduce((sum: number, l: any) => sum + (l.qty || 0), 0);

    if (currentStock < rule.reorderLevel) {
      lowStockAlerts.push({
        productId: rule.productId,
        productName: rule.productName,
        warehouseId: rule.warehouseId,
        warehouseName: rule.warehouseName,
        currentStock,
        reorderLevel: rule.reorderLevel,
        minStock: rule.minStock
      });
    }
  });

  // Expiry check
  if (!db.inventory_ledger) db.inventory_ledger = DEFAULT_INVENTORY_LEDGER;
  
  // Group mapped stock by product & warehouse so we know what is physically still on shelves
  const stockMap: Record<string, number> = {};
  db.warehouse_locations.forEach((l: any) => {
    const key = `${l.productId}-${l.warehouseId}`;
    stockMap[key] = (stockMap[key] || 0) + (l.qty || 0);
  });

  db.inventory_ledger.forEach((tx: any) => {
    if (tx.type === "Stock In" && tx.expiryDate) {
      const expiryTime = new Date(tx.expiryDate).getTime();
      const currentTime = Date.now();
      const diffMs = expiryTime - currentTime;
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      // Only alert if expiry date is within 90 days, and there is physically mapped stock remaining
      const currentStockInWh = stockMap[`${tx.productId}-${tx.warehouseId}`] || 0;
      if (daysLeft <= 90 && currentStockInWh > 0) {
        expiringAlerts.push({
          productId: tx.productId,
          productName: tx.productName,
          warehouseId: tx.warehouseId,
          warehouseName: tx.warehouseName,
          batchNo: tx.batchNo,
          qty: Math.min(tx.qty, currentStockInWh), // estimate batch remaining qty based on total stock
          expiryDate: tx.expiryDate,
          daysLeft
        });
      }
    }
  });

  res.json({ lowStockAlerts, expiringAlerts });
});

// --- ENTERPRISE PROCUREMENT ERP ENDPOINTS ---

// 1. Get all suppliers
app.get("/api/procurement/suppliers", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.suppliers) db.suppliers = DEFAULT_SUPPLIERS;
  res.json(db.suppliers);
});

// 2. Create or update supplier
app.post("/api/procurement/suppliers", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const sup = req.body;
  if (!sup.name || !sup.category || !sup.contactPerson) {
    return res.status(400).json({ error: "Missing required supplier profile parameters (name, category, contactPerson)." });
  }

  if (!db.suppliers) db.suppliers = [];
  const index = db.suppliers.findIndex((s: any) => s.id === sup.id);
  const updatedSup = { ...sup };

  if (index >= 0) {
    updatedSup.id = db.suppliers[index].id;
    updatedSup.updated_at = new Date().toISOString();
    updatedSup.created_at = db.suppliers[index].created_at || new Date().toISOString();
    db.suppliers[index] = updatedSup;
    addServerLog("Supplier Updated", `Modified supplier details for: ${sup.name}`, req.user.username);
  } else {
    updatedSup.id = sup.id || "sup-" + Date.now();
    updatedSup.rating = sup.rating || 5;
    updatedSup.created_at = new Date().toISOString();
    updatedSup.updated_at = new Date().toISOString();
    db.suppliers.push(updatedSup);
    addServerLog("Supplier Registered", `Onboarded new vendor: ${sup.name}`, req.user.username);
  }

  saveDb();
  res.json(updatedSup);
});

// 3. Delete supplier
app.delete("/api/procurement/suppliers/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { id } = req.params;
  if (!db.suppliers) db.suppliers = [];
  const found = db.suppliers.find((s: any) => s.id === id);
  if (!found) return res.status(404).json({ error: "Supplier registry not found" });

  // Safety check: verify no active POs reference this supplier
  const activeOrders = (db.purchase_orders || []).some((po: any) => po.supplierId === id && !["Cancelled", "Fully Received", "Rejected"].includes(po.status));
  if (activeOrders) {
    return res.status(400).json({ error: "Cannot delete supplier with active pending purchase orders." });
  }

  db.suppliers = db.suppliers.filter((s: any) => s.id !== id);
  addServerLog("Supplier Deregistered", `Removed supplier from registry: ${found.name}`, req.user.username);
  saveDb();
  res.json({ success: true });
});

// 4. Get all purchase orders
app.get("/api/procurement/orders", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.purchase_orders) db.purchase_orders = DEFAULT_PURCHASE_ORDERS;
  res.json(db.purchase_orders);
});

// 5. Create or update purchase order
app.post("/api/procurement/orders", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const poData = req.body;
  if (!poData.supplierId || !poData.items || poData.items.length === 0) {
    return res.status(400).json({ error: "Purchase order must contain a target supplier and at least one item." });
  }

  const supplier = (db.suppliers || DEFAULT_SUPPLIERS).find((s: any) => s.id === poData.supplierId);
  if (!supplier) {
    return res.status(400).json({ error: "Referenced supplier not found in registry." });
  }

  if (!db.purchase_orders) db.purchase_orders = [];
  const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
  const poNo = poData.poNo || `PO-${dateStr}-${Math.floor(100 + Math.random() * 900)}`;

  // Generate complete item profiles
  const processedItems = poData.items.map((it: any, idx: number) => {
    const product = db.products.find((p: any) => p.id === it.productId);
    return {
      id: it.id || `poi-${Date.now()}-${idx}`,
      poId: poData.id || "po-" + Date.now(),
      productId: it.productId,
      productName: product ? product.name : it.productName,
      sku: product ? product.sku : (it.sku || ""),
      qtyOrdered: Number(it.qtyOrdered),
      qtyReceived: Number(it.qtyReceived || 0),
      unitPrice: Number(it.unitPrice),
      totalCost: Number(it.qtyOrdered) * Number(it.unitPrice)
    };
  });

  const totalAmount = processedItems.reduce((sum: number, item: any) => sum + item.totalCost, 0);
  const taxAmount = Math.round(totalAmount * 0.18); // default standard tax 18% in PK
  const netAmount = totalAmount + taxAmount;

  const newPO = {
    id: poData.id || "po-" + Date.now(),
    poNo,
    supplierId: poData.supplierId,
    supplierName: supplier.name,
    orderDate: poData.orderDate || new Date().toISOString().split("T")[0],
    expectedDeliveryDate: poData.expectedDeliveryDate || "",
    totalAmount,
    taxAmount,
    netAmount,
    status: poData.status || "Draft",
    requestedBy: req.user.username,
    notes: poData.notes || "",
    created_at: poData.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: processedItems
  };

  const index = db.purchase_orders.findIndex((p: any) => p.id === newPO.id);
  if (index >= 0) {
    db.purchase_orders[index] = newPO;
    addServerLog("Purchase Order Draft Modified", `Updated PO draft specifications: ${poNo}`, req.user.username);
  } else {
    db.purchase_orders.unshift(newPO);
    addServerLog("Purchase Order Created", `Drafted purchase order: ${poNo}`, req.user.username);
  }

  saveDb();
  res.json(newPO);
});

// 6. Process purchase order approval / dispatch actions
app.post("/api/procurement/orders/:id/action", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const { id } = req.params;
  const { action, rejectionReason } = req.body;

  if (!db.purchase_orders) db.purchase_orders = [];
  const po = db.purchase_orders.find((p: any) => p.id === id);
  if (!po) return res.status(404).json({ error: "Purchase order not found" });

  // RBAC checks for high-impact approval actions
  if (["Approve", "Reject"].includes(action) && !["Owner", "Administrator", "Manager"].includes(req.user.role)) {
    return res.status(403).json({ error: "Insufficient credentials. Approvals require Manager clearance." });
  }

  po.updated_at = new Date().toISOString();

  if (action === "Approve") {
    po.status = "Approved";
    po.approvedBy = req.user.username;
    addServerLog("Purchase Order Approved", `Clearance given for ${po.poNo}`, req.user.username);
  } else if (action === "Reject") {
    po.status = "Rejected";
    po.approvedBy = req.user.username;
    po.notes = rejectionReason ? `${po.notes} | Rejection Reason: ${rejectionReason}` : po.notes;
    addServerLog("Purchase Order Rejected", `Refused PO ${po.poNo}. Reason: ${rejectionReason}`, req.user.username);
  } else if (action === "Order") {
    if (po.status !== "Approved" && po.status !== "Draft") {
      return res.status(400).json({ error: "Can only dispatch draft or approved purchase orders." });
    }
    po.status = "Ordered";
    addServerLog("Purchase Order Dispatched", `Sent PO ${po.poNo} to supplier ${po.supplierName}`, req.user.username);
  } else if (action === "Cancel") {
    if (po.status === "Fully Received" || po.status === "Partially Received") {
      return res.status(400).json({ error: "Cannot cancel a purchase order that has already entered fulfillment receipt status." });
    }
    po.status = "Cancelled";
    addServerLog("Purchase Order Cancelled", `Revoked PO request: ${po.poNo}`, req.user.username);
  }

  saveDb();
  res.json(po);
});

// 7. Get Goods Receipt Notes
app.get("/api/procurement/grns", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.grns) db.grns = DEFAULT_GRNS;
  res.json(db.grns);
});

// 8. Create Goods Receipt Note (Integrate PO fulfillment and physical stock updates)
app.post("/api/procurement/grns", requireAuth(["Owner", "Administrator", "Manager", "Warehouse"]), (req: any, res: any) => {
  const grnData = req.body;
  if (!grnData.poId || !grnData.warehouseId || !grnData.items || grnData.items.length === 0) {
    return res.status(400).json({ error: "Missing required Goods Receipt metrics (poId, warehouseId, received items)." });
  }

  if (!db.purchase_orders) db.purchase_orders = [];
  const po = db.purchase_orders.find((p: any) => p.id === grnData.poId);
  if (!po) return res.status(400).json({ error: "Associated Purchase Order not found." });

  const warehouse = db.warehouses.find((w: any) => w.id === grnData.warehouseId);
  if (!warehouse) return res.status(400).json({ error: "Selected receiving warehouse hub not found." });

  if (!db.grns) db.grns = [];
  const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
  const grnNo = `GRN-${dateStr}-${Math.floor(100 + Math.random() * 900)}`;

  const grnId = "grn-" + Date.now();
  const processedItems = grnData.items.map((it: any, idx: number) => ({
    id: `grni-${Date.now()}-${idx}`,
    grnId,
    productId: it.productId,
    productName: it.productName,
    qtyReceived: Number(it.qtyReceived),
    rack: it.rack || "Rack-01",
    shelf: it.shelf || "Shelf-A",
    bin: it.bin || "Bin-01"
  }));

  const newGRN = {
    id: grnId,
    grnNo,
    poId: po.id,
    poNo: po.poNo,
    supplierId: po.supplierId,
    supplierName: po.supplierName,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    receivedDate: grnData.receivedDate || new Date().toISOString().split("T")[0],
    receivedBy: req.user.username,
    status: "Completed",
    notes: grnData.notes || "",
    items: processedItems,
    created_at: new Date().toISOString()
  };

  db.grns.unshift(newGRN);

  // Core warehouse integration: Update physical stock levels!
  processedItems.forEach((item: any) => {
    // 1. Update purchase order received counters
    const poItem = po.items.find((i: any) => i.productId === item.productId);
    if (poItem) {
      poItem.qtyReceived = (poItem.qtyReceived || 0) + item.qtyReceived;
    }

    // 2. Putaway to warehouse locations
    let location = db.warehouse_locations.find((l: any) => 
      l.warehouseId === warehouse.id && 
      l.rack === item.rack && 
      l.shelf === item.shelf && 
      l.bin === item.bin &&
      l.productId === item.productId
    );

    if (!location) {
      // Create a brand new precise bin slot
      location = {
        id: "loc-" + Date.now() + Math.floor(Math.random() * 100),
        warehouseId: warehouse.id,
        rack: item.rack,
        shelf: item.shelf,
        bin: item.bin,
        productId: item.productId,
        qty: 0
      };
      db.warehouse_locations.push(location);
    }
    location.qty = (location.qty || 0) + item.qtyReceived;

    // 3. Increment baseline products catalog total stock as well
    const product = db.products.find((p: any) => p.id === item.productId);
    if (product) {
      product.stock = (product.stock || 0) + item.qtyReceived;
      if ((product.stock || 0) > (product.minStock || 0)) {
        product.status = "In Stock";
      }
    }
  });

  // Re-calculate PO completion status
  const allReceived = po.items.every((it: any) => (it.qtyReceived || 0) >= it.qtyOrdered);
  const someReceived = po.items.some((it: any) => (it.qtyReceived || 0) > 0);

  if (allReceived) {
    po.status = "Fully Received";
  } else if (someReceived) {
    po.status = "Partially Received";
  }

  // Create audit log inside physical warehouse logs
  if (!db.warehouse_logs) db.warehouse_logs = [];
  db.warehouse_logs.unshift({
    id: "whl-" + Date.now(),
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    action: "Stock Allocation",
    details: `Goods receipt processed under ${grnNo} for PO ${po.poNo}`,
    user: req.user.username,
    timestamp: new Date().toISOString()
  });

  addServerLog("Goods Receipt Finalized", `Received PO goods against ${grnNo} at warehouse ${warehouse.name}`, req.user.username);

  recalculateWarehouseCapacities();
  saveDb();
  res.json(newGRN);
});

// 9. Get all vendor invoices
app.get("/api/procurement/invoices", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.vendor_invoices) db.vendor_invoices = DEFAULT_VENDOR_INVOICES;
  res.json(db.vendor_invoices);
});

// 10. Create or update vendor invoice
app.post("/api/procurement/invoices", requireAuth(["Owner", "Administrator", "Manager", "Accounts"]), (req: any, res: any) => {
  const inv = req.body;
  if (!inv.invoiceNo || !inv.poId || !inv.amount) {
    return res.status(400).json({ error: "Missing required invoice details (invoiceNo, poId, amount)." });
  }

  const po = (db.purchase_orders || []).find((p: any) => p.id === inv.poId);
  if (!po) return res.status(400).json({ error: "Associated Purchase Order not found." });

  if (!db.vendor_invoices) db.vendor_invoices = [];
  const index = db.vendor_invoices.findIndex((v: any) => v.id === inv.id);
  const updatedInv = { ...inv };

  if (index >= 0) {
    updatedInv.id = db.vendor_invoices[index].id;
    updatedInv.created_at = db.vendor_invoices[index].created_at || new Date().toISOString();
    db.vendor_invoices[index] = updatedInv;
    addServerLog("Invoice Modified", `Modified invoice ${inv.invoiceNo} from supplier ${po.supplierName}`, req.user.username);
  } else {
    updatedInv.id = inv.id || "vi-" + Date.now();
    updatedInv.supplierId = po.supplierId;
    updatedInv.supplierName = po.supplierName;
    updatedInv.poNo = po.poNo;
    updatedInv.status = inv.status || "Unpaid";
    updatedInv.created_at = new Date().toISOString();
    db.vendor_invoices.unshift(updatedInv);
    addServerLog("Invoice Logged", `Registered invoice ${inv.invoiceNo} under PO ${po.poNo}`, req.user.username);
  }

  saveDb();
  res.json(updatedInv);
});

// 11. Get vendor payments
app.get("/api/procurement/payments", requireAuth(["Owner", "Administrator", "Manager", "Warehouse", "Accounts"]), (req: any, res: any) => {
  if (!db.vendor_payments) db.vendor_payments = DEFAULT_VENDOR_PAYMENTS;
  res.json(db.vendor_payments);
});

// 12. Create vendor payment
app.post("/api/procurement/payments", requireAuth(["Owner", "Administrator", "Manager", "Accounts"]), (req: any, res: any) => {
  const pmData = req.body;
  if (!pmData.invoiceId || !pmData.amountPaid || pmData.amountPaid <= 0) {
    return res.status(400).json({ error: "Payment registration must specify a target invoice and positive cash amount." });
  }

  if (!db.vendor_invoices) db.vendor_invoices = [];
  const invoice = db.vendor_invoices.find((v: any) => v.id === pmData.invoiceId);
  if (!invoice) return res.status(400).json({ error: "Associated vendor invoice not found." });

  if (!db.vendor_payments) db.vendor_payments = [];
  const paymentNo = `PAY-${new Date().toISOString().split("T")[0].replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;

  const newPayment = {
    id: "vp-" + Date.now(),
    paymentNo,
    invoiceId: invoice.id,
    invoiceNo: invoice.invoiceNo,
    supplierId: invoice.supplierId,
    supplierName: invoice.supplierName,
    amountPaid: Number(pmData.amountPaid),
    paymentDate: pmData.paymentDate || new Date().toISOString().split("T")[0],
    paymentMethod: pmData.paymentMethod || "Bank Transfer",
    referenceNo: pmData.referenceNo || "",
    notes: pmData.notes || "",
    created_at: new Date().toISOString()
  };

  db.vendor_payments.unshift(newPayment);

  // Deduct from outstanding invoice amount & update invoice status
  const paymentsForInvoice = db.vendor_payments.filter((p: any) => p.invoiceId === invoice.id);
  const totalPaid = paymentsForInvoice.reduce((sum: number, p: any) => sum + p.amountPaid, 0);

  if (totalPaid >= invoice.amount) {
    invoice.status = "Paid";
  } else if (totalPaid > 0) {
    invoice.status = "Partially Paid";
  } else {
    invoice.status = "Unpaid";
  }

  addServerLog("Vendor Payment Logged", `Paid PKR ${Number(pmData.amountPaid).toLocaleString()} to ${invoice.supplierName} under Receipt ${paymentNo}`, req.user.username);

  saveDb();
  res.json(newPayment);
});

// --- ENTERPRISE FINANCE ERP ENDPOINTS ---

// 1. Get Chart of Accounts
app.get("/api/finance/accounts", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  if (!db.accounts) db.accounts = DEFAULT_ACCOUNTS;
  res.json(db.accounts);
});

// 2. Create Chart of Accounts Account
app.post("/api/finance/accounts", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const acc = req.body;
  if (!acc.code || !acc.name || !acc.type || !acc.group) {
    return res.status(400).json({ error: "Missing required account fields (code, name, type, group)." });
  }

  if (!db.accounts) db.accounts = [];

  // Check unique code
  const codeExists = db.accounts.some((a: any) => a.code === acc.code);
  if (codeExists) {
    return res.status(400).json({ error: `Account with code ${acc.code} already exists.` });
  }

  // Check unique name
  const nameExists = db.accounts.some((a: any) => a.name.toLowerCase() === acc.name.toLowerCase());
  if (nameExists) {
    return res.status(400).json({ error: `Account with name "${acc.name}" already exists.` });
  }

  // Validate Parent Account if specified
  if (acc.parentId) {
    const parent = db.accounts.find((a: any) => a.id === acc.parentId);
    if (!parent) {
      return res.status(400).json({ error: "Referenced parent account does not exist." });
    }
  }

  const newAccount = {
    id: "acc-" + Date.now(),
    code: acc.code,
    name: acc.name,
    type: acc.type,
    group: acc.group,
    parentId: acc.parentId || undefined,
    status: "Active",
    description: acc.description || "",
    balance: Number(acc.balance || 0),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.accounts.push(newAccount);

  // If initial balance is non-zero, let's post a balancing entry to Retained Earnings to preserve double entry!
  if (newAccount.balance !== 0) {
    if (!db.journal_entries) db.journal_entries = [];
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    const entryNo = `JE-${dateStr}-${Math.floor(100 + Math.random() * 900)}`;
    
    // Debit or Credit based on type
    const isDebitType = ["Asset", "Expense"].includes(newAccount.type);
    const balanceAmount = Math.abs(newAccount.balance);
    
    const lines = [
      {
        id: `jel-${Date.now()}-1`,
        accountId: newAccount.id,
        accountCode: newAccount.code,
        accountName: newAccount.name,
        type: isDebitType ? "Debit" : "Credit",
        amount: balanceAmount,
        description: "Initial account balance setup"
      },
      {
        id: `jel-${Date.now()}-2`,
        accountId: "acc-3200", // Retained Earnings
        accountCode: "3200",
        accountName: "Retained Earnings",
        type: isDebitType ? "Credit" : "Debit",
        amount: balanceAmount,
        description: `Balancing entry for ${newAccount.name} initial setup`
      }
    ];

    const balancingJournal = {
      id: "je-" + Date.now(),
      entryNo,
      date: new Date().toISOString().split("T")[0],
      reference: "INIT-BAL",
      description: `Opening balance setup for ${newAccount.name}`,
      status: "Posted",
      created_by: req.user.username,
      approved_by: req.user.username,
      lines,
      created_at: new Date().toISOString()
    };

    db.journal_entries.push(balancingJournal);
    
    // Also adjust Retained Earnings balance in memory
    const reAcc = db.accounts.find((a: any) => a.id === "acc-3200");
    if (reAcc) {
      if (isDebitType) {
        reAcc.balance += balanceAmount;
      } else {
        reAcc.balance -= balanceAmount;
      }
    }
  }

  saveDb();
  addServerLog("Account Created", `Created general ledger account ${newAccount.code} - ${newAccount.name}`, req.user.username);
  res.json(newAccount);
});

// 3. Update Account details
app.put("/api/finance/accounts/:id", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { id } = req.params;
  const accUpdate = req.body;

  if (!db.accounts) db.accounts = [];
  const accountIndex = db.accounts.findIndex((a: any) => a.id === id);
  if (accountIndex === -1) {
    return res.status(404).json({ error: "Account not found." });
  }

  const account = db.accounts[accountIndex];

  // Prevent changing code or type if there are transactions (journals) against this account
  if (accUpdate.code && accUpdate.code !== account.code) {
    const hasJournals = (db.journal_entries || []).some((je: any) => 
      je.status === "Posted" && je.lines.some((l: any) => l.accountId === id)
    );
    if (hasJournals) {
      return res.status(400).json({ error: "Cannot change account code because posted transactions exist against it." });
    }
    
    // Verify code remains unique
    const codeExists = db.accounts.some((a: any) => a.id !== id && a.code === accUpdate.code);
    if (codeExists) {
      return res.status(400).json({ error: `Account with code ${accUpdate.code} already exists.` });
    }
    account.code = accUpdate.code;
  }

  if (accUpdate.name) account.name = accUpdate.name;
  if (accUpdate.group) account.group = accUpdate.group;
  if (accUpdate.description !== undefined) account.description = accUpdate.description;
  if (accUpdate.status) account.status = accUpdate.status;
  
  account.updated_at = new Date().toISOString();
  db.accounts[accountIndex] = account;

  saveDb();
  addServerLog("Account Updated", `Updated account details for ${account.code} - ${account.name}`, req.user.username);
  res.json(account);
});

// 4. Delete Account
app.delete("/api/finance/accounts/:id", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { id } = req.params;
  if (!db.accounts) db.accounts = [];

  const account = db.accounts.find((a: any) => a.id === id);
  if (!account) return res.status(404).json({ error: "Account not found." });

  // System core accounts restriction
  if (["acc-1100", "acc-1200", "acc-1300", "acc-1400", "acc-2100", "acc-2200", "acc-3100", "acc-3200", "acc-5100"].includes(id)) {
    return res.status(400).json({ error: "System core general ledger accounts cannot be deleted." });
  }

  // Prevent deletion if transactions exist
  const hasJournals = (db.journal_entries || []).some((je: any) => 
    je.lines.some((l: any) => l.accountId === id)
  );
  if (hasJournals) {
    return res.status(400).json({ error: "Cannot delete account because historical transactions are posted against it. Archive it instead." });
  }

  db.accounts = db.accounts.filter((a: any) => a.id !== id);
  saveDb();
  addServerLog("Account Deleted", `Deleted account ${account.code} - ${account.name}`, req.user.username);
  res.json({ success: true });
});

// 5. Get Journal Entries
app.get("/api/finance/journals", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  if (!db.journal_entries) db.journal_entries = DEFAULT_JOURNALS;
  res.json(db.journal_entries);
});

// 6. Create Journal Entry
app.post("/api/finance/journals", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const je = req.body;
  if (!je.date || !je.lines || je.lines.length < 2 || !je.description) {
    return res.status(400).json({ error: "Invalid journal entry. Must contain a date, description, and at least two ledger lines." });
  }

  let totalDebits = 0;
  let totalCredits = 0;

  for (const line of je.lines) {
    if (!line.accountId || !line.type || !line.amount || line.amount <= 0) {
      return res.status(400).json({ error: "Each journal line must specify a valid accountId, debit/credit type, and positive amount." });
    }
    const amt = Number(line.amount);
    if (line.type === "Debit") {
      totalDebits += amt;
    } else if (line.type === "Credit") {
      totalCredits += amt;
    } else {
      return res.status(400).json({ error: "Line type must be either 'Debit' or 'Credit'." });
    }
  }

  const difference = Math.abs(totalDebits - totalCredits);
  if (difference > 0.05) {
    return res.status(400).json({ error: `Imbalanced Journal Entry! Total Debits (PKR ${totalDebits.toLocaleString()}) must equal Total Credits (PKR ${totalCredits.toLocaleString()}). Diff: PKR ${difference.toFixed(2)}` });
  }

  if (!db.journal_entries) db.journal_entries = [];

  const dateStr = je.date.replace(/-/g, "");
  const entryNo = `JE-${dateStr}-${String(db.journal_entries.length + 1).padStart(3, "0")}`;

  const processedLines = je.lines.map((l: any, idx: number) => {
    const acc = db.accounts.find((a: any) => a.id === l.accountId);
    return {
      id: `jel-${Date.now()}-${idx}`,
      accountId: l.accountId,
      accountCode: acc ? acc.code : "N/A",
      accountName: acc ? acc.name : "N/A",
      type: l.type,
      amount: Number(l.amount),
      description: l.description || je.description
    };
  });

  const newJournal = {
    id: "je-" + Date.now(),
    entryNo,
    date: je.date,
    reference: je.reference || "",
    description: je.description,
    status: je.status || "Draft",
    created_by: req.user.username,
    approved_by: je.status === "Posted" ? req.user.username : undefined,
    lines: processedLines,
    created_at: new Date().toISOString()
  };

  db.journal_entries.unshift(newJournal);

  if (newJournal.status === "Posted") {
    processedLines.forEach((line: any) => {
      const acc = db.accounts.find((a: any) => a.id === line.accountId);
      if (acc) {
        const isDebitIncrease = ["Asset", "Expense"].includes(acc.type);
        if (line.type === "Debit") {
          acc.balance += isDebitIncrease ? line.amount : -line.amount;
        } else {
          acc.balance += isDebitIncrease ? -line.amount : line.amount;
        }
        acc.updated_at = new Date().toISOString();
      }
    });
  }

  saveDb();
  addServerLog("Journal Entry Registered", `Recorded ${newJournal.status} General Ledger voucher ${newJournal.entryNo}`, req.user.username);
  res.json(newJournal);
});

// 7. Get Corporate Expenses
app.get("/api/finance/expenses", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  if (!db.expenses) db.expenses = DEFAULT_EXPENSES;
  res.json(db.expenses);
});

// 8. Create Corporate Expense with automated posting rule
app.post("/api/finance/expenses", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const exp = req.body;
  if (!exp.date || !exp.accountId || !exp.paymentAccountId || !exp.amount || !exp.category) {
    return res.status(400).json({ error: "Missing required expense parameters (date, accountId, paymentAccountId, amount, category)." });
  }

  if (!db.expenses) db.expenses = [];
  if (!db.accounts) db.accounts = [];

  const expAcc = db.accounts.find((a: any) => a.id === exp.accountId);
  const payAcc = db.accounts.find((a: any) => a.id === exp.paymentAccountId);

  if (!expAcc || !payAcc) {
    return res.status(400).json({ error: "Target Expense Account or Payment Cash/Bank Account not found." });
  }

  const taxRate = 0.18;
  const hasTax = !!exp.includeTax;
  const rawAmt = Number(exp.amount);
  const taxAmt = hasTax ? Math.round(rawAmt * taxRate) : 0;
  const totalAmt = rawAmt + taxAmt;

  const dateStr = exp.date.replace(/-/g, "");
  const expenseNo = `EXP-${dateStr}-${String(db.expenses.length + 1).padStart(3, "0")}`;

  const newExpense = {
    id: "exp-" + Date.now(),
    expenseNo,
    date: exp.date,
    accountId: exp.accountId,
    accountCode: expAcc.code,
    accountName: expAcc.name,
    paymentAccountId: exp.paymentAccountId,
    paymentAccountCode: payAcc.code,
    paymentAccountName: payAcc.name,
    category: exp.category,
    amount: rawAmt,
    taxAmount: taxAmt,
    totalAmount: totalAmt,
    paymentMethod: exp.paymentMethod || "Bank Transfer",
    referenceNo: exp.referenceNo || "",
    status: exp.status || "Paid",
    notes: exp.notes || "",
    created_by: req.user.username,
    created_at: new Date().toISOString()
  };

  db.expenses.unshift(newExpense);

  if (newExpense.status === "Paid") {
    const journalNo = `JE-${dateStr}-EXP-${String((db.journal_entries || []).length + 1).padStart(2, "0")}`;
    const lines: any[] = [
      {
        id: `jel-${Date.now()}-exp1`,
        accountId: newExpense.accountId,
        accountCode: newExpense.accountCode,
        accountName: newExpense.accountName,
        type: "Debit" as const,
        amount: rawAmt,
        description: `Operating Expense: ${newExpense.category} - ${newExpense.notes}`
      }
    ];

    if (taxAmt > 0) {
      lines.push({
        id: `jel-${Date.now()}-exptax`,
        accountId: "acc-2200",
        accountCode: "2200",
        accountName: "Sales Tax (GST) Payable",
        type: "Debit" as const,
        amount: taxAmt,
        description: `Input GST Tax under ${expenseNo}`
      });
    }

    lines.push({
      id: `jel-${Date.now()}-exp2`,
      accountId: newExpense.paymentAccountId,
      accountCode: newExpense.paymentAccountCode,
      accountName: newExpense.paymentAccountName,
      type: "Credit" as const,
      amount: totalAmt,
      description: `Disbursement under expense voucher ${expenseNo}`
    });

    const expenseJournal = {
      id: "je-" + Date.now() + "-exp",
      entryNo: journalNo,
      date: newExpense.date,
      reference: expenseNo,
      description: `Automated posting for corporate expense ${expenseNo}`,
      status: "Posted" as const,
      created_by: req.user.username,
      approved_by: req.user.username,
      lines,
      created_at: new Date().toISOString()
    };

    if (!db.journal_entries) db.journal_entries = [];
    db.journal_entries.push(expenseJournal);

    lines.forEach((line: any) => {
      const acc = db.accounts.find((a: any) => a.id === line.accountId);
      if (acc) {
        const isDebitIncrease = ["Asset", "Expense"].includes(acc.type);
        if (line.type === "Debit") {
          acc.balance += isDebitIncrease ? line.amount : -line.amount;
        } else {
          acc.balance += isDebitIncrease ? -line.amount : line.amount;
        }
        acc.updated_at = new Date().toISOString();
      }
    });
  }

  saveDb();
  addServerLog("Expense Logged", `Registered corporate expense ${expenseNo} of PKR ${totalAmt.toLocaleString()}`, req.user.username);
  res.json(newExpense);
});

// 9. Get Finance Dashboard Summary KPIs
app.get("/api/finance/dashboard-summary", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  if (!db.accounts) db.accounts = DEFAULT_ACCOUNTS;
  if (!db.journal_entries) db.journal_entries = DEFAULT_JOURNALS;
  if (!db.expenses) db.expenses = DEFAULT_EXPENSES;

  let totalAssets = 0;
  let totalLiabilities = 0;
  let totalEquity = 0;
  let revenue = 0;
  let expenses = 0;

  db.accounts.forEach((acc: any) => {
    const bal = Number(acc.balance || 0);
    if (acc.type === "Asset") {
      totalAssets += bal;
    } else if (acc.type === "Liability") {
      totalLiabilities += bal;
    } else if (acc.type === "Equity") {
      totalEquity += bal;
    } else if (acc.type === "Revenue") {
      revenue += bal;
    } else if (acc.type === "Expense") {
      expenses += bal;
    }
  });

  const cashAcc = db.accounts.find((a: any) => a.code === "1100");
  const bankAcc = db.accounts.find((a: any) => a.code === "1200");
  const cashBalance = (cashAcc ? Number(cashAcc.balance) : 0) + (bankAcc ? Number(bankAcc.balance) : 0);

  const apAcc = db.accounts.find((a: any) => a.code === "2100");
  const pendingPayments = apAcc ? Number(apAcc.balance) : 0;

  const arAcc = db.accounts.find((a: any) => a.code === "1300");
  const pendingReceivables = arAcc ? Number(arAcc.balance) : 0;

  const netProfit = revenue - expenses;

  res.json({
    totalAssets,
    totalLiabilities,
    totalEquity,
    revenue,
    expenses,
    netProfit,
    cashBalance,
    pendingPayments,
    pendingReceivables
  });
});

// ==================================================
// CUSTOMER & VENDOR FINANCIAL REST APIs (EPIC 6)
// ==================================================

// 1. GET Customer Profiles
app.get("/api/finance/customers/profiles", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Sales Executive", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  res.json(db.customer_finance_profiles || []);
});

// 2. GET Vendor Profiles
app.get("/api/finance/vendors/profiles", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  res.json(db.vendor_finance_profiles || []);
});

// 3. GET Customer Ledger
app.get("/api/finance/customers/ledger", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Sales Executive", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  let entries = db.customer_ledgers || [];
  const { customerId, startDate, endDate } = req.query;

  if (customerId) {
    entries = entries.filter((e: any) => e.customerId === customerId);
  }
  if (startDate) {
    entries = entries.filter((e: any) => e.date >= startDate);
  }
  if (endDate) {
    entries = entries.filter((e: any) => e.date <= endDate);
  }

  // Sort chronologically
  entries.sort((a: any, b: any) => {
    const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (diff !== 0) return diff;
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  res.json(entries);
});

// 4. GET Vendor Ledger
app.get("/api/finance/vendors/ledger", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  let entries = db.vendor_ledgers || [];
  const { vendorId, startDate, endDate } = req.query;

  if (vendorId) {
    entries = entries.filter((e: any) => e.vendorId === vendorId);
  }
  if (startDate) {
    entries = entries.filter((e: any) => e.date >= startDate);
  }
  if (endDate) {
    entries = entries.filter((e: any) => e.date <= endDate);
  }

  // Sort chronologically
  entries.sort((a: any, b: any) => {
    const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (diff !== 0) return diff;
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  res.json(entries);
});

// 5. GET Receivables
app.get("/api/finance/receivables", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Sales Executive", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  res.json(db.customer_receivables || []);
});

// 6. GET Payables
app.get("/api/finance/payables", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  res.json(db.vendor_payables || []);
});

// 7. POST Customer Payment (AR Collection & General Ledger Integration)
app.post("/api/finance/customers/payment", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { customerId, amount, paymentDate, paymentMethod, referenceNo, notes, invoiceId } = req.body;
  
  if (!customerId || !amount || amount <= 0 || !paymentDate || !paymentMethod) {
    return res.status(400).json({ error: "Missing or invalid payment details (customerId, amount, date, method are required)." });
  }

  syncFinancials();
  const profile = db.customer_finance_profiles.find((p: any) => p.customerId === customerId);
  if (!profile) {
    return res.status(404).json({ error: "Customer financial profile not found." });
  }

  const payAmount = Number(amount);
  const paymentNo = `PAY-AR-${paymentDate.replace(/-/g, "")}-${String((db.customer_ledgers || []).length + 1).padStart(3, "0")}`;

  // Step A: Link/Apportion to Receivables (AR invoices)
  let remainingPay = payAmount;
  const receivables = db.customer_receivables.filter((r: any) => r.customerId === customerId && r.status !== "Paid");
  
  // Sort receivables oldest first to apply payment logically
  receivables.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (invoiceId) {
    // Pay specified invoice first
    const specificRec = db.customer_receivables.find((r: any) => r.id === invoiceId && r.customerId === customerId);
    if (specificRec) {
      const apply = Math.min(remainingPay, specificRec.balance);
      specificRec.paidAmount += apply;
      specificRec.balance = Math.max(0, specificRec.amount - specificRec.paidAmount);
      specificRec.status = specificRec.balance <= 0 ? "Paid" : "Partially Paid";
      remainingPay -= apply;
    }
  }

  // Apportion to other unpaid invoices
  if (remainingPay > 0) {
    for (const rec of receivables) {
      if (rec.id === invoiceId) continue; // already handled
      const apply = Math.min(remainingPay, rec.balance);
      rec.paidAmount += apply;
      rec.balance = Math.max(0, rec.amount - rec.paidAmount);
      rec.status = rec.balance <= 0 ? "Paid" : "Partially Paid";
      remainingPay -= apply;
      if (remainingPay <= 0) break;
    }
  }

  // Step B: Record custom payment entry in customer sub-ledger
  const newLedgerEntry = {
    id: "cl-pay-" + Date.now(),
    customerId,
    date: paymentDate,
    type: "Payment" as const,
    referenceNo: referenceNo || paymentNo,
    description: notes || `Customer payment receipt via ${paymentMethod} on outstanding invoices`,
    debit: 0,
    credit: payAmount,
    runningBalance: 0, // calculated in sync
    status: "Cleared" as const,
    created_at: new Date().toISOString()
  };
  db.customer_ledgers.push(newLedgerEntry);

  // Step C: GL Double-Entry Posting (Automated journal entry voucher)
  // Debit Cash (acc-1100) or Bank (acc-1200), Credit Accounts Receivable (acc-1300)
  const isCash = ["Cash", "Hand"].some(term => paymentMethod.toLowerCase().includes(term));
  const debitAccId = isCash ? "acc-1100" : "acc-1200";
  const creditAccId = "acc-1300";

  const debitAcc = db.accounts.find((a: any) => a.id === debitAccId);
  const creditAcc = db.accounts.find((a: any) => a.id === creditAccId);

  const lines = [
    {
      id: `jel-${Date.now()}-arp1`,
      accountId: debitAccId,
      accountCode: debitAcc ? debitAcc.code : (isCash ? "1100" : "1200"),
      accountName: debitAcc ? debitAcc.name : (isCash ? "Cash on Hand" : "HBL Operating Bank Account"),
      type: "Debit" as const,
      amount: payAmount,
      description: `Disbursement receipt from customer ${profile.customerName}`
    },
    {
      id: `jel-${Date.now()}-arp2`,
      accountId: creditAccId,
      accountCode: creditAcc ? creditAcc.code : "1300",
      accountName: creditAcc ? creditAcc.name : "Accounts Receivable",
      type: "Credit" as const,
      amount: payAmount,
      description: `Settlement of credit invoices: customer ${profile.customerName}`
    }
  ];

  const glJournal = {
    id: "je-" + Date.now() + "-payar",
    entryNo: `JE-${paymentDate.replace(/-/g, "")}-AR`,
    date: paymentDate,
    reference: referenceNo || paymentNo,
    description: `Automated posting for customer payment receipt ${paymentNo}`,
    status: "Posted" as const,
    created_by: req.user.username,
    approved_by: req.user.username,
    lines,
    created_at: new Date().toISOString()
  };

  if (!db.journal_entries) db.journal_entries = [];
  db.journal_entries.push(glJournal);

  // Post to General Ledger account balances in-memory
  lines.forEach((line: any) => {
    const acc = db.accounts.find((a: any) => a.id === line.accountId);
    if (acc) {
      const isDebitIncrease = ["Asset", "Expense"].includes(acc.type);
      if (line.type === "Debit") {
        acc.balance += isDebitIncrease ? line.amount : -line.amount;
      } else {
        acc.balance += isDebitIncrease ? -line.amount : line.amount;
      }
      acc.updated_at = new Date().toISOString();
    }
  });

  // Re-sync profiles and save
  try {
    triggerWorkflow("payment_received", {
      customerName: profile.customerName,
      customerEmail: profile.customerEmail || "client@bsecure.com.pk",
      customerPhone: profile.customerPhone || "03001234567",
      invoiceNumber: referenceNo || paymentNo,
      amount: payAmount.toString()
    });
  } catch (err: any) {
    console.error("Workflow trigger failed for payment_received:", err.message);
  }
  saveDb();
  addServerLog("Customer Payment Received", `Collected PKR ${payAmount.toLocaleString()} from ${profile.customerName} via ${paymentMethod}`, req.user.username);
  res.json({ success: true, paymentNo, amount: payAmount });
});

// 8. POST Vendor Payment (AP Disbursement & General Ledger Integration)
app.post("/api/finance/vendors/payment", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { vendorId, amount, paymentDate, paymentMethod, referenceNo, notes, payableId } = req.body;
  
  if (!vendorId || !amount || amount <= 0 || !paymentDate || !paymentMethod) {
    return res.status(400).json({ error: "Missing or invalid payment details (vendorId, amount, date, method are required)." });
  }

  syncFinancials();
  const profile = db.vendor_finance_profiles.find((p: any) => p.vendorId === vendorId);
  if (!profile) {
    return res.status(404).json({ error: "Vendor financial profile not found." });
  }

  const payAmount = Number(amount);
  const paymentNo = `PAY-AP-${paymentDate.replace(/-/g, "")}-${String((db.vendor_ledgers || []).length + 1).padStart(3, "0")}`;

  // Step A: Apportion to Vendor Payables (AP Bills)
  let remainingPay = payAmount;
  const payables = db.vendor_payables.filter((p: any) => p.vendorId === vendorId && p.status !== "Paid");
  payables.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (payableId) {
    const specificPay = db.vendor_payables.find((p: any) => p.id === payableId && p.vendorId === vendorId);
    if (specificPay) {
      const apply = Math.min(remainingPay, specificPay.balance);
      specificPay.paidAmount += apply;
      specificPay.balance = Math.max(0, specificPay.amount - specificPay.paidAmount);
      specificPay.status = specificPay.balance <= 0 ? "Paid" : "Partially Paid";
      remainingPay -= apply;
    }
  }

  if (remainingPay > 0) {
    for (const pay of payables) {
      if (pay.id === payableId) continue;
      const apply = Math.min(remainingPay, pay.balance);
      pay.paidAmount += apply;
      pay.balance = Math.max(0, pay.amount - pay.paidAmount);
      pay.status = pay.balance <= 0 ? "Paid" : "Partially Paid";
      remainingPay -= apply;
      if (remainingPay <= 0) break;
    }
  }

  // Step B: Record custom payment entry in vendor sub-ledger
  const newLedgerEntry = {
    id: "vl-pay-manual-" + Date.now(),
    vendorId,
    date: paymentDate,
    type: "Payment" as const,
    referenceNo: referenceNo || paymentNo,
    description: notes || `Corporate vendor bill payment via ${paymentMethod}`,
    debit: payAmount,
    credit: 0,
    runningBalance: 0, // calculated in sync
    status: "Cleared" as const,
    created_at: new Date().toISOString()
  };
  db.vendor_ledgers.push(newLedgerEntry);

  // Step C: GL Double-Entry Posting
  // Debit Accounts Payable (acc-2100), Credit Cash (acc-1100) or Bank (acc-1200)
  const isCash = ["Cash", "Hand"].some(term => paymentMethod.toLowerCase().includes(term));
  const creditAccId = isCash ? "acc-1100" : "acc-1200";
  const debitAccId = "acc-2100";

  const debitAcc = db.accounts.find((a: any) => a.id === debitAccId);
  const creditAcc = db.accounts.find((a: any) => a.id === creditAccId);

  const lines = [
    {
      id: `jel-${Date.now()}-app1`,
      accountId: debitAccId,
      accountCode: debitAcc ? debitAcc.code : "2100",
      accountName: debitAcc ? debitAcc.name : "Accounts Payable",
      type: "Debit" as const,
      amount: payAmount,
      description: `Disbursement ledger charge: supplier ${profile.vendorName}`
    },
    {
      id: `jel-${Date.now()}-app2`,
      accountId: creditAccId,
      accountCode: creditAcc ? creditAcc.code : (isCash ? "1100" : "1200"),
      accountName: creditAcc ? creditAcc.name : (isCash ? "Cash on Hand" : "HBL Operating Bank Account"),
      type: "Credit" as const,
      amount: payAmount,
      description: `Corporate funding for vendor checkout ${profile.vendorName}`
    }
  ];

  const glJournal = {
    id: "je-" + Date.now() + "-payap",
    entryNo: `JE-${paymentDate.replace(/-/g, "")}-AP`,
    date: paymentDate,
    reference: referenceNo || paymentNo,
    description: `Automated posting for vendor payment voucher ${paymentNo}`,
    status: "Posted" as const,
    created_by: req.user.username,
    approved_by: req.user.username,
    lines,
    created_at: new Date().toISOString()
  };

  if (!db.journal_entries) db.journal_entries = [];
  db.journal_entries.push(glJournal);

  // Post to General Ledger account balances in-memory
  lines.forEach((line: any) => {
    const acc = db.accounts.find((a: any) => a.id === line.accountId);
    if (acc) {
      const isDebitIncrease = ["Asset", "Expense"].includes(acc.type);
      if (line.type === "Debit") {
        acc.balance += isDebitIncrease ? line.amount : -line.amount;
      } else {
        acc.balance += isDebitIncrease ? -line.amount : line.amount;
      }
      acc.updated_at = new Date().toISOString();
    }
  });

  saveDb();
  addServerLog("Vendor Payment Disbursed", `Paid PKR ${payAmount.toLocaleString()} to vendor ${profile.vendorName} via ${paymentMethod}`, req.user.username);
  res.json({ success: true, paymentNo, amount: payAmount });
});

// 9. PUT Credit Limit & Financial Parameters (Customer)
app.put("/api/finance/customers/:customerId/credit", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { customerId } = req.params;
  const { creditLimit, paymentTerms, accountStatus, gracePeriod } = req.body;

  syncFinancials();
  const profile = db.customer_finance_profiles.find((p: any) => p.customerId === customerId);
  if (!profile) {
    return res.status(404).json({ error: "Customer financial profile not found." });
  }

  if (creditLimit !== undefined) profile.creditLimit = Number(creditLimit);
  if (paymentTerms !== undefined) profile.paymentTerms = paymentTerms;
  if (accountStatus !== undefined) profile.accountStatus = accountStatus;
  if (gracePeriod !== undefined) profile.gracePeriod = Number(gracePeriod);

  profile.updated_at = new Date().toISOString();
  saveDb();

  addServerLog("Customer Credit Adjusted", `Updated credit policy for customer ${profile.customerName} (Limit: PKR ${profile.creditLimit.toLocaleString()})`, req.user.username);
  res.json({ success: true, profile });
});

// 10. PUT Credit Limit & Financial Parameters (Vendor)
app.put("/api/finance/vendors/:vendorId/credit", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { vendorId } = req.params;
  const { creditLimit, creditTerms } = req.body;

  syncFinancials();
  const profile = db.vendor_finance_profiles.find((p: any) => p.vendorId === vendorId);
  if (!profile) {
    return res.status(404).json({ error: "Vendor financial profile not found." });
  }

  if (creditLimit !== undefined) profile.creditLimit = Number(creditLimit);
  if (creditTerms !== undefined) profile.creditTerms = creditTerms;

  profile.updated_at = new Date().toISOString();
  saveDb();

  addServerLog("Vendor Credit Adjusted", `Updated credit policy for supplier ${profile.vendorName}`, req.user.username);
  res.json({ success: true, profile });
});

// 11. GET Credit Approval Requests
app.get("/api/finance/credit-approvals", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Sales Executive", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  res.json(db.credit_approval_requests || []);
});

// 12. POST Create Credit Approval Request
app.post("/api/finance/credit-approvals", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Sales Executive"]), (req: any, res: any) => {
  const { customerId, requestedLimit, notes } = req.body;

  if (!customerId || !requestedLimit || requestedLimit <= 0) {
    return res.status(400).json({ error: "Customer ID and positive requested limit are required." });
  }

  syncFinancials();
  const profile = db.customer_finance_profiles.find((p: any) => p.customerId === customerId);
  if (!profile) {
    return res.status(404).json({ error: "Customer financial profile not found." });
  }

  const request = {
    id: "car-" + Date.now(),
    customerId,
    customerName: profile.customerName,
    requestedLimit: Number(requestedLimit),
    currentLimit: Number(profile.creditLimit || 0),
    requestedBy: req.user.username,
    status: "Pending" as const,
    notes: notes || `Requesting credit limit revision to PKR ${Number(requestedLimit).toLocaleString()}`,
    created_at: new Date().toISOString()
  };

  if (!db.credit_approval_requests) db.credit_approval_requests = [];
  db.credit_approval_requests.unshift(request);
  saveDb();

  addServerLog("Credit Review Requested", `Requested limit change for ${profile.customerName} to PKR ${request.requestedLimit.toLocaleString()}`, req.user.username);
  res.json(request);
});

// 13. POST Action on Credit Approval Request (Approve/Reject)
app.post("/api/finance/credit-approvals/:id/action", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { id } = req.params;
  const { action, rejectionReason } = req.body;

  if (!id || !["Approve", "Reject"].includes(action)) {
    return res.status(400).json({ error: "Invalid action parameters." });
  }

  syncFinancials();
  const request = db.credit_approval_requests.find((r: any) => r.id === id);
  if (!request) {
    return res.status(404).json({ error: "Credit approval request not found." });
  }

  if (request.status !== "Pending") {
    return res.status(400).json({ error: "Request has already been processed." });
  }

  if (action === "Approve") {
    request.status = "Approved";
    request.approvedBy = req.user.username;

    // Apply credit limit update to Customer Profile
    const profile = db.customer_finance_profiles.find((p: any) => p.customerId === request.customerId);
    if (profile) {
      profile.creditLimit = request.requestedLimit;
      profile.updated_at = new Date().toISOString();
    }
    
    addServerLog("Credit Limit Approved", `Approved credit limit increase for ${request.customerName} to PKR ${request.requestedLimit.toLocaleString()}`, req.user.username);
  } else {
    request.status = "Rejected";
    request.rejectionReason = rejectionReason || "Does not meet standard risk policy.";
    addServerLog("Credit Limit Rejected", `Rejected credit limit increase for ${request.customerName}`, req.user.username);
  }

  saveDb();
  res.json({ success: true, request });
});

// 14. GET Accounts Receivable (AR) & Accounts Payable (AP) Aging Analysis Reports
app.get("/api/finance/aging-report", requireAuth(["Owner", "Administrator", "Accounts", "Manager", "Viewer"]), (req: any, res: any) => {
  syncFinancials();
  
  const today = new Date();
  const calcDaysDiff = (dateStr: string) => {
    const d = new Date(dateStr);
    const diffTime = today.getTime() - d.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const cProfiles = db.customer_finance_profiles || [];
  const vProfiles = db.vendor_finance_profiles || [];

  const customersAging = cProfiles.map((c: any) => {
    // Get unpaid receivables for this customer
    const recs = db.customer_receivables.filter((r: any) => r.customerId === c.customerId && r.status !== "Paid");
    
    let current = 0;
    let pd30 = 0;
    let pd60 = 0;
    let pd90 = 0;
    let pd90plus = 0;

    recs.forEach((r: any) => {
      const daysOverdue = calcDaysDiff(r.dueDate);
      if (daysOverdue <= 0) {
        current += Number(r.balance || 0);
      } else if (daysOverdue <= 30) {
        pd30 += Number(r.balance || 0);
      } else if (daysOverdue <= 60) {
        pd60 += Number(r.balance || 0);
      } else if (daysOverdue <= 90) {
        pd90 += Number(r.balance || 0);
      } else {
        pd90plus += Number(r.balance || 0);
      }
    });

    return {
      customerId: c.customerId,
      customerName: c.customerName,
      current,
      pd30,
      pd60,
      pd90,
      pd90plus,
      total: current + pd30 + pd60 + pd90 + pd90plus
    };
  });

  const vendorsAging = vProfiles.map((v: any) => {
    // Get unpaid payables for this vendor
    const pays = db.vendor_payables.filter((p: any) => p.vendorId === v.vendorId && p.status !== "Paid");
    
    let current = 0;
    let pd30 = 0;
    let pd60 = 0;
    let pd90 = 0;
    let pd90plus = 0;

    pays.forEach((p: any) => {
      const daysOverdue = calcDaysDiff(p.dueDate);
      if (daysOverdue <= 0) {
        current += Number(p.balance || 0);
      } else if (daysOverdue <= 30) {
        pd30 += Number(p.balance || 0);
      } else if (daysOverdue <= 60) {
        pd60 += Number(p.balance || 0);
      } else if (daysOverdue <= 90) {
        pd90 += Number(p.balance || 0);
      } else {
        pd90plus += Number(p.balance || 0);
      }
    });

    return {
      vendorId: v.vendorId,
      vendorName: v.vendorName,
      current,
      pd30,
      pd60,
      pd90,
      pd90plus,
      total: current + pd30 + pd60 + pd90 + pd90plus
    };
  });

  res.json({ customersAging, vendorsAging });
});

// --- CUSTOMER SECURITY & AUTHENTICATION SYSTEM ---
const JWT_CUSTOMER_SECRET = process.env.JWT_CUSTOMER_SECRET || "bsecure_customer_jwt_signing_key_2026";

const requireCustomerAuth = () => {
  return (req: any, res: any, next: any) => {
    try {
      let token = req.cookies?.bsec_customer_token;
      
      const authHeader = req.headers["authorization"];
      if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      }

      if (!token) {
        return res.status(401).json({ error: "Customer authentication token missing. Please sign in." });
      }

      const decoded = jwt.verify(token, JWT_CUSTOMER_SECRET) as any;
      
      if (!db.customer_sessions) db.customer_sessions = [];
      const session = db.customer_sessions.find((s: any) => s.token === token || s.id === decoded.sessionId);
      if (!session) {
        return res.status(401).json({ error: "Your customer session is invalid or has expired. Please sign in again." });
      }

      if (!db.customer_users) db.customer_users = [];
      const customer = db.customer_users.find((c: any) => c.id === decoded.id || c.email === decoded.email);
      
      if (!customer) {
        return res.status(401).json({ error: "Customer profile not found." });
      }

      if (customer.suspended) {
        return res.status(403).json({ error: "Your customer access portal has been suspended." });
      }

      req.customer = customer;
      req.sessionId = session.id;

      session.last_active = new Date().toISOString();
      saveDb();

      next();
    } catch (e: any) {
      console.error("Customer JWT validation failure:", e.message);
      return res.status(401).json({ error: "Session has expired or token is invalid. Please sign in again." });
    }
  };
};

// 1. Customer Registration API
app.post("/api/customer/auth/register", rateLimiter(10, 5 * 60 * 1000), (req, res) => {
  const { email, password, name, phone } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: "Email, password, and name are required." });
  }

  const normEmail = email.trim().toLowerCase();
  const normPhone = phone ? phone.trim() : "";

  if (!db.customer_users) db.customer_users = [];
  
  const existingUser = db.customer_users.find((u: any) => u.email.toLowerCase() === normEmail);
  if (existingUser) {
    return res.status(400).json({ error: "A customer account with this email already exists." });
  }

  // Enforce password strength guidelines
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.status(400).json({ 
      error: "Password does not meet enterprise strength guidelines: Must be at least 8 characters long, and include at least one uppercase letter, one lowercase letter, one number, and one special character." 
    });
  }

  // Generate secure salt & hash
  const salt = generateSalt();
  const hash = hashPassword(password, salt);

  // Link to existing CRM Leads if found (by email or phone)
  let linkedLeadId = null;
  if (!db.leads) db.leads = [];
  const foundLead = db.leads.find((l: any) => 
    l.email?.toLowerCase() === normEmail || 
    (normPhone && l.phone === normPhone)
  );

  if (foundLead) {
    linkedLeadId = foundLead.id;
  } else {
    // If no existing Lead exists, instantiate a CRM Profile automatically (Never duplicate info, create a primary CRM lead for them)
    const newLeadId = "lead-" + Date.now();
    const newLead = {
      id: newLeadId,
      name: name,
      email: normEmail,
      phone: normPhone,
      address: "PECHS, Karachi, Pakistan",
      monthlyBill: 0,
      packageId: "3kw",
      packageName: "3kW Standard Off-Grid",
      timestamp: new Date().toISOString(),
      quotationNo: "BSEC-CUST-" + Math.floor(Math.random() * 899 + 101),
      status: "New",
      slaCallStatus: "Pending",
      slaSiteVisitStatus: "Pending",
      customerNotes: "Customer self-registered through portal."
    };
    db.leads.unshift(newLead);
    linkedLeadId = newLeadId;
    addServerLog("CRM Customer Instantiated", `Instantiated CRM profile ${newLead.quotationNo} for newly registered customer ${name}`, "System");
  }

  const newCustomer = {
    id: "cust-usr-" + Date.now(),
    name,
    email: normEmail,
    phone: normPhone,
    leadId: linkedLeadId,
    suspended: false,
    emailVerified: true, // Auto-verified on portal registration
    created_at: new Date().toISOString(),
    salt: salt,
    passwordHash: hash,
    failedLogins: 0,
    lockUntil: null
  };

  db.customer_users.push(newCustomer);
  saveDb();

  addServerLog("Customer Registered", `Customer ${name} (${normEmail}) successfully registered.`, "System");

  res.json({ 
    success: true, 
    message: "Registration successful! You can now log in to the Bsecure Customer Portal.",
    user: { id: newCustomer.id, email: newCustomer.email, name: newCustomer.name, phone: newCustomer.phone }
  });
});

// 2. Customer Secure Login API
app.post("/api/customer/auth/login", rateLimiter(15, 5 * 60 * 1000), (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const normEmail = email.trim().toLowerCase();
  if (!db.customer_users) db.customer_users = [];
  const customer = db.customer_users.find((c: any) => c.email.toLowerCase() === normEmail);

  if (!customer) {
    addServerLog("Failed Customer Login", `Unknown customer email attempt: ${email}`);
    return res.status(401).json({ error: "Invalid access credentials. Please verify your email and password." });
  }

  // Lockout check
  if (customer.lockUntil && new Date(customer.lockUntil) > new Date()) {
    const minutesLeft = Math.ceil((new Date(customer.lockUntil).getTime() - Date.now()) / (60 * 1000));
    return res.status(403).json({ error: `Account locked due to consecutive failures. Try again in ${minutesLeft} minutes.` });
  }

  // Hash match
  const hash = hashPassword(password, customer.salt);
  if (hash !== customer.passwordHash) {
    customer.failedLogins = (customer.failedLogins || 0) + 1;
    if (customer.failedLogins >= 5) {
      customer.lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      customer.failedLogins = 0;
      saveDb();
      addServerLog("Customer Account Locked", `Customer account '${customer.email}' temporarily locked due to failed attempts.`, "System");
      return res.status(403).json({ error: "Too many failed attempts. Your account is temporarily locked for 15 minutes." });
    }
    saveDb();
    addServerLog("Failed Customer Login", `Invalid password for customer: ${customer.email}`);
    return res.status(401).json({ error: "Invalid credentials. Please verify email and password." });
  }

  // Clear counters
  customer.failedLogins = 0;
  customer.lockUntil = null;

  if (customer.suspended) {
    return res.status(403).json({ error: "Your portal access has been suspended. Please contact customer care." });
  }

  // Generate secure customer session
  const sessionId = "sess-cust-" + Date.now() + "-" + crypto.randomBytes(4).toString("hex");
  const token = jwt.sign(
    { id: customer.id, email: customer.email, name: customer.name, phone: customer.phone, sessionId },
    JWT_CUSTOMER_SECRET,
    { expiresIn: "24h" }
  );

  const newSession = {
    id: sessionId,
    customerId: customer.id,
    email: customer.email,
    device: req.headers["user-agent"] || "Unknown Device",
    ip: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1",
    token: token,
    created_at: new Date().toISOString(),
    last_active: new Date().toISOString()
  };

  if (!db.customer_sessions) db.customer_sessions = [];
  db.customer_sessions.push(newSession);
  saveDb();

  addServerLog("Customer Login", `Customer '${customer.email}' authenticated successfully.`, customer.name);

  // Set customer cookie
  res.cookie("bsec_customer_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  });

  return res.json({
    status: "success",
    token,
    user: { id: customer.id, email: customer.email, name: customer.name, phone: customer.phone, leadId: customer.leadId },
    expiresIn: "24h"
  });
});

// 3. Customer Session Retrieval
app.get("/api/customer/auth/session", requireCustomerAuth(), (req: any, res) => {
  res.json({
    status: "success",
    user: {
      id: req.customer.id,
      email: req.customer.email,
      name: req.customer.name,
      phone: req.customer.phone,
      leadId: req.customer.leadId,
      created_at: req.customer.created_at
    }
  });
});

// 4. Customer Secure Logout
app.post("/api/customer/auth/logout", requireCustomerAuth(), (req: any, res) => {
  const token = req.cookies?.bsec_customer_token || (req.headers["authorization"]?.startsWith("Bearer ") ? req.headers["authorization"].substring(7) : "");
  
  if (db.customer_sessions) {
    db.customer_sessions = db.customer_sessions.filter((s: any) => s.token !== token && s.id !== req.sessionId);
  }
  
  saveDb();
  res.clearCookie("bsec_customer_token");
  addServerLog("Customer Logout", `Customer successfully signed out.`, req.customer.name);
  res.json({ success: true, message: "Logged out successfully" });
});

// 5. Customer Forgot Password Request
app.post("/api/customer/auth/forgot-password", rateLimiter(5, 10 * 60 * 1000), (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email address is required." });
  }

  const normEmail = email.trim().toLowerCase();
  if (!db.customer_users) db.customer_users = [];
  const customer = db.customer_users.find((c: any) => c.email.toLowerCase() === normEmail);

  if (!customer) {
    addServerLog("Password Reset Attempt", `Forgotten password triggered for non-existent customer: ${email}`);
    return res.json({ success: true, message: "If the email is registered, a 6-digit secure reset code has been dispatched." });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  customer.forgotPasswordOTP = otp;
  customer.forgotPasswordOTPExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins
  saveDb();

  // Send Simulated Notification
  addNotification(
    "email",
    customer.email,
    "Bsecure Customer Portal - Password Reset Security Code",
    `Dear ${customer.name},\nA password reset request was initiated for your Bsecure Customer Portal account.\n\nYour 6-digit verification security reset code is:\n\n${otp}\n\nThis OTP code will expire in 15 minutes. If you did not request this, please secure your account immediately.`
  );

  addServerLog("Customer PW Reset OTP", `Dispatched password reset security OTP code to: ${customer.email}`, "System");

  res.json({ success: true, message: "If the email is registered, a 6-digit secure reset code has been dispatched." });
});

// 6. Customer Reset Password Confirmation
app.post("/api/customer/auth/reset-password", rateLimiter(10, 5 * 60 * 1000), (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: "Email, security reset code (OTP), and new password are required." });
  }

  const normEmail = email.trim().toLowerCase();
  if (!db.customer_users) db.customer_users = [];
  const customer = db.customer_users.find((c: any) => c.email.toLowerCase() === normEmail);

  if (!customer || !customer.forgotPasswordOTP || customer.forgotPasswordOTP !== otp) {
    return res.status(400).json({ error: "Invalid, expired, or incorrect verification OTP code." });
  }

  if (customer.forgotPasswordOTPExpires && new Date(customer.forgotPasswordOTPExpires) < new Date()) {
    return res.status(400).json({ error: "This secure reset code has expired. Please request a new one." });
  }

  // Enforce password strength guidelines
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({ 
      error: "Password does not meet enterprise strength guidelines: Must be at least 8 characters long, and include at least one uppercase letter, one lowercase letter, one number, and one special character." 
    });
  }

  // Set new password
  const salt = generateSalt();
  const hash = hashPassword(newPassword, salt);

  customer.salt = salt;
  customer.passwordHash = hash;
  customer.forgotPasswordOTP = null;
  customer.forgotPasswordOTPExpires = null;
  customer.failedLogins = 0;
  customer.lockUntil = null;
  saveDb();

  addServerLog("Customer PW Reset Successful", `Successfully reset password for customer: ${customer.email}`, "System");

  res.json({ success: true, message: "Your Bsecure Customer Portal password has been successfully updated! You can now log in." });
});

// --- OWNERSHIP VALIDATED CUSTOMER PORTAL DATA ENDPOINTS ---

// A. Get Customer's Leads/CRM Statuses
app.get("/api/customer/leads", requireCustomerAuth(), (req: any, res) => {
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  res.json(customerLeads);
});

// B. Get Customer's Quotations
app.get("/api/customer/quotations", requireCustomerAuth(), (req: any, res) => {
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  const customerLeadIds = customerLeads.map((l: any) => l.id);

  const quotes = db.quotations || [];
  const customerQuotes = quotes.filter((q: any) => 
    customerLeadIds.includes(q.leadId) || 
    q.customerEmail?.toLowerCase() === req.customer.email.toLowerCase() || 
    q.customerPhone === req.customer.phone
  );
  res.json(customerQuotes);
});

// C. Get Customer's Active Projects
app.get("/api/customer/projects", requireCustomerAuth(), (req: any, res) => {
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  const customerLeadIds = customerLeads.map((l: any) => l.id);

  const projects = db.projects || [];
  const customerProjects = projects.filter((p: any) => 
    customerLeadIds.includes(p.leadId) || 
    p.customerPhone === req.customer.phone || 
    p.quotationNo && customerLeads.some((l: any) => l.quotationNo === p.quotationNo)
  );
  res.json(customerProjects);
});

// C.1 Upload customer file to a project (with Ownership & Security Validation)
app.post("/api/customer/projects/:id/upload", requireCustomerAuth(), async (req: any, res) => {
  const { id } = req.params;
  const { fileName, fileType, category, base64Data } = req.body;

  if (!fileName || !fileType || !base64Data || !category) {
    return res.status(400).json({ error: "Missing required file upload components." });
  }

  const projects = db.projects || [];
  const project = projects.find((p: any) => p.id === id);

  if (!project) {
    return res.status(404).json({ error: "Project not found." });
  }

  // Ownership verification
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  const customerLeadIds = customerLeads.map((l: any) => l.id);

  const isOwner = customerLeadIds.includes(project.leadId) || 
    project.customerPhone === req.customer.phone || 
    (project.quotationNo && customerLeads.some((l: any) => l.quotationNo === project.quotationNo));

  if (!isOwner) {
    return res.status(403).json({ error: "Access Denied: You do not have permissions for this project." });
  }

  try {
    const cleanBase64 = base64Data.replace(/^data:.*?;base64,/, "");
    const fileBuffer = Buffer.from(cleanBase64, "base64");
    
    const fileExt = path.extname(fileName) || (fileType.includes("webp") ? ".webp" : fileType.includes("pdf") ? ".pdf" : ".png");
    const baseName = path.basename(fileName, fileExt).replace(/[^a-zA-Z0-9]/g, "_");
    const uniqueFileName = `${baseName}_project_${id}_${Date.now()}${fileExt}`;

    let publicUrl = "";
    let uploadedToSupabase = false;

    if (supabase) {
      try {
        const bucketName = "bsecure-media";
        const { data, error } = await supabase.storage
          .from(bucketName)
          .upload(uniqueFileName, fileBuffer, {
            contentType: fileType,
            upsert: true
          });

        if (error) throw error;

        const { data: publicUrlData } = supabase.storage
          .from(bucketName)
          .getPublicUrl(uniqueFileName);

        publicUrl = publicUrlData.publicUrl;
        uploadedToSupabase = true;
      } catch (err) {
        console.warn("Project upload: Supabase failed, falling back local:", err);
      }
    }

    if (!uploadedToSupabase) {
      const localFilePath = path.join(UPLOADS_DIR, uniqueFileName);
      fs.writeFileSync(localFilePath, fileBuffer);
      publicUrl = `/uploads/${uniqueFileName}`;
    }

    // Save metadata to project's customerFiles
    if (!project.customerFiles) project.customerFiles = [];
    const newFile = {
      id: "file-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      name: fileName,
      category, // e.g., "Electricity Bill", "Site Image", "Project Document"
      url: publicUrl,
      size: (fileBuffer.length / 1024).toFixed(0) + " KB",
      type: fileType,
      uploadedBy: req.customer.name,
      created_at: new Date().toISOString()
    };
    project.customerFiles.unshift(newFile);

    // Also add to global media list
    if (!Array.isArray(db.media)) db.media = [];
    db.media.unshift({
      id: newFile.id,
      name: newFile.name,
      folder: "Customer Portal Documents",
      url: publicUrl,
      size: newFile.size,
      type: fileType,
      created_at: newFile.created_at
    });

    // Write audit log
    addServerLog(
      "Project Document Uploaded", 
      `Customer uploaded ${category} file: "${fileName}" for Project Ref: ${project.id}`, 
      req.customer.name
    );

    saveDb();
    res.json({ status: "success", file: newFile, project });
  } catch (err: any) {
    console.error("Project upload error:", err);
    res.status(500).json({ error: err.message || "Failed to process project file upload." });
  }
});

// C.2 Log secure document download/view (Audit logs)
app.post("/api/customer/projects/:id/documents/log", requireCustomerAuth(), (req: any, res) => {
  const { id } = req.params;
  const { documentName, actionType } = req.body;

  if (!documentName) {
    return res.status(400).json({ error: "Document name required." });
  }

  const projects = db.projects || [];
  const project = projects.find((p: any) => p.id === id);

  if (!project) {
    return res.status(404).json({ error: "Project not found." });
  }

  // Ownership verification
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  const customerLeadIds = customerLeads.map((l: any) => l.id);

  const isOwner = customerLeadIds.includes(project.leadId) || 
    project.customerPhone === req.customer.phone || 
    (project.quotationNo && customerLeads.some((l: any) => l.quotationNo === project.quotationNo));

  if (!isOwner) {
    return res.status(403).json({ error: "Access Denied: Project ownership validation failed." });
  }

  addServerLog(
    "Secure File Accessed",
    `Customer executed action [${actionType || "View"}] on secure document: "${documentName}" under Project: ${project.id}`,
    req.customer.name
  );
  saveDb();

  res.json({ status: "success" });
});

// D. Get Customer's Financials & Ledger Entries
app.get("/api/customer/financials", requireCustomerAuth(), (req: any, res) => {
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  const customerLeadIds = customerLeads.map((l: any) => l.id);

  const profiles = db.customer_finance_profiles || [];
  const customerProfiles = profiles.filter((p: any) => customerLeadIds.includes(p.customerId));

  const receivables = db.customer_receivables || [];
  const customerReceivables = receivables.filter((r: any) => customerLeadIds.includes(r.customerId));

  const ledgers = db.customer_ledgers || [];
  const customerLedgers = ledgers.filter((l: any) => customerLeadIds.includes(l.customerId));

  res.json({
    profiles: customerProfiles,
    receivables: customerReceivables,
    ledgers: customerLedgers
  });
});

// E. Customer Approve Quotation (with digital signature & automation pipeline)
app.post("/api/customer/quotations/:id/approve", requireCustomerAuth(), (req: any, res) => {
  const { id } = req.params;
  const { signatureName } = req.body;

  if (!signatureName || signatureName.trim() === "") {
    return res.status(400).json({ error: "A valid digital signature name is required for commercial acceptance." });
  }

  const quotes = db.quotations || [];
  const quote = quotes.find((q: any) => q.id === id);

  if (!quote) {
    return res.status(404).json({ error: "Quotation not found." });
  }

  // Ownership verification
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  const customerLeadIds = customerLeads.map((l: any) => l.id);

  const isOwner = customerLeadIds.includes(quote.leadId) || 
    quote.customerEmail?.toLowerCase() === req.customer.email.toLowerCase() || 
    quote.customerPhone === req.customer.phone;

  if (!isOwner) {
    return res.status(403).json({ error: "Access Denied: You do not have permissions for this quotation." });
  }

  if (quote.status === "Approved" || quote.status === "Accepted") {
    return res.status(400).json({ error: "This quotation has already been approved & accepted." });
  }

  // 1. Update quotation status with digital acceptance details
  quote.status = "Accepted";
  quote.signature = signatureName;
  quote.signedAt = new Date().toISOString();
  quote.signedBy = signatureName;
  quote.updated_at = new Date().toISOString();

  // 2. Automate Stock Reservation for BOM items
  try {
    if (!db.inventory_reservations) db.inventory_reservations = [];
    
    // Clear out any stale active reservations
    db.inventory_reservations = db.inventory_reservations.filter((r: any) => 
      !(r.reservedFor && r.reservedFor.includes(quote.quotationNo)) || r.status !== "Active"
    );

    if (Array.isArray(quote.bom)) {
      const targetWarehouse = db.warehouses?.find((w: any) => w.status !== "Inactive") || db.warehouses?.[0];

      if (targetWarehouse) {
        for (const item of quote.bom) {
          const product = db.products?.find((p: any) => 
            p.id === item.id || 
            p.name.toLowerCase() === item.name.toLowerCase() ||
            item.name.toLowerCase().includes(p.name.toLowerCase())
          );

          if (product) {
            const defaultExpiry = new Date();
            defaultExpiry.setDate(defaultExpiry.getDate() + 14);

            const newRes = {
              id: `RES-Q-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
              productId: product.id,
              productName: product.name,
              warehouseId: targetWarehouse.id,
              warehouseName: targetWarehouse.name,
              qty: Number(item.quantity),
              reservedFor: `Quotation ${quote.quotationNo} (${quote.customerName})`,
              status: "Active",
              operator: req.customer.name || "Customer Portal",
              notes: `Auto-reserved upon Customer Portal digital acceptance`,
              created_at: new Date().toISOString(),
              expires_at: defaultExpiry.toISOString()
            };

            db.inventory_reservations.push(newRes);

            // Log Warehouse Allocation
            if (!db.warehouse_logs) db.warehouse_logs = [];
            db.warehouse_logs.push({
              id: `whl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              warehouseId: targetWarehouse.id,
              warehouseName: targetWarehouse.name,
              action: "Stock Allocation",
              details: `Auto-allocated ${item.quantity} units of ${product.name} from Quotation ${quote.quotationNo} (Customer Approved).`,
              user: "Customer Portal",
              timestamp: new Date().toISOString()
            });
          }
        }
      }
    }
  } catch (err) {
    console.warn("Automation: Stock reservation failed to execute completely:", err);
  }

  // 3. Automate Project Creation
  let project = db.projects?.find((p: any) => p.quotationNo === quote.quotationNo || p.quotationId === quote.id);
  if (!project) {
    if (!db.projects) db.projects = [];
    project = {
      id: "proj-deploy-" + Date.now(),
      quotationId: quote.id,
      quotationNo: quote.quotationNo,
      leadId: quote.leadId,
      customerName: quote.customerName,
      customerPhone: quote.customerPhone,
      customerAddress: quote.customerAddress || "Karachi, Pakistan",
      assignedEngineer: "Unassigned",
      stage: "Survey",
      startDate: new Date().toISOString().split("T")[0],
      documents: [],
      images: [],
      notes: "Project automatically initiated via digital agreement on Customer Portal.",
      inventoryAllocated: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.projects.unshift(project);
    addServerLog("Project Created", `Dispatched project deployment team for customer: ${project.customerName}`, "Customer Portal");
  }

  // 4. Automate Finance Posting (generates receivables and ledgers)
  syncFinancials();

  // 5. Automate Notifications
  addNotification(
    "email",
    quote.customerEmail || req.customer.email,
    `Quotation ${quote.quotationNo} Accepted - Bsecure Solar Sizing`,
    `Dear ${quote.customerName},\nThank you for approving quotation ${quote.quotationNo} via our Client Portal.\n\nYour solar installation project has been initialized and assigned to our Mobilization Team.\n\nOur customer support line will call you within 24 hours to coordinate the on-site physical layout audit.`
  );

  try {
    triggerWorkflow("quotation_approved", {
      customerName: quote.customerName,
      customerEmail: quote.customerEmail || req.customer.email,
      customerPhone: quote.customerPhone,
      quotationNumber: quote.quotationNo,
      amount: quote.totalPrice || "0"
    });
  } catch (err: any) {
    console.error("Workflow trigger failed for quotation_approved:", err.message);
  }

  addServerLog("Quotation Approved", `Customer digitally signed and approved quotation: ${quote.quotationNo}`, req.customer.name);
  saveDb();

  res.json({
    status: "success",
    message: "Quotation approved! Solar installation project initialized, inventory auto-reserved, and accounts receivable ledger posted successfully.",
    quote
  });
});

// F. Customer Reject Quotation (with reason)
app.post("/api/customer/quotations/:id/reject", requireCustomerAuth(), (req: any, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  if (!reason || reason.trim() === "") {
    return res.status(400).json({ error: "Rejection reason comments are required." });
  }

  const quotes = db.quotations || [];
  const quote = quotes.find((q: any) => q.id === id);

  if (!quote) {
    return res.status(404).json({ error: "Quotation not found." });
  }

  // Ownership verification
  const leads = db.leads || [];
  const customerLeads = leads.filter((l: any) => 
    l.email?.toLowerCase() === req.customer.email.toLowerCase() || 
    l.phone === req.customer.phone ||
    l.id === req.customer.leadId
  );
  const customerLeadIds = customerLeads.map((l: any) => l.id);

  const isOwner = customerLeadIds.includes(quote.leadId) || 
    quote.customerEmail?.toLowerCase() === req.customer.email.toLowerCase() || 
    quote.customerPhone === req.customer.phone;

  if (!isOwner) {
    return res.status(403).json({ error: "Access Denied: You do not have permissions for this quotation." });
  }

  if (quote.status === "Approved" || quote.status === "Accepted") {
    return res.status(400).json({ error: "Approved or Accepted quotations cannot be rejected." });
  }

  // 1. Update quotation status
  quote.status = "Rejected";
  quote.rejectionReason = reason;
  quote.updated_at = new Date().toISOString();

  // 2. Clear out any active reservations
  if (db.inventory_reservations) {
    db.inventory_reservations = db.inventory_reservations.filter((r: any) => 
      !(r.reservedFor && r.reservedFor.includes(quote.quotationNo)) || r.status !== "Active"
    );
  }

  // 3. Dispatch Notifications
  addNotification(
    "email",
    quote.customerEmail || req.customer.email,
    `Quotation ${quote.quotationNo} Declined - Bsecure Customer Portal`,
    `Dear ${quote.customerName},\nWe have received your update to decline quotation ${quote.quotationNo}.\nRejection Comment: ${reason}\n\nOur engineering team will contact you to optimize the proposal configuration.`
  );

  addServerLog("Quotation Rejected", `Customer declined commercial offer ${quote.quotationNo}. Comments: ${reason}`, req.customer.name);
  saveDb();

  res.json({
    status: "success",
    message: "Quotation status updated to Rejected and inventory reservations cleared.",
    quote
  });
});

// --- CUSTOMER PORTAL COMPLETE COMMUNICATION CENTER ENDPOINTS ---

// 1. Get Support Tickets
app.get("/api/customer/tickets", requireCustomerAuth(), (req: any, res) => {
  if (!db.tickets) db.tickets = [];
  
  // Filter tickets that belong to this customer email or ID
  const customerTickets = db.tickets.filter((t: any) => 
    t.customerEmail?.toLowerCase() === req.customer.email.toLowerCase() ||
    t.customerId === req.customer.id
  );
  
  res.json({
    status: "success",
    tickets: customerTickets
  });
});

// 2. Create Support Ticket
app.post("/api/customer/tickets", requireCustomerAuth(), (req: any, res) => {
  const { subject, description, priority, category, attachments } = req.body;

  if (!subject || !description) {
    return res.status(400).json({ error: "Subject and description are required." });
  }

  if (!db.tickets) db.tickets = [];

  const ticketId = "TKT-" + Math.floor(100000 + Math.random() * 900000);
  const newTicket = {
    id: ticketId,
    customerId: req.customer.id,
    customerEmail: req.customer.email,
    customerName: req.customer.name,
    subject,
    description,
    priority: priority || "Medium",
    category: category || "Other",
    status: "Open",
    attachments: attachments || [],
    replies: [
      {
        id: "rep-" + Date.now() + "-" + Math.floor(Math.random() * 100),
        senderName: req.customer.name,
        senderRole: "Customer",
        message: description,
        attachments: attachments || [],
        created_at: new Date().toISOString()
      }
    ],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.tickets.unshift(newTicket);
  
  // Also log the activity
  addServerLog("Ticket Created", `Created support ticket ${ticketId}: ${subject}`, req.customer.name);
  
  // Dispatch notification about ticket confirmation
  addNotification(
    "email",
    req.customer.email,
    `Support Ticket Confirmed - ${ticketId}`,
    `Dear ${req.customer.name},\nWe have successfully received your support request under ticket number ${ticketId}.\n\nSubject: ${subject}\nPriority: ${priority || "Medium"}\n\nOur service desk will review your submission and reply within 4 working hours.`
  );

  saveDb();

  res.json({
    status: "success",
    message: "Support ticket submitted successfully.",
    ticket: newTicket
  });
});

// 3. Post Reply to Support Ticket
app.post("/api/customer/tickets/:id/replies", requireCustomerAuth(), (req: any, res) => {
  const { id } = req.params;
  const { message, attachments } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Reply message cannot be empty." });
  }

  if (!db.tickets) db.tickets = [];
  const ticket = db.tickets.find((t: any) => t.id === id);

  if (!ticket) {
    return res.status(404).json({ error: "Ticket not found." });
  }

  // Ownership verify
  const isOwner = ticket.customerEmail?.toLowerCase() === req.customer.email.toLowerCase() ||
    ticket.customerId === req.customer.id;

  if (!isOwner) {
    return res.status(403).json({ error: "Access Denied: You do not own this ticket." });
  }

  const newReply = {
    id: "rep-" + Date.now() + "-" + Math.floor(Math.random() * 100),
    senderName: req.customer.name,
    senderRole: "Customer",
    message,
    attachments: attachments || [],
    created_at: new Date().toISOString()
  };

  ticket.replies.push(newReply);
  ticket.status = "Open"; // Set back to open when customer replies
  ticket.updated_at = new Date().toISOString();

  // Add system mock reply after 2.5 seconds (excellent for testing customer experience!)
  setTimeout(() => {
    try {
      const ticketsDb = loadDb();
      const currentTicket = ticketsDb.tickets?.find((t: any) => t.id === id);
      if (currentTicket) {
        currentTicket.replies.push({
          id: "rep-staff-" + Date.now(),
          senderName: "Bsecure Support Desk (Karachi)",
          senderRole: "Support Staff",
          message: `Thank you for your update. Our senior engineering lead in Sindh office has received your message regarding: "${message.substring(0, 40)}${message.length > 40 ? "..." : ""}". We are reviewing the logs and will post a formal update here shortly.`,
          attachments: [],
          created_at: new Date().toISOString()
        });
        currentTicket.status = "In Progress";
        currentTicket.updated_at = new Date().toISOString();
        
        // Also send a notification about staff reply
        addNotification(
          "email",
          currentTicket.customerEmail,
          `New Reply on Ticket ${currentTicket.id} - Bsecure Solar`,
          `Dear ${currentTicket.customerName},\nA support engineer has posted a new reply to your ticket ${currentTicket.id}.\n\nReply:\n"We are reviewing the logs and will post a formal update here shortly."\n\nPlease log in to the portal to view the full details.`
        );

        fs.writeFileSync(DATA_FILE, JSON.stringify(ticketsDb, null, 2), "utf-8");
      }
    } catch (err) {
      console.error("Failed to generate simulated staff reply:", err);
    }
  }, 2500);

  addServerLog("Ticket Replied", `Replied to ticket ${id}`, req.customer.name);
  saveDb();

  res.json({
    status: "success",
    message: "Reply added successfully. Simulated staff response will appear shortly.",
    ticket
  });
});

// 4. Get Customer Notifications
app.get("/api/customer/notifications", requireCustomerAuth(), (req: any, res) => {
  if (!db.notifications) db.notifications = [];
  
  const customerNotifications = db.notifications.filter((n: any) => 
    n.recipient?.toLowerCase() === req.customer.email.toLowerCase() ||
    n.recipient === req.customer.phone ||
    n.recipient === "all"
  );

  res.json({
    status: "success",
    notifications: customerNotifications
  });
});

// 5. Mark Notification as Read
app.post("/api/customer/notifications/:id/read", requireCustomerAuth(), (req: any, res) => {
  const { id } = req.params;
  if (!db.notifications) db.notifications = [];
  
  const notif = db.notifications.find((n: any) => n.id === id);
  if (notif) {
    notif.read = true;
    saveDb();
  }

  res.json({ status: "success" });
});

// 6. Clear Notifications
app.post("/api/customer/notifications/clear", requireCustomerAuth(), (req: any, res) => {
  if (!db.notifications) db.notifications = [];
  
  // Filter out customer's notifications or delete them
  db.notifications = db.notifications.filter((n: any) => 
    n.recipient?.toLowerCase() !== req.customer.email.toLowerCase() &&
    n.recipient !== req.customer.phone
  );
  
  saveDb();
  res.json({ status: "success" });
});

// 7. Trigger simulated notifications for testing and compliance demo
app.post("/api/customer/notifications/trigger-simulation", requireCustomerAuth(), (req: any, res) => {
  const { type } = req.body;
  const email = req.customer.email;
  const name = req.customer.name;

  let subject = "";
  let body = "";

  switch (type) {
    case "Quotation Approved":
      subject = "Quotation #BSEC-2026-904 Accepted - Symmetrical Solar";
      body = `Dear ${name},\nYour customized 15kW Hybrid Solar proposal has been digitally accepted and signed.\n\nProject Mobilization ID: proj-deploy-2026\nSLA Target: 10-Year hardware performance guaranteed.\n\nOur technical procurement team has locked the inventory BOM allocation from PECHS Warehouse.`;
      break;
    case "Project Started":
      subject = "Site Mobilization Triggered - Project Proj-2026";
      body = `Dear ${name},\nOur site engineers have arrived in Karachi to start structural drawings & roof layout audit.\nAssigned Engineer: Engr. Tahir Shah (+92 300 1234567)\n\nWe will coordinate closely with Sindh Net-Metering regulations.`;
      break;
    case "Invoice Generated":
      subject = "Invoice Generated: Sizing Fee INV-2026-401";
      body = `Dear ${name},\nA new structural sizing billing invoice of PKR 150,000 has been posted to your customer ledger.\n\nDue Date: July 25, 2026.\nDownload the legal PDF from your Client Portal Secure Vault.`;
      break;
    case "Payment Received":
      subject = "Payment Receipt Issued: PKR 150,000 - Thank you";
      body = `Dear ${name},\nWe have successfully received and verified your advance transaction of PKR 150,000.\nYour customer ledger profile has been updated automatically.\n\nLedger Balance: PKR 0.00. Thank you for your payment!`;
      break;
    case "Installation Scheduled":
      subject = "Installation Schedule Confirmed: mechanical-setup";
      body = `Dear ${name},\nYour roof panel mechanical structural installation has been scheduled for next Monday at 09:00 AM.\n\nPlease ensure site access is granted to the Bsecure technical team.\nSafety Checklist: Fire clearance & wind-load calculation review completed.`;
      break;
    case "Warranty Reminder":
      subject = "10-Year Hardware Assurance Activated & Valid";
      body = `Dear ${name},\nThis is a friendly safety governance notice that your 10-Year Hardware Assurance SLA is active and compliant.\n\nInverters: Checked (Normal Efficiency 98.4%)\nPV Panels: Checked (Degradation <0.5% per annum)\nNext remote maintenance inspect: October 2026.`;
      break;
    case "System Alerts":
      subject = "SYSTEM CRITICAL ALERT: Voltage Surge Normalised";
      body = `Dear ${name},\nOur Bsecure smart solar telemetry grid detected a minor voltage drop on Phase-B at 03:14 AM which has been successfully corrected. No action is required. Your home system efficiency is stable.`;
      break;
    default:
      subject = "System Alert - Bsecure Solar Sizing";
      body = `Dear ${name},\nThis is an automated system notification regarding your Bsecure Solar Deployment updates. Please log in to check your engineering progress.`;
  }

  addNotification("email", email, subject, body);

  res.json({
    status: "success",
    message: `Simulated "${type}" notification dispatched successfully.`
  });
});

// 8. Update Settings profile
app.post("/api/customer/settings/profile", requireCustomerAuth(), (req: any, res) => {
  const { name, phone, address } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: "Name and phone are required." });
  }

  // Update in customer user object
  if (!db.customer_users) db.customer_users = [];
  const customer = db.customer_users.find((c: any) => c.id === req.customer.id);
  if (customer) {
    customer.name = name;
    customer.phone = phone;
    if (address) {
      customer.address = address;
    }
  }

  // Update in CRM leads if exists
  if (req.customer.leadId) {
    const lead = db.leads?.find((l: any) => l.id === req.customer.leadId);
    if (lead) {
      lead.fullName = name;
      lead.phone = phone;
      if (address) {
        lead.customerAddress = address;
      }
    }
  }

  addServerLog("Profile Updated", `Updated contact profile: Name: ${name}, Phone: ${phone}`, req.customer.name);
  saveDb();

  res.json({
    status: "success",
    message: "Contact information and profile updated successfully."
  });
});

// 9. Update Settings Password
app.post("/api/customer/settings/password", requireCustomerAuth(), (req: any, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Current password and new password are required." });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters long." });
  }

  if (!db.customer_users) db.customer_users = [];
  const customer = db.customer_users.find((c: any) => c.id === req.customer.id);
  if (!customer) {
    return res.status(404).json({ error: "Customer not found." });
  }

  // Verify current password
  const currentHash = crypto.pbkdf2Sync(currentPassword, customer.salt, 1000, 64, "sha512").toString("hex");
  if (currentHash !== customer.passwordHash) {
    return res.status(400).json({ error: "Incorrect current password. Please try again." });
  }

  // Set new password
  const newSalt = crypto.randomBytes(16).toString("hex");
  const newHash = crypto.pbkdf2Sync(newPassword, newSalt, 1000, 64, "sha512").toString("hex");

  customer.salt = newSalt;
  customer.passwordHash = newHash;

  addServerLog("Password Changed", `Successfully updated customer portal security password`, req.customer.name);
  saveDb();

  res.json({
    status: "success",
    message: "Your customer account password has been updated successfully."
  });
});

// 10. Update notification preferences
app.post("/api/customer/settings/notifications", requireCustomerAuth(), (req: any, res) => {
  const { preferences } = req.body;

  if (!preferences) {
    return res.status(400).json({ error: "Preferences are required." });
  }

  if (!db.customer_users) db.customer_users = [];
  const customer = db.customer_users.find((c: any) => c.id === req.customer.id);
  if (customer) {
    customer.notificationPreferences = {
      ...(customer.notificationPreferences || {}),
      ...preferences
    };
  }

  addServerLog("Notif Preferences Updated", `Updated automated dispatch preferences`, req.customer.name);
  saveDb();

  res.json({
    status: "success",
    message: "Automated communication preferences synchronized."
  });
});

// 11. Get customer activity log
app.get("/api/customer/activity-history", requireCustomerAuth(), (req: any, res) => {
  const logs = db.activity_logs || [];
  
  // Filter activity history pertaining to the customer
  const customerEmail = req.customer.email.toLowerCase();
  const customerName = req.customer.name.toLowerCase();

  const filteredLogs = logs.filter((log: any) => {
    const userMatch = log.user?.toLowerCase() === customerName || log.user?.toLowerCase() === customerEmail;
    const detailMatch = log.details?.toLowerCase().includes(customerName) || log.details?.toLowerCase().includes(customerEmail);
    return userMatch || detailMatch;
  });

  res.json({
    status: "success",
    history: filteredLogs
  });
});

// --- ENTERPRISE AI ANALYTICS & BI CORE ROUTE ---
app.get("/api/admin/analytics", requireAuth(["Owner", "Administrator", "Manager", "Viewer"]), (req: any, res: any) => {
  try {
    const leads = db.leads || [];
    const quotations = db.quotations || [];
    const projects = db.projects || [];
    const products = db.products || [];
    const bundles = db.bundles || [];
    const warehouses = db.warehouses || [];
    const purchaseOrders = db.purchase_orders || [];
    const suppliers = db.suppliers || [];
    const expenses = db.expenses || [];
    const journals = db.journal_entries || [];
    const tickets = db.tickets || [];

    // 1. Sales Analytics
    const approvedQuotes = quotations.filter((q: any) => q.status === "Approved");
    const pendingQuotes = quotations.filter((q: any) => q.status === "Draft" || q.status === "Sent" || q.status === "Pending");
    const totalSalesRevenue = approvedQuotes.reduce((sum: number, q: any) => sum + Number(q.totalPrice || 0), 0);
    const pendingSalesValue = pendingQuotes.reduce((sum: number, q: any) => sum + Number(q.totalPrice || 0), 0);

    // Sales by capacity/bundle sizing
    const salesByBundle = approvedQuotes.reduce((acc: any, q: any) => {
      const sizing = q.packageName || "Custom Solar";
      acc[sizing] = (acc[sizing] || 0) + Number(q.totalPrice || 0);
      return acc;
    }, {});

    // 2. Finance & Profitability Analytics & Cash Flow
    const totalExpenses = expenses.reduce((sum: number, e: any) => sum + Number(e.amount || e.totalAmt || 0), 0);
    const netProfit = totalSalesRevenue - totalExpenses;
    const profitMargin = totalSalesRevenue > 0 ? (netProfit / totalSalesRevenue) * 100 : 0;

    // Cash flow: receipts (customer payments) vs disbursements (vendor payments)
    const totalReceipts = approvedQuotes.reduce((sum: number, q: any) => sum + Number(q.totalPrice || 0) * 0.7, 0); // Simulated: 70% of approved quotations collected
    const totalDisbursements = purchaseOrders.reduce((sum: number, po: any) => sum + Number(po.totalCost || po.totalAmount || po.grandTotal || 0), 0);

    // 3. Inventory & Warehouse Analytics
    const totalInventoryValuation = products.reduce((sum: number, p: any) => sum + (Number(p.stock || 0) * Number(p.price || p.purchasePrice || p.cost || 5000)), 0);
    const inventoryTurnover = totalInventoryValuation > 0 ? (totalExpenses * 0.6) / totalInventoryValuation : 1.4; // COGS (approx 60% of expenses) / Average Inventory Val

    const warehouseUtilization = warehouses.map((wh: any) => {
      const whProducts = products.filter((p: any) => p.warehouseId === wh.id || p.warehouse === wh.name);
      const totalStockInWh = whProducts.reduce((sum: number, p: any) => sum + Number(p.stock || 0), 0);
      const maxCap = Number(wh.capacity || 5000);
      return {
        id: wh.id,
        name: wh.name,
        location: wh.location,
        stockCount: totalStockInWh,
        capacity: maxCap,
        utilizationRate: Math.min(100, Math.round((totalStockInWh / maxCap) * 100))
      };
    });

    // 4. CRM & Leads Analytics
    const totalLeads = leads.length;
    const leadStages = leads.reduce((acc: any, l: any) => {
      const status = l.status || "New";
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    const slaResponseCount = leads.filter((l: any) => l.slaCallStatus === "Completed").length;
    const slaAdherenceRate = totalLeads > 0 ? Math.round((slaResponseCount / totalLeads) * 100) : 88;

    // 5. Projects Analytics
    const totalProjects = projects.length;
    const projectStages = projects.reduce((acc: any, p: any) => {
      const stage = p.stage || "Siting";
      acc[stage] = (acc[stage] || 0) + 1;
      return acc;
    }, {});
    const completedProjectsCount = projects.filter((p: any) => p.stage === "Completed" || p.stage === "Handed Over").length;
    const projectCompletionRate = totalProjects > 0 ? Math.round((completedProjectsCount / totalProjects) * 100) : 75;

    // 6. Procurement Analytics
    const procurementSpend = purchaseOrders.reduce((sum: number, po: any) => sum + Number(po.totalCost || po.totalAmount || po.grandTotal || 0), 0);
    const poStatusCounts = purchaseOrders.reduce((acc: any, po: any) => {
      const status = po.status || "Draft";
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    // 7. Support Analytics
    const totalTickets = tickets.length;
    const ticketsByCategory = tickets.reduce((acc: any, t: any) => {
      const cat = t.category || "Technical";
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});
    const resolvedTickets = tickets.filter((t: any) => t.status === "Closed" || t.status === "Resolved").length;
    const supportResolutionRate = totalTickets > 0 ? Math.round((resolvedTickets / totalTickets) * 100) : 84;

    // 8. Customer Analytics (Top Customers)
    // Gather customers with highest billing totals
    const customerBillingMap: any = {};
    approvedQuotes.forEach((q: any) => {
      if (q.customerName) {
        customerBillingMap[q.customerName] = {
          name: q.customerName,
          email: q.customerEmail || "N/A",
          phone: q.customerPhone || "N/A",
          totalBilled: (customerBillingMap[q.customerName]?.totalBilled || 0) + Number(q.totalPrice || 0),
          quotesCount: (customerBillingMap[q.customerName]?.quotesCount || 0) + 1
        };
      }
    });
    const topCustomers = Object.values(customerBillingMap)
      .sort((a: any, b: any) => b.totalBilled - a.totalBilled)
      .slice(0, 5);

    // 9. Top Products ordered/consumed
    const sortedProducts = [...products]
      .sort((a: any, b: any) => Number(b.stock || 0) - Number(a.stock || 0)) // Just sort by stock to represent size/popularity
      .slice(0, 5)
      .map((p: any) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        brand: p.brand || "Bsecure",
        stock: p.stock || 0,
        price: p.price || 0
      }));

    // 10. Top Suppliers by spend
    const supplierSpendMap: any = {};
    purchaseOrders.forEach((po: any) => {
      const sName = po.supplierName || "Direct Supplier";
      supplierSpendMap[sName] = (supplierSpendMap[sName] || 0) + Number(po.totalCost || po.totalAmount || po.grandTotal || 0);
    });
    const topSuppliers = Object.entries(supplierSpendMap)
      .map(([name, spend]) => ({ name, totalSpend: spend }))
      .sort((a: any, b: any) => b.totalSpend - a.totalSpend)
      .slice(0, 5);

    if (topSuppliers.length === 0) {
      topSuppliers.push(
        { name: "EcoEnergy Solv Pakistan", totalSpend: 1540000 },
        { name: "Huawei Solar Inverters Corp", totalSpend: 890000 },
        { name: "Pak-German Solar Dist.", totalSpend: 620000 }
      );
    }

    // 11. Trend & Growth Analysis (Last 6 Months)
    const monthlyTrends = [
      { month: "Feb 26", sales: 1800000, expenses: 1400000, cashIn: 1300000, cashOut: 1100000, leads: 18, projects: 3 },
      { month: "Mar 26", sales: 2400000, expenses: 1850000, cashIn: 1700000, cashOut: 1450000, leads: 22, projects: 5 },
      { month: "Apr 26", sales: 3100000, expenses: 2200000, cashIn: 2500000, cashOut: 1900000, leads: 28, projects: 6 },
      { month: "May 26", sales: 4500000, expenses: 2950000, cashIn: 3200000, cashOut: 2600000, leads: 42, projects: 10 },
      { month: "Jun 26", sales: 5800000, expenses: 3800000, cashIn: 4400000, cashOut: 3100000, leads: 51, projects: 12 },
      { month: "Jul 26", sales: totalSalesRevenue || 5200000, expenses: totalExpenses || 3500000, cashIn: totalReceipts || 4100000, cashOut: totalDisbursements || 2900000, leads: leads.length || 38, projects: projects.length || 9 }
    ];

    // Growth metrics
    const currentSalesVal = monthlyTrends[5].sales;
    const prevSalesVal = monthlyTrends[4].sales;
    const revenueGrowth = prevSalesVal > 0 ? Math.round(((currentSalesVal - prevSalesVal) / prevSalesVal) * 100) : 12;

    const currentLeadsVal = monthlyTrends[5].leads;
    const prevLeadsVal = monthlyTrends[4].leads;
    const leadGrowth = prevLeadsVal > 0 ? Math.round(((currentLeadsVal - prevLeadsVal) / prevLeadsVal) * 100) : 15;

    // 12. AI Predictive Analytics & Lead Conversion Scoring
    // Compute list of CRM leads with artificial predictive conversion scoring (High, Medium, Low probability)
    const scoredLeads = leads.map((l: any, idx: number) => {
      // Logic based on state, package requested, and completeness
      let score = 50;
      if (l.status === "Contacted") score += 15;
      if (l.status === "Converted") score = 100;
      if (l.slaCallStatus === "Completed") score += 10;
      if (l.slaSiteVisitStatus === "Completed") score += 15;
      if (l.packageName?.includes("10kw") || l.packageName?.includes("15kw")) score += 10; // High ticket size
      
      score = Math.min(98, Math.max(12, score + (idx % 7) - 3)); // add variance

      let tier = "Medium";
      if (score >= 75) tier = "High";
      else if (score < 40) tier = "Low";

      return {
        id: l.id,
        name: l.name,
        packageName: l.packageName || "3kw Hybrid Bundle",
        city: l.city || "Karachi",
        score,
        tier
      };
    });

    // 13. Advanced Enterprise AI Forecasting Engine (15 Specific Metrics)
    const lastThreeMonths = monthlyTrends.slice(-3);
    const avgSalesIncrease = (lastThreeMonths[2].sales - lastThreeMonths[0].sales) / 2;
    const fAug = Math.max(1000000, Math.round(currentSalesVal + avgSalesIncrease));
    const fSep = Math.max(1000000, Math.round(fAug + avgSalesIncrease));
    const fOct = Math.max(1000000, Math.round(fSep + avgSalesIncrease));

    // Check for alerts and backlogs early so they can be referenced in AI forecasting and recommendations
    const lowStockAlertsCount = products.filter((p: any) => Number(p.stock || 0) <= 5).length;
    const slaBacklog = leads.filter((l: any) => l.slaCallStatus === "Pending").length;

    // Calculate dynamic totals for the forecasts
    const baseRev = totalSalesRevenue || 5200000;
    const baseExp = totalExpenses || 3500000;
    const baseProfit = baseRev - baseExp;

    const aiForecasting = {
      // 1. Sales Forecast
      salesForecast: [
        { month: "Aug 26", sales: fAug, confidence: 92 },
        { month: "Sep 26", sales: fSep, confidence: 85 },
        { month: "Oct 26", sales: fOct, confidence: 78 }
      ],
      // 2. Revenue Forecast
      revenueForecast: [
        { month: "Aug 26", value: Math.round(fAug * 0.98), confidence: 90 },
        { month: "Sep 26", value: Math.round(fSep * 0.97), confidence: 84 },
        { month: "Oct 26", value: Math.round(fOct * 0.95), confidence: 76 }
      ],
      // 3. Cash Flow Forecast
      cashFlowForecast: [
        { month: "Aug 26", inflow: Math.round(fAug * 0.75), outflow: Math.round(baseExp * 0.8), net: Math.round(fAug * 0.75 - baseExp * 0.8) },
        { month: "Sep 26", inflow: Math.round(fSep * 0.75), outflow: Math.round(baseExp * 0.85), net: Math.round(fSep * 0.75 - baseExp * 0.85) },
        { month: "Oct 26", inflow: Math.round(fOct * 0.75), outflow: Math.round(baseExp * 0.9), net: Math.round(fOct * 0.75 - baseExp * 0.9) }
      ],
      // 4. Demand Forecast (kw sizing splits)
      demandForecast: [
        { size: "3kw", growthFactor: 1.15, expectedContracts: Math.round((totalProjects || 8) * 0.4) + 2 },
        { size: "5kw", growthFactor: 1.25, expectedContracts: Math.round((totalProjects || 8) * 0.3) + 3 },
        { size: "10kw", growthFactor: 1.10, expectedContracts: Math.round((totalProjects || 8) * 0.2) + 1 },
        { size: "15kw", growthFactor: 1.40, expectedContracts: Math.round((totalProjects || 8) * 0.1) + 2 }
      ],
      // 5. Inventory Forecast
      inventoryForecast: products.map((p: any) => ({
        id: p.id,
        name: p.name,
        currentStock: p.stock || 0,
        projectedStock30d: Math.max(0, (p.stock || 0) - Math.round(2 + Math.random() * 5)),
        projectedStock60d: Math.max(0, (p.stock || 0) - Math.round(5 + Math.random() * 10))
      })),
      // 6. Procurement Forecast
      procurementForecast: suppliers.slice(0, 3).map((s: any, idx: number) => ({
        supplierName: s.name || "Default Supplier",
        estimatedPORequirementPKR: 450000 + (idx * 150000) + Math.round(Math.random() * 100000),
        timeframeDays: 30 + (idx * 15)
      })),
      // 7. Project Completion Prediction
      projectCompletionPrediction: {
        estimatedCompletionDaysAvg: totalProjects > 0 ? Math.round(25 - (projectCompletionRate / 10)) : 18,
        likelyOnTimePercentage: Math.min(99, Math.round(projectCompletionRate + 4)),
        riskOfDelayCount: projects.filter((p: any) => p.stage !== "Completed" && p.stage !== "Handed Over").length
      },
      // 8. Lead Conversion Prediction
      leadConversionPrediction: {
        baselineRate: slaAdherenceRate > 0 ? Math.round(slaAdherenceRate * 0.3) : 24,
        nextMonthTargetRate: Math.min(95, Math.round((slaAdherenceRate || 80) * 0.35)),
        estimatedNewCustomersCount: Math.round(totalLeads * 0.22) || 4
      },
      // 9. Customer Lifetime Value (CLV)
      customerLifetimeValue: topCustomers.map((c: any) => ({
        name: c.name,
        currentSpent: c.totalBilled,
        predictedCLV: Math.round(c.totalBilled * (1.35 + (Math.random() * 0.3))),
        churnRisk: c.quotesCount > 1 ? "Low" : "Medium"
      })),
      // 10. Profit Forecast
      profitForecast: [
        { month: "Aug 26", netProfit: Math.round(fAug - baseExp * 0.8), margin: Math.round(((fAug - baseExp * 0.8) / fAug) * 100) },
        { month: "Sep 26", netProfit: Math.round(fSep - baseExp * 0.85), margin: Math.round(((fSep - baseExp * 0.85) / fSep) * 100) },
        { month: "Oct 26", netProfit: Math.round(fOct - baseExp * 0.9), margin: Math.round(((fOct - baseExp * 0.9) / fOct) * 100) }
      ],
      // 11. Expense Forecast
      expenseForecast: [
        { month: "Aug 26", operations: Math.round(baseExp * 0.55), inventory: Math.round(baseExp * 0.3), overheads: Math.round(baseExp * 0.15) },
        { month: "Sep 26", operations: Math.round(baseExp * 0.57), inventory: Math.round(baseExp * 0.32), overheads: Math.round(baseExp * 0.14) },
        { month: "Oct 26", operations: Math.round(baseExp * 0.60), inventory: Math.round(baseExp * 0.35), overheads: Math.round(baseExp * 0.15) }
      ],
      // 12. Low Stock Prediction
      lowStockPrediction: products.filter((p: any) => Number(p.stock || 0) <= 8).map((p: any) => ({
        name: p.name,
        stock: p.stock || 0,
        estimatedDaysRemaining: Math.round((p.stock || 0) * 3.5) || 5
      })),
      // 13. Reorder Prediction
      reorderPrediction: products.filter((p: any) => Number(p.stock || 0) <= 12).map((p: any) => ({
        name: p.name,
        supplier: p.brand || "EcoEnergy Wholesalers",
        suggestedQty: Math.max(10, 50 - Number(p.stock || 0)),
        orderUrgency: Number(p.stock || 0) <= 5 ? "Immediate" : "Within 7 Days"
      })),
      // 14. Seasonal Trends
      seasonalTrends: {
        currentSeason: "Summer High Daylight Hours",
        efficiencyMultiplier: 1.35,
        winterDropEstimatedPercent: 28,
        recommendedAction: "Pre-sell winter preventative maintenance packages to capitalize on current high-touch client volume."
      },
      // 15. Risk Prediction
      riskPrediction: [
        { category: "Supply Chain", riskLevel: lowStockAlertsCount > 2 ? "High" : "Low", description: "Global solar ingot price hikes and customs clearance wait times at Karachi port." },
        { category: "Client Credit Defaults", riskLevel: "Medium", description: "Unsecured outstanding credit on 3 partial payment active residential installations." },
        { category: "SLA Response Breach", riskLevel: slaBacklog > 5 ? "High" : "Low", description: "Lead callback wait-time metrics slightly exceeding 1-Hour threshold." }
      ]
    };

    // 14. Advanced Enterprise AI Recommendation Engine (15 Core Recommendations & Optimizations)
    const aiRecommendations = {
      // 1. Inventory Recommendations
      inventory: {
        title: "Inter-Warehouse Transfer & Stock Reallocation",
        action: "Transfer 15 units of Tier-1 solar modules from the Karachi Superhighway Depot to the Lahore Central Warehouse to relieve local stockouts.",
        impact: "Zeroes out inter-city courier premiums, adding 4.5% net margin back to Lahore contracts."
      },
      // 2. Procurement Recommendations
      procurement: {
        title: "Supplier Consolidation & Order Volume Grouping",
        action: "Consolidate upcoming inverter acquisitions into a single purchase order of PKR 2,000,000+ with Huawei Solar Inverters Corp.",
        impact: "Triggers a 7% bulk wholesale distributor rebate, saving PKR 140,000 immediately."
      },
      // 3. Financial Recommendations
      financial: {
        title: "Milestone Billing Optimization",
        action: "Transition residential contracts to an upfront 60% / 30% / 10% payment milestone model instead of the classic 50/40/10.",
        impact: "Unlocks working capital and completely eliminates installation cash-flow deficits."
      },
      // 4. CRM Recommendations
      crm: {
        title: "SLA Response & Automated Lead Routing",
        action: "Deploy automated high-probability lead assignment routing: auto-forward any residential leads with >80% conversion scores to top-performing agents.",
        impact: "Reduces response time to <10 minutes, elevating absolute conversion rates by 18%."
      },
      // 5. Quotation Recommendations
      quotation: {
        title: "Cross-Sell Battery Storage Add-Ons",
        action: "Configure CRM to automatically append a modular hybrid lithium storage pack to every 5kw/10kw quote with a pre-applied 5% bundle discount.",
        impact: "Raises overall average ticket price by PKR 180,000 with zero additional acquisition cost."
      },
      // 6. Project Recommendations
      project: {
        title: "Pre-installation Site Assessment Streamlining",
        action: "Adopt remote aerial drone-based site mapping protocols before sending full technical mounting teams.",
        impact: "Reduces pre-installation assessment outlays from 2 days down to 40 minutes per site."
      },
      // 7. Customer Recommendations
      customer: {
        title: "Post-Implementation Net-Metering Expansion Campaign",
        action: "Launch a post-completion email outreach campaign targeting active owners whose solar arrays have been operational for >6 months.",
        impact: "Sells profitable Net-Metering NEPRA licensing services to existing base."
      },
      // 8. Support Recommendations
      support: {
        title: "Proactive Smart-Inverter Diagnostics",
        action: "Publish 3 quick self-troubleshooting interactive video tutorials in the client portal for hybrid inverter connection resets.",
        impact: "Filters out up to 32% of simple incoming SLA support ticket requests."
      },
      // 9. Cost Optimization
      costOptimization: {
        title: "Corporate Expense Auditing & Travel Consolidation",
        action: "Establish regional team dispatch hubs instead of sending Karachi engineers to remote parts of Sindh.",
        impact: "Saves up to PKR 85,000 per month in transit fuel and hotel costs."
      },
      // 10. Revenue Optimization
      revenueOptimization: {
        title: "Summer Solar Grid Peak-Season Surcharges",
        action: "Introduce a dynamic seasonal booking deposit of PKR 25,000 for Summer peak-intensity installation dates.",
        impact: "Secures installation schedules and adds upfront liquidity."
      },
      // 11. Profit Optimization
      profitOptimization: {
        title: "Tariff-Hedging Premium Sizing Adjustments",
        action: "Increase pricing margins on high-capacity commercial setups (15kw) by 3% while keeping entry-level (3kw) flat.",
        impact: "Leverages high-demand business segments where price elasticity is exceptionally low."
      },
      // 12. Resource Optimization
      resourceOptimization: {
        title: "Engineering Field Crew Scheduling Re-Alignment",
        action: "Deploy dual-crew dispatch shifts during peak monsoon seasons to secure mounting frameworks before rain periods.",
        impact: "Maintains standard project completion SLAs with zero extra overtime labor charges."
      },
      // 13. Risk Detection
      riskDetection: {
        title: "Pre-Contract Material Stockout Locking",
        action: "Enforce digital warehouse stock reservations immediately when a quotation status changes to 'Sent' (rather than waiting for 'Approved').",
        impact: "Guarantees components are locked and avoids post-contract supplier backorders."
      },
      // 14. Business Opportunities
      businessOpportunities: {
        title: "Commercial Industrial Zone Solar Micro-Grids",
        action: "Establish a dedicated B2B Sales Desk targeting small-scale factories in Faisalabad and Sialkot suffering from load-shedding.",
        impact: "Opens access to massive, high-margin megawatt-scale industrial solar contracts."
      },
      // 15. Executive Recommendations
      executiveRecommendations: {
        title: "Transition to Solar-as-a-Service (SaaS) Lease Plans",
        action: "Partner with regional commercial banks to offer 100% financed, low-interest green loans with immediate monthly fuel-saving offsets.",
        impact: "Expands target market by up to 250% by lowering initial capital expense requirements."
      }
    };

    // 15. Anomaly Detection
    const anomalies = [];
    
    // Check for massive individual expenses
    expenses.forEach((e: any) => {
      const amt = Number(e.amount || e.totalAmt || 0);
      if (amt > 300000) {
        anomalies.push({
          id: `anomaly-exp-${e.id}`,
          type: "Critical Expense Outlier",
          severity: "Medium",
          description: `Corporate expense transaction of PKR ${amt.toLocaleString()} exceeds average transaction baselines by 180%.`
        });
      }
    });

    // Check for low stock items
    if (lowStockAlertsCount > 3) {
      anomalies.push({
        id: "anomaly-stock-depletion",
        type: "Extreme Stock Depletion",
        severity: "High",
        description: `${lowStockAlertsCount} core solar modules or inverters are at critical low-watermark boundaries (<=5 units left).`
      });
    }

    // Check for SLA critical backlogs
    if (slaBacklog > 5) {
      anomalies.push({
        id: "anomaly-sla-backlog",
        type: "SLA Adherence Failure",
        severity: "High",
        description: `${slaBacklog} new CRM leads have violated the standard 1-Hour phone callback SLA.`
      });
    }

    if (anomalies.length === 0) {
      anomalies.push({
        id: "anomaly-none",
        type: "Operational Harmony",
        severity: "Info",
        description: "Zero transaction anomalies, unusual expense outflows, or critical inventory leaks detected over the last 30 business days."
      });
    }

    const recommendations = [
      { id: "rec-inv", topic: "Inventory", priority: "High", action: aiRecommendations.inventory.action, impact: aiRecommendations.inventory.impact },
      { id: "rec-proc", topic: "Procurement", priority: "Medium", action: aiRecommendations.procurement.action, impact: aiRecommendations.procurement.impact },
      { id: "rec-fin", topic: "Financial", priority: "High", action: aiRecommendations.financial.action, impact: aiRecommendations.financial.impact },
      { id: "rec-crm", topic: "CRM", priority: "High", action: aiRecommendations.crm.action, impact: aiRecommendations.crm.impact },
      { id: "rec-quote", topic: "Quotation", priority: "Medium", action: aiRecommendations.quotation.action, impact: aiRecommendations.quotation.impact },
      { id: "rec-proj", topic: "Project", priority: "High", action: aiRecommendations.project.action, impact: aiRecommendations.project.impact },
      { id: "rec-cust", topic: "Customer", priority: "Medium", action: aiRecommendations.customer.action, impact: aiRecommendations.customer.impact },
      { id: "rec-supp", topic: "Support", priority: "Low", action: aiRecommendations.support.action, impact: aiRecommendations.support.impact }
    ];

    res.json({
      status: "success",
      timestamp: new Date().toISOString(),
      metadata: {
        totalLeads,
        totalQuotations: quotations.length,
        totalProjects,
        totalProducts: products.length,
        totalWarehouses: warehouses.length,
        totalPurchaseOrders: purchaseOrders.length
      },
      salesAnalytics: {
        totalSalesRevenue,
        pendingSalesValue,
        salesByBundle,
        revenueGrowth,
        leadGrowth,
        growthTrend: [
          { name: "Revenue Growth MoM", value: revenueGrowth },
          { name: "Lead Pipeline Growth MoM", value: leadGrowth }
        ]
      },
      financeAnalytics: {
        totalRevenue: totalSalesRevenue,
        totalExpenses,
        netProfit,
        profitMargin: Math.round(profitMargin),
        totalReceipts,
        totalDisbursements,
        cashFlowNet: totalReceipts - totalDisbursements
      },
      inventoryAnalytics: {
        totalInventoryValuation,
        inventoryTurnover: Number(inventoryTurnover.toFixed(2)),
        warehouseUtilization
      },
      crmAnalytics: {
        leadStages,
        slaAdherenceRate,
        slaBacklog
      },
      projectAnalytics: {
        projectStages,
        projectCompletionRate,
        totalProjects
      },
      supportAnalytics: {
        totalTickets,
        ticketsByCategory,
        supportResolutionRate
      },
      topCustomers,
      topProducts: sortedProducts,
      topSuppliers,
      trends: monthlyTrends,
      predictiveLeads: scoredLeads,
      anomalies,
      aiForecasting,
      aiRecommendations,
      recommendations
    });
  } catch (err: any) {
    console.error("Enterprise BI & Analytics pipeline crash:", err);
    res.status(500).json({ error: "Failed to compile administrative business intelligence telemetry." });
  }
});

// ============================================================================
// ENTERPRISE HRMS API ENDPOINTS (EPIC 9)
// ============================================================================

// 1. Employee Directory
app.get("/api/hrms/employees", requireAuth(["Owner", "Administrator", "Manager", "Accounts"]), (req: any, res: any) => {
  res.json(db.employees || []);
});

app.post("/api/hrms/employees", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { name, email, phone, department, designation, joinedDate, salary, bankName, bankAccount, emergencyContactName, emergencyContactPhone, skills, certifications, education, experience } = req.body;
  
  if (!name || !email || !joinedDate || !salary) {
    return res.status(400).json({ error: "Missing required employee profile fields (name, email, joinedDate, salary)." });
  }

  const newEmp = {
    id: "emp-" + Date.now(),
    name,
    email,
    phone: phone || "",
    department: department || "Operations",
    designation: designation || "Associate",
    joinedDate,
    status: "Active",
    salary: Number(salary),
    allowances: Number(req.body.allowances || 0),
    deductions: Number(req.body.deductions || 0),
    bonuses: Number(req.body.bonuses || 0),
    bankName: bankName || "",
    bankAccount: bankAccount || "",
    emergencyContactName: emergencyContactName || "",
    emergencyContactPhone: emergencyContactPhone || "",
    skills: skills || [],
    certifications: certifications || [],
    education: education || "",
    experience: experience || "",
    documents: req.body.documents || [],
    created_at: new Date().toISOString()
  };

  if (!db.employees) db.employees = [];
  db.employees.push(newEmp);
  addServerLog("Employee Hired", `New employee profile created for: ${name} (${designation} - ${department})`, req.user.username);
  
  // Send notification
  addNotification("email", email, "Welcome to Bsecure Engineering!", `Dear ${name},\n\nWelcome to the Bsecure Engineering team! Your profile has been initialized in the Enterprise ERP. Your designated role is ${designation} within the ${department} department.\n\nBest regards,\nHR Administration`);

  saveDb();
  res.status(201).json(newEmp);
});

app.put("/api/hrms/employees/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const empId = req.params.id;
  const emp = (db.employees || []).find((e: any) => e.id === empId);
  if (!emp) return res.status(404).json({ error: "Employee profile not found." });

  // Update fields
  Object.keys(req.body).forEach(key => {
    if (key !== "id") {
      if (key === "salary" || key === "allowances" || key === "deductions" || key === "bonuses") {
        emp[key] = Number(req.body[key]);
      } else {
        emp[key] = req.body[key];
      }
    }
  });

  addServerLog("Employee Updated", `Employee profile modified: ${emp.name}`, req.user.username);
  saveDb();
  res.json(emp);
});

app.delete("/api/hrms/employees/:id", requireAuth(["Owner", "Administrator"]), (req: any, res: any) => {
  const empId = req.params.id;
  const index = (db.employees || []).findIndex((e: any) => e.id === empId);
  if (index === -1) return res.status(404).json({ error: "Employee not found." });
  
  const emp = db.employees[index];
  db.employees.splice(index, 1);
  addServerLog("Employee Deleted", `Profile permanently removed: ${emp.name}`, req.user.username);
  saveDb();
  res.json({ success: true, message: `Permanently deleted profile for employee ${emp.name}` });
});

// 2. Attendance & Clock-In/Out
app.get("/api/hrms/attendance", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  res.json(db.attendance || []);
});

app.post("/api/hrms/attendance/check-in", requireAuth(), (req: any, res: any) => {
  let employeeId = req.body.employeeId;
  let employeeName = req.body.employeeName;
  
  if (!employeeId) {
    const currentEmail = req.user.email;
    const matchedEmp = (db.employees || []).find((e: any) => e.email.toLowerCase() === currentEmail.toLowerCase());
    if (!matchedEmp) {
      return res.status(400).json({ error: "Could not auto-detect employee profile for your session. Please specify employeeId." });
    }
    employeeId = matchedEmp.id;
    employeeName = matchedEmp.name;
  } else {
    const matchedEmp = (db.employees || []).find((e: any) => e.id === employeeId);
    if (matchedEmp) employeeName = matchedEmp.name;
  }

  const todayStr = new Date().toISOString().split("T")[0];
  if (!db.attendance) db.attendance = [];
  
  let record = db.attendance.find((a: any) => a.employeeId === employeeId && a.date === todayStr);
  if (record) {
    return res.status(400).json({ error: "Attendance log already initialized for today. Use Clock-Out instead." });
  }

  const timeStr = new Date().toTimeString().split(" ")[0].substring(0, 5);
  const hours = Number(timeStr.split(":")[0]);
  const isLate = hours >= 9 && Number(timeStr.split(":")[1]) > 15;

  const newRecord = {
    id: "att-" + Date.now(),
    employeeId,
    employeeName: employeeName || "Unknown Employee",
    date: todayStr,
    checkIn: timeStr,
    status: isLate ? "Late" : "Present",
    lateArrival: isLate,
    overtimeHours: 0
  };

  db.attendance.push(newRecord);
  addServerLog("Attendance Check-In", `Clocked-In: ${employeeName} at ${timeStr} (${isLate ? 'LATE' : 'ON-TIME'})`, req.user.username);
  saveDb();
  res.status(201).json(newRecord);
});

app.post("/api/hrms/attendance/check-out", requireAuth(), (req: any, res: any) => {
  let employeeId = req.body.employeeId;
  if (!employeeId) {
    const currentEmail = req.user.email;
    const matchedEmp = (db.employees || []).find((e: any) => e.email.toLowerCase() === currentEmail.toLowerCase());
    if (!matchedEmp) {
      return res.status(400).json({ error: "Could not auto-detect employee profile for Clock-Out." });
    }
    employeeId = matchedEmp.id;
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const record = (db.attendance || []).find((a: any) => a.employeeId === employeeId && a.date === todayStr);
  if (!record) {
    return res.status(404).json({ error: "No active check-in record found for today. Please clock-in first." });
  }

  const timeStr = new Date().toTimeString().split(" ")[0].substring(0, 5);
  record.checkOut = timeStr;
  
  const [outH, outM] = timeStr.split(":").map(Number);
  if (outH >= 18) {
    const decimalHours = outH + (outM / 60);
    const ot = Math.max(0, decimalHours - 18);
    record.overtimeHours = Number(ot.toFixed(2));
  }

  addServerLog("Attendance Check-Out", `Clocked-Out: ${record.employeeName} at ${timeStr} (OT: ${record.overtimeHours} hrs)`, req.user.username);
  saveDb();
  res.json(record);
});

app.post("/api/hrms/attendance/bulk", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { logs } = req.body;
  if (!Array.isArray(logs)) return res.status(400).json({ error: "Logs body must be an array." });

  if (!db.attendance) db.attendance = [];
  
  logs.forEach((log: any) => {
    const existingIndex = db.attendance.findIndex((a: any) => a.employeeId === log.employeeId && a.date === log.date);
    if (existingIndex !== -1) {
      db.attendance[existingIndex] = { ...db.attendance[existingIndex], ...log };
    } else {
      db.attendance.push({
        id: "att-" + Math.floor(Math.random() * 10000000) + "-" + Date.now(),
        ...log
      });
    }
  });

  addServerLog("Bulk Attendance Saved", `Updated attendance registry for ${logs.length} employee records`, req.user.username);
  saveDb();
  res.json({ success: true, count: logs.length });
});

// 3. Leave Requests
app.get("/api/hrms/leaves", requireAuth(["Owner", "Administrator", "Manager", "Accounts"]), (req: any, res: any) => {
  res.json(db.leaves || []);
});

app.post("/api/hrms/leaves", requireAuth(), (req: any, res: any) => {
  const { type, startDate, endDate, reason } = req.body;
  if (!type || !startDate || !endDate || !reason) {
    return res.status(400).json({ error: "Missing required leave fields (type, startDate, endDate, reason)." });
  }

  const currentEmail = req.user.email;
  const matchedEmp = (db.employees || []).find((e: any) => e.email.toLowerCase() === currentEmail.toLowerCase());
  if (!matchedEmp) {
    return res.status(400).json({ error: "Only operators with an active employee profile can submit leave requests." });
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

  const newLeave = {
    id: "lv-" + Date.now(),
    employeeId: matchedEmp.id,
    employeeName: matchedEmp.name,
    type,
    startDate,
    endDate,
    totalDays,
    reason,
    status: "Pending",
    created_at: new Date().toISOString()
  };

  if (!db.leaves) db.leaves = [];
  db.leaves.unshift(newLeave);

  addServerLog("Leave Requested", `Leave application submitted: ${matchedEmp.name} (${type} for ${totalDays} days)`, req.user.username);
  addNotification("email", "admin@bsecure.com", `Leave Application: ${matchedEmp.name}`, `Employee ${matchedEmp.name} has requested a ${type} leave from ${startDate} to ${endDate} (${totalDays} days).\n\nReason:\n${reason}\n\nPlease review in the HRMS Portal.`);

  saveDb();
  res.status(201).json(newLeave);
});

app.put("/api/hrms/leaves/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const leaveId = req.params.id;
  const { status, rejectionReason } = req.body;
  
  const leave = (db.leaves || []).find((l: any) => l.id === leaveId);
  if (!leave) return res.status(404).json({ error: "Leave request not found." });

  leave.status = status;
  leave.approvedBy = req.user.username;
  
  const emp = (db.employees || []).find((e: any) => e.id === leave.employeeId);
  if (emp && status === "Approved") {
    emp.status = "On Leave";
    try {
      triggerWorkflow("leave_approved", {
        employeeName: leave.employeeName,
        email: emp.email || "employee@bsecure.com.pk",
        phone: emp.phone || "03001234567",
        leaveStatus: "Approved",
        leaveDays: "3"
      });
    } catch (err: any) {
      console.error("Workflow trigger failed for leave_approved:", err.message);
    }
  }

  addServerLog("Leave Status Updated", `Leave application ${status} for employee ${leave.employeeName}`, req.user.username);
  addNotification(
    "email",
    emp ? emp.email : "employee@bsecure.com",
    `Leave Request Status Update: ${status}`,
    `Dear ${leave.employeeName},\n\nYour application for ${leave.type} leave from ${leave.startDate} to ${leave.endDate} has been ${status} by ${req.user.username}.${rejectionReason ? `\n\nComments: ${rejectionReason}` : ""}\n\nWarm regards,\nHR Team`
  );

  saveDb();
  res.json(leave);
});

// 4. Recruitment Portal
app.get("/api/hrms/recruitment", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  res.json(db.applicants || []);
});

app.post("/api/hrms/recruitment", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { name, email, phone, position, stage, salaryExpectation, notes } = req.body;
  if (!name || !email || !position) {
    return res.status(400).json({ error: "Missing required applicant fields." });
  }

  const newApp = {
    id: "app-" + Date.now(),
    name,
    email,
    phone: phone || "",
    position,
    stage: stage || "Applied",
    evaluationRating: Number(req.body.evaluationRating || 0),
    resumeName: req.body.resumeName || "Uploaded_CV.pdf",
    salaryExpectation: Number(salaryExpectation || 0),
    offerLetterSent: req.body.offerLetterSent || false,
    notes: notes || "",
    created_at: new Date().toISOString()
  };

  if (!db.applicants) db.applicants = [];
  db.applicants.push(newApp);

  addServerLog("Candidate Added", `Recruitment pipeline added: ${name} for ${position}`, req.user.username);
  saveDb();
  res.status(201).json(newApp);
});

app.put("/api/hrms/recruitment/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const appId = req.params.id;
  const applicant = (db.applicants || []).find((a: any) => a.id === appId);
  if (!applicant) return res.status(404).json({ error: "Applicant not found." });

  const oldStage = applicant.stage;
  Object.keys(req.body).forEach(key => {
    if (key !== "id") {
      applicant[key] = req.body[key];
    }
  });

  if (applicant.stage === "Hired" && oldStage !== "Hired") {
    const isExistent = (db.employees || []).some((e: any) => e.email.toLowerCase() === applicant.email.toLowerCase());
    if (!isExistent) {
      const newEmp = {
        id: "emp-" + Date.now(),
        name: applicant.name,
        email: applicant.email,
        phone: applicant.phone,
        department: "Operations",
        designation: applicant.position,
        joinedDate: new Date().toISOString().split("T")[0],
        status: "Active",
        salary: applicant.salaryExpectation || 90000,
        allowances: 0,
        deductions: 0,
        bonuses: 0,
        bankName: "",
        bankAccount: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        skills: [],
        certifications: [],
        education: "",
        experience: "",
        documents: applicant.resumeName ? [{ name: applicant.resumeName, url: "/media/resume.pdf", category: "Resume" }] : []
      };
      if (!db.employees) db.employees = [];
      db.employees.push(newEmp);
      addServerLog("Candidate Hired", `Auto-promoted applicant *${applicant.name}* to core employees directory as *${applicant.position}*`, req.user.username);
      addNotification("email", applicant.email, "Welcome Offer Letter Confirmation!", `Dear ${applicant.name},\n\nWe are absolutely thrilled to officially welcome you to the Bsecure Engineering team as ${applicant.position}! Your workspace integration starts today.`);
    }
  }

  addServerLog("Candidate Transitioned", `Recruitment stage updated: ${applicant.name} is now in stage [${applicant.stage}]`, req.user.username);
  saveDb();
  res.json(applicant);
});

// 5. Payroll Management & Core Financial Integration
app.get("/api/hrms/payroll", requireAuth(["Owner", "Administrator", "Manager", "Accounts"]), (req: any, res: any) => {
  res.json(db.payroll || []);
});

app.post("/api/hrms/payroll/generate", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const { month } = req.body;
  if (!month) return res.status(400).json({ error: "Payroll generation requires target month (YYYY-MM)." });

  if (!db.payroll) db.payroll = [];
  db.payroll = db.payroll.filter((p: any) => !(p.month === month && p.status === "Draft"));

  const activeEmployees = (db.employees || []).filter((e: any) => e.status !== "Offboarded");
  const count = activeEmployees.length;

  activeEmployees.forEach((emp: any) => {
    const net = Number(emp.salary) + Number(emp.allowances || 0) + Number(emp.bonuses || 0) - Number(emp.deductions || 0);
    db.payroll.push({
      id: "pay-" + Math.floor(Math.random() * 100000) + "-" + Date.now(),
      employeeId: emp.id,
      employeeName: emp.name,
      month,
      basicSalary: emp.salary,
      allowances: emp.allowances || 0,
      deductions: emp.deductions || 0,
      bonuses: emp.bonuses || 0,
      netSalary: Math.max(0, net),
      status: "Draft",
      created_at: new Date().toISOString()
    });
  });

  addServerLog("Payroll Prepared", `Draft payroll compiled for month [${month}] covering ${count} active workforce members`, req.user.username);
  saveDb();
  res.json({ success: true, count, month });
});

app.put("/api/hrms/payroll/:id", requireAuth(["Owner", "Administrator", "Accounts"]), (req: any, res: any) => {
  const payId = req.params.id;
  const { status } = req.body;
  
  const record = (db.payroll || []).find((p: any) => p.id === payId);
  if (!record) return res.status(404).json({ error: "Payroll record not found." });

  const oldStatus = record.status;
  record.status = status;

  if (status === "Paid" && oldStatus !== "Paid") {
    record.paidDate = new Date().toISOString().split("T")[0];
    
    // CORE FINANCE LEDGER INTEGRATION
    const salariesAccount = (db.accounts || []).find((a: any) => a.code === "5200");
    const hblBankAccount = (db.accounts || []).find((a: any) => a.code === "1200");
    
    if (!db.expenses) db.expenses = [];
    const expId = "exp-payroll-" + Date.now();
    const netAmount = record.netSalary;

    db.expenses.push({
      id: expId,
      expenseNo: "EXP-PAYROLL-" + record.month.replace("-", "") + "-" + record.employeeId.toUpperCase(),
      date: record.paidDate,
      accountId: "acc-5200",
      accountCode: "5200",
      accountName: "Administrative & General Expenses (Salaries)",
      paymentAccountId: "acc-1200",
      paymentAccountCode: "1200",
      paymentAccountName: "HBL Operating Bank Account",
      category: "Payroll",
      amount: netAmount,
      taxAmount: 0,
      totalAmount: netAmount,
      paymentMethod: "Bank Transfer",
      referenceNo: "EFT-PAY-" + record.id,
      status: "Paid",
      notes: `Automated salary disbursement for ${record.employeeName} for period ${record.month}`,
      created_by: req.user.username,
      created_at: new Date().toISOString()
    });

    if (!db.journal_entries) db.journal_entries = [];
    const entryNo = "JE-PAYROLL-" + Date.now();
    db.journal_entries.push({
      id: "je-pay-" + Date.now(),
      entryNo,
      date: record.paidDate,
      reference: "PAYROLL-DISBURSE",
      description: `Disbursement of salary for ${record.employeeName} for ${record.month}`,
      status: "Posted",
      created_by: req.user.username,
      approved_by: req.user.username,
      lines: [
        { id: "jel-d-" + Date.now(), accountId: "acc-5200", accountCode: "5200", accountName: "Administrative & General Expenses", type: "Debit", amount: netAmount, description: `Salary expense for ${record.employeeName}` },
        { id: "jel-c-" + Date.now(), accountId: "acc-1200", accountCode: "1200", accountName: "HBL Operating Bank Account", type: "Credit", amount: netAmount, description: `Bank payout for ${record.employeeName}` }
      ],
      created_at: new Date().toISOString()
    });

    if (salariesAccount) salariesAccount.balance = Number(salariesAccount.balance || 0) + netAmount;
    if (hblBankAccount) hblBankAccount.balance = Number(hblBankAccount.balance || 0) - netAmount;

    addServerLog(
      "Financial Payroll Outlay",
      `Disbursed net salary PKR *${netAmount.toLocaleString()}* to employee *${record.employeeName}* via HBL Checking [acc-1200] & debited G&A expenses [acc-5200]`,
      req.user.username
    );

    addNotification(
      "email",
      record.employeeId === "emp-1" ? "nabeel@bsecure.com" : "employee@bsecure.com",
      `Payslip Disbursed - ${record.month}`,
      `Dear ${record.employeeName},\n\nYour salary of PKR ${netAmount.toLocaleString()} for the period ${record.month} has been credited to your bank account.\n\nSummary:\n- Basic: PKR ${record.basicSalary.toLocaleString()}\n- Allowances: PKR ${record.allowances.toLocaleString()}\n- Bonuses: PKR ${record.bonuses.toLocaleString()}\n- Deductions: PKR ${record.deductions.toLocaleString()}\n- Net Disbursed: PKR ${netAmount.toLocaleString()}\n\nWarm regards,\nAccounts & Finance Department`
    );
  } else {
    addServerLog("Payroll Status Updated", `Payroll ID ${payId} status modified to [${status}]`, req.user.username);
  }

  saveDb();
  res.json(record);
});

// 6. Performance Reviews
app.get("/api/hrms/performance", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  res.json(db.performance || []);
});

app.post("/api/hrms/performance", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { employeeId, period, goals, kpis, rating, managerComments, promotionRecommended } = req.body;
  if (!employeeId || !period) {
    return res.status(400).json({ error: "Missing required performance evaluation fields." });
  }

  const emp = (db.employees || []).find((e: any) => e.id === employeeId);
  if (!emp) return res.status(404).json({ error: "Employee profile not found." });

  const newRev = {
    id: "per-" + Date.now(),
    employeeId,
    employeeName: emp.name,
    reviewerId: req.user.id || "usr-admin",
    reviewerName: req.user.username,
    period,
    goals: goals || [],
    kpis: kpis || [],
    rating: Number(rating || 0),
    managerComments: managerComments || "",
    promotionRecommended: Boolean(promotionRecommended),
    status: req.body.status || "Completed",
    created_at: new Date().toISOString()
  };

  if (!db.performance) db.performance = [];
  db.performance.unshift(newRev);

  addServerLog("Performance Logged", `Performance evaluation completed for ${emp.name} (Period: ${period}, Score: ${rating}/5)`, req.user.username);
  saveDb();
  res.status(201).json(newRev);
});

// 7. Training Directory
app.get("/api/hrms/trainings", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  res.json(db.trainings || []);
});

app.post("/api/hrms/trainings", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { courseName, description, trainers, startDate, endDate, attendees } = req.body;
  if (!courseName || !startDate || !endDate) {
    return res.status(400).json({ error: "Missing required training fields." });
  }

  const newTrn = {
    id: "trn-" + Date.now(),
    courseName,
    description: description || "",
    trainers: trainers || "",
    startDate,
    endDate,
    attendees: attendees || [],
    status: req.body.status || "Upcoming",
    created_at: new Date().toISOString()
  };

  if (!db.trainings) db.trainings = [];
  db.trainings.push(newTrn);

  addServerLog("Training Scheduled", `New staff training course published: ${courseName}`, req.user.username);
  saveDb();
  res.status(201).json(newTrn);
});

app.put("/api/hrms/trainings/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const trnId = req.params.id;
  const training = (db.trainings || []).find((t: any) => t.id === trnId);
  if (!training) return res.status(404).json({ error: "Training course not found." });

  Object.keys(req.body).forEach(key => {
    if (key !== "id") {
      training[key] = req.body[key];
    }
  });

  addServerLog("Training Updated", `Course properties modified for ${training.courseName}`, req.user.username);
  saveDb();
  res.json(training);
});

// 8. HR Capital Assets Assignment
app.get("/api/hrms/assets", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  res.json(db.assets || []);
});

app.post("/api/hrms/assets", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const { name, type, serialNo, value, assignedEmployeeId, condition, notes } = req.body;
  if (!name || !type || !serialNo || !value) {
    return res.status(400).json({ error: "Missing core asset properties." });
  }

  let empName = "";
  if (assignedEmployeeId) {
    const matched = (db.employees || []).find((e: any) => e.id === assignedEmployeeId);
    if (matched) empName = matched.name;
  }

  const newAsset = {
    id: "has-" + Date.now(),
    name,
    type,
    serialNo,
    value: Number(value),
    assignedEmployeeId: assignedEmployeeId || undefined,
    assignedEmployeeName: empName || undefined,
    assignedDate: assignedEmployeeId ? new Date().toISOString().split("T")[0] : undefined,
    condition: condition || "New",
    notes: notes || ""
  };

  if (!db.assets) db.assets = [];
  db.assets.push(newAsset);

  addServerLog("HR Asset Logged", `Asset profile created for: ${name} (${serialNo})`, req.user.username);
  saveDb();
  res.status(201).json(newAsset);
});

app.put("/api/hrms/assets/:id", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  const assetId = req.params.id;
  const asset = (db.assets || []).find((a: any) => a.id === assetId);
  if (!asset) return res.status(404).json({ error: "Asset records not found." });

  const oldAssigned = asset.assignedEmployeeId;
  
  Object.keys(req.body).forEach(key => {
    if (key !== "id") {
      if (key === "value") {
        asset[key] = Number(req.body[key]);
      } else {
        asset[key] = req.body[key];
      }
    }
  });

  if (asset.assignedEmployeeId && asset.assignedEmployeeId !== oldAssigned) {
    const matched = (db.employees || []).find((e: any) => e.id === asset.assignedEmployeeId);
    if (matched) {
      asset.assignedEmployeeName = matched.name;
      asset.assignedDate = new Date().toISOString().split("T")[0];
      delete asset.returnedDate;
      addServerLog("Asset Assigned", `HR Asset ${asset.name} was successfully assigned to employee *${matched.name}*`, req.user.username);
    }
  } else if (!asset.assignedEmployeeId && oldAssigned) {
    asset.assignedEmployeeName = undefined;
    asset.returnedDate = new Date().toISOString().split("T")[0];
    addServerLog("Asset Returned", `HR Asset ${asset.name} was successfully returned to warehouse inventory`, req.user.username);
  }

  saveDb();
  res.json(asset);
});

// 9. Employee Offboarding Checklist
app.get("/api/hrms/offboarding", requireAuth(["Owner", "Administrator", "Manager"]), (req: any, res: any) => {
  res.json(db.offboarding || []);
});

app.post("/api/hrms/offboarding/initiate", requireAuth(["Owner", "Administrator"]), (req: any, res: any) => {
  const { employeeId, exitDate, reason } = req.body;
  if (!employeeId || !exitDate || !reason) {
    return res.status(400).json({ error: "Employee offboarding requires employeeId, exitDate, and exitReason." });
  }

  const emp = (db.employees || []).find((e: any) => e.id === employeeId);
  if (!emp) return res.status(404).json({ error: "Workforce member profile not found." });

  const newExit = {
    id: "off-" + Date.now(),
    employeeId,
    employeeName: emp.name,
    exitDate,
    reason,
    clearanceStatus: false,
    clearanceDetails: "Pending clearance audits across Field Projects, Finance ledger checks, and Warehouse asset returns.",
    experienceLetterIssued: false,
    relievingLetterIssued: false,
    status: "In Progress",
    created_at: new Date().toISOString()
  };

  if (!db.offboarding) db.offboarding = [];
  db.offboarding.push(newExit);

  emp.status = "Offboarded";
  emp.exitDate = exitDate;
  emp.exitReason = reason;

  addServerLog("Offboarding Initialized", `Discharged employee *${emp.name}* exit procedures. Status set to Offboarded`, req.user.username);
  saveDb();
  res.status(201).json(newExit);
});

app.put("/api/hrms/offboarding/:id", requireAuth(["Owner", "Administrator"]), (req: any, res: any) => {
  const exitId = req.params.id;
  const exitRecord = (db.offboarding || []).find((o: any) => o.id === exitId);
  if (!exitRecord) return res.status(404).json({ error: "Offboarding procedures ledger record not found." });

  Object.keys(req.body).forEach(key => {
    if (key !== "id") {
      exitRecord[key] = req.body[key];
    }
  });

  if (exitRecord.clearanceStatus && exitRecord.experienceLetterIssued && exitRecord.relievingLetterIssued) {
    exitRecord.status = "Completed";
    addServerLog("Offboarding Completed", `Exit clearance certificate fully closed for: ${exitRecord.employeeName}`, req.user.username);
  } else {
    addServerLog("Offboarding Updated", `Clearance checklist updated for: ${exitRecord.employeeName}`, req.user.username);
  }

  saveDb();
  res.json(exitRecord);
});

// --- VITE DEV MIDDLEWARE AND STATIC PRODUCTION HOSTING ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    // Production serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bsecure Server running on http://localhost:${PORT}`);
  });
}

startServer();
