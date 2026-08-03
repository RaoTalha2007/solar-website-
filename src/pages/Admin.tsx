import React, { useState, useEffect } from "react";
import { 
  Product, SolarBundle, Lead, BrandSettings, AppUser, Quotation, Project 
} from "../types";
import { 
  LayoutDashboard, Contact, ClipboardList, FileText, Briefcase, Layers, 
  Cpu, LayoutTemplate, Menu, Globe, FolderOpen, ShieldAlert, Terminal, LogOut, Sparkles, Settings,
  Warehouse as WarehouseIcon, ShoppingCart, Receipt, BarChart3, Users, MessageSquare
} from "lucide-react";

// Security & Authentication Gate
import AdminLogin from "../components/admin/AdminLogin";

// Modular Operations Panels
import AdminOverview from "../components/admin/AdminOverview";
import AdminCRM from "../components/admin/AdminCRM";
import AdminLeads from "../components/admin/AdminLeads";
import AdminQuotations from "../components/admin/AdminQuotations";
import AdminProjects from "../components/admin/AdminProjects";
import AdminStore from "../components/admin/AdminStore";
import AdminPackages from "../components/admin/AdminPackages";
import AdminCms from "../components/admin/AdminCms";
import AdminNavbar from "../components/admin/AdminNavbar";
import AdminFooter from "../components/admin/AdminFooter";
import AdminIntegrations from "../components/admin/AdminIntegrations";
import AdminMedia from "../components/admin/AdminMedia";
import AdminUsers from "../components/admin/AdminUsers";
import AdminLogs from "../components/admin/AdminLogs";
import AdminWarehouses from "../components/admin/AdminWarehouses";
import AdminProcurement from "../components/admin/AdminProcurement";
import AdminFinance from "../components/admin/AdminFinance";
import AdminAnalytics from "../components/admin/AdminAnalytics";
import AdminReports from "../components/admin/AdminReports";
import AdminHRMS from "../components/admin/AdminHRMS";
import AdminCommunication from "../components/admin/AdminCommunication";
import AdminDiagnostics from "../components/admin/AdminDiagnostics";

// Persistence Engine Sync Hooks
import { 
  dbGetQuotations, dbSaveQuotation, dbDeleteQuotation,
  dbGetProjects, dbSaveProject,
  dbGetLeads, dbSaveLead, dbDeleteLead, dbUpdateLeadSLA,
  addAuditLog
} from "../lib/supabase";

interface AdminProps {
  products: Product[];
  bundles: SolarBundle[];
  leads: Lead[];
  brandSettings: BrandSettings;
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onBulkDeleteProducts: (ids: string[]) => Promise<boolean>;
  onBulkImportProducts: (products: Partial<Product>[]) => Promise<{ success: boolean; importedCount: number; updatedCount: number }>;
  onUpdateBundlePrice: (id: string, price: number, laborCost: number) => void;
  onUpdateLeadSLA: (id: string, field: "slaCallStatus" | "slaSiteVisitStatus", value: string) => void;
  onUpdateBrandSettings: (settings: BrandSettings) => void;
  onReloadCMS?: () => void;
}

export default function Admin({
  products = [],
  bundles = [],
  leads: propsLeads = [],
  brandSettings,
  onAddProduct,
  onDeleteProduct,
  onBulkDeleteProducts,
  onBulkImportProducts,
  onUpdateBundlePrice,
  onUpdateLeadSLA,
  onUpdateBrandSettings,
  onReloadCMS
}: AdminProps) {
  
  // Current authenticated operator
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    if (typeof window === "undefined") return null;
    const cached = localStorage.getItem("bsec_current_user");
    return cached ? JSON.parse(cached) : null;
  });

  // Local state replicas for dynamic operations inside child panels
  const [localLeads, setLocalLeads] = useState<Lead[]>(propsLeads || []);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  // Tab State
  const [activeTab, setActiveTab] = useState<string>("overview");

  // Auth Expiration & Active Validation Effect
  useEffect(() => {
    const handleAuthExpired = () => {
      localStorage.removeItem("bsec_token");
      localStorage.removeItem("bsec_current_user");
      setCurrentUser(null);
    };

    window.addEventListener("bsec_auth_expired", handleAuthExpired);

    const checkSessionOnServer = async () => {
      if (currentUser) {
        try {
          const res = await fetch("/api/auth/session", {
            headers: {
              "Authorization": `Bearer ${localStorage.getItem("bsec_token")}`
            }
          });
          if (!res.ok) {
            handleAuthExpired();
          }
        } catch {
          // Keep local if offline, but secure verification fallback
          handleAuthExpired();
        }
      }
    };

    checkSessionOnServer();

    return () => {
      window.removeEventListener("bsec_auth_expired", handleAuthExpired);
    };
  }, [currentUser]);

  // Handle double-linkage usage navigation from media inspector
  useEffect(() => {
    const handleUsageNavigation = (e: Event) => {
      const customEvent = e as CustomEvent<{ tab: string; subTab: string; label: string }>;
      if (customEvent.detail && customEvent.detail.tab) {
        setActiveTab(customEvent.detail.tab);
        // Show operator status bar notification
        const banner = document.createElement("div");
        banner.className = "fixed bottom-4 right-4 bg-brand-navy border-2 border-brand-orange text-white p-3 shadow-xl z-50 text-xs font-bold font-mono animate-bounce flex items-center gap-2 rounded";
        banner.innerHTML = `<span class="text-brand-orange">● DETECTED NAVIGATION</span> Routing to ${customEvent.detail.tab.toUpperCase()} to configure asset context!`;
        document.body.appendChild(banner);
        setTimeout(() => banner.remove(), 4000);
      }
    };

    window.addEventListener("bsec_navigate_tab", handleUsageNavigation);
    return () => {
      window.removeEventListener("bsec_navigate_tab", handleUsageNavigation);
    };
  }, []);

  // Sync state on mount and when props update
  useEffect(() => {
    if (!currentUser) {
      setLocalLeads(propsLeads);
    }
  }, [propsLeads, currentUser]);

  useEffect(() => {
    const fetchAdminStates = async () => {
      try {
        const fetchedQuotes = await dbGetQuotations();
        const fetchedProjects = await dbGetProjects();
        const fetchedLeads = await dbGetLeads();
        setQuotations(fetchedQuotes);
        setProjects(fetchedProjects);
        setLocalLeads(fetchedLeads);
      } catch (err: any) {
        const errMsg = err?.message || String(err);
        const isAuthError = errMsg.toLowerCase().includes("session") || 
                            errMsg.toLowerCase().includes("token") || 
                            errMsg.toLowerCase().includes("auth");
        if (isAuthError) {
          console.warn("Error synchronizing administrative datasets (session/auth check in progress):", err);
        } else {
          console.error("Error synchronizing administrative datasets:", err);
        }
      }
    };
    if (currentUser) {
      fetchAdminStates();
    }
  }, [currentUser]);

  // Auth logout
  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("bsec_token")}`
        }
      });
    } catch (e) {
      console.warn("Server logout error:", e);
    }
    localStorage.removeItem("bsec_token");
    localStorage.removeItem("bsec_current_user");
    setCurrentUser(null);
  };

  const handleLoginSuccess = (user: AppUser) => {
    localStorage.setItem("bsec_current_user", JSON.stringify(user));
    setCurrentUser(user);
  };

  // State handlers to bubble up modifications locally
  const handleUpdateFullLead = async (lead: Lead) => {
    try {
      const saved = await dbSaveLead(lead);
      setLocalLeads(prev => prev.map(l => l.id === lead.id ? saved : l));
      addAuditLog("Lead Modified", `Lead profile updated manually for: ${lead.name}`, currentUser?.username);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteLead = async (id: string) => {
    try {
      const success = await dbDeleteLead(id);
      if (success) {
        setLocalLeads(prev => prev.filter(l => l.id !== id));
        addAuditLog("Lead Deleted", `CRM lead record purged. ID: ${id}`, currentUser?.username);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleConvertToQuotation = async (lead: Lead) => {
    // Select matched bundle matching client inquiry
    const matchedBundle = bundles.find(b => b.id === lead.packageId) || bundles[0];
    const generatedNo = lead.quotationNo || `BSEC-${Math.floor(Math.random() * 899 + 101)}`;

    const newQuote: Quotation = {
      id: `q-${Date.now()}`,
      quotationNo: generatedNo,
      leadId: lead.id,
      customerName: lead.name,
      customerEmail: lead.email || "",
      customerPhone: lead.phone,
      customerAddress: lead.address,
      bundleId: matchedBundle.id,
      bundleName: matchedBundle.name,
      basePrice: matchedBundle.price,
      laborCost: matchedBundle.laborCost,
      transportationCost: matchedBundle.transportationCost || 12000,
      installationCost: matchedBundle.installationCost || 25000,
      discountAmount: matchedBundle.discount || 10000,
      totalPrice: (matchedBundle.price + matchedBundle.laborCost + (matchedBundle.transportationCost || 12000) + (matchedBundle.installationCost || 25000)) - (matchedBundle.discount || 10000),
      status: "Draft",
      items: matchedBundle.items,
      notes: "Quotation drafted automatically via CRM operator. Initial structural calculations complete.",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    try {
      const saved = await dbSaveQuotation(newQuote);
      setQuotations(prev => [saved, ...prev]);
      
      // Update lead state to Quoted
      const updatedLead = { ...lead, status: "Quoted" as any };
      const savedLead = await dbSaveLead(updatedLead);
      setLocalLeads(prev => prev.map(l => l.id === lead.id ? savedLead : l));

      addAuditLog("Quotation Drafted", `Converted lead ${lead.name} to formal quotation ${generatedNo}`, currentUser?.username);
      setActiveTab("quotations"); // Slide to Quotation Desk
    } catch (e) {
      console.error("Error creating quotation:", e);
    }
  };

  const handleSaveQuotationLocal = async (quote: Quotation) => {
    try {
      const saved = await dbSaveQuotation(quote);
      setQuotations(prev => {
        const filtered = prev.filter(q => q.id !== quote.id);
        return [saved, ...filtered];
      });
      addAuditLog("Quotation Mutated", `Recalculated line items for quote: ${quote.quotationNo}`, currentUser?.username);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteQuotationLocal = async (id: string) => {
    try {
      const success = await dbDeleteQuotation(id);
      if (success) {
        setQuotations(prev => prev.filter(q => q.id !== id));
        addAuditLog("Quotation Purged", `Commercial offering deleted. ID: ${id}`, currentUser?.username);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateQuoteStatus = async (id: string, status: string) => {
    try {
      const target = quotations.find(q => q.id === id);
      if (target) {
        const updated = { ...target, status: status as any };
        const saved = await dbSaveQuotation(updated);
        setQuotations(prev => prev.map(q => q.id === id ? saved : q));
        addAuditLog("Quotation Status Updated", `Status updated to '${status}' for: ${target.quotationNo}`, currentUser?.username);
      }
    } catch (e) {
      console.error("Failed to update quotation status", e);
    }
  };

  const handleSaveProjectLocal = async (proj: Project) => {
    try {
      const saved = await dbSaveProject(proj);
      setProjects(prev => {
        const filtered = prev.filter(p => p.id !== proj.id);
        return [saved, ...filtered];
      });
      addAuditLog("Project Updated", `Dispatched project advances on client: ${proj.customerName}`, currentUser?.username);
    } catch (e) {
      console.error(e);
    }
  };

  // Gate Check
  if (!currentUser) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  }

  // RBAC dynamic filtering of allowed panel views
  const allowedTabs: { id: string; label: string; icon: React.ComponentType<any> }[] = [];
  
  const addTab = (id: string, label: string, icon: React.ComponentType<any>) => {
    allowedTabs.push({ id, label, icon });
  };

  // Define tabs based on role permissions
  const role = currentUser.role;

  if (role === "Owner" || role === "Administrator") {
    addTab("overview", "Overview Desk", LayoutDashboard);
    addTab("hrms", "Enterprise HRMS", Users);
    addTab("analytics", "Enterprise Analytics", BarChart3);
    addTab("reports", "Reports Hub", FileText);
    addTab("crm", "CRM Client Profile", Contact);
    addTab("leads", "CRM Leads Pipeline", ClipboardList);
    addTab("quotations", "Quotation Ledger", FileText);
    addTab("projects", "Field Projects", Briefcase);
    addTab("store", "Inventory Stock", Layers);
    addTab("warehouses", "Warehouses ERP", WarehouseIcon);
    addTab("procurement", "Procurement ERP", ShoppingCart);
    addTab("finance", "Finance & Ledgers", Receipt);
    addTab("packages", "Solar Bundles", Cpu);
    addTab("cms", "Headless CMS", LayoutTemplate);
    addTab("header", "Navbar Settings", Menu);
    addTab("footer", "Footer Contacts", Globe);
    addTab("integrations", "Integrations", Settings);
    addTab("communication", "Automation Hub", MessageSquare);
    addTab("media", "Media Manager", FolderOpen);
    
    if (role === "Owner") {
      addTab("users", "Operator RBAC", ShieldAlert);
      addTab("logs", "Audit Registry", Terminal);
      addTab("devops", "DevOps Console", Cpu);
    }
  } else if (role === "Manager") {
    addTab("overview", "Overview Desk", LayoutDashboard);
    addTab("hrms", "Enterprise HRMS", Users);
    addTab("analytics", "Enterprise Analytics", BarChart3);
    addTab("reports", "Reports Hub", FileText);
    addTab("crm", "CRM Client Profile", Contact);
    addTab("leads", "CRM Leads Pipeline", ClipboardList);
    addTab("quotations", "Quotation Ledger", FileText);
    addTab("projects", "Field Projects", Briefcase);
    addTab("store", "Inventory Stock", Layers);
    addTab("warehouses", "Warehouses ERP", WarehouseIcon);
    addTab("procurement", "Procurement ERP", ShoppingCart);
    addTab("finance", "Finance & Ledgers", Receipt);
    addTab("packages", "Solar Bundles", Cpu);
    addTab("communication", "Automation Hub", MessageSquare);
    addTab("media", "Media Manager", FolderOpen);
  } else if (role === "Sales Executive") {
    addTab("overview", "Overview Desk", LayoutDashboard);
    addTab("crm", "CRM Client Profile", Contact);
    addTab("leads", "CRM Leads Pipeline", ClipboardList);
    addTab("quotations", "Quotation Ledger", FileText);
    addTab("projects", "Field Projects", Briefcase);
  } else if (role === "Content Editor") {
    addTab("cms", "Headless CMS", LayoutTemplate);
    addTab("header", "Navbar Settings", Menu);
    addTab("footer", "Footer Contacts", Globe);
    addTab("media", "Media Manager", FolderOpen);
  } else if (role === "Support Staff") {
    addTab("overview", "Overview Desk", LayoutDashboard);
    addTab("projects", "Field Projects", Briefcase);
    addTab("media", "Media Manager", FolderOpen);
  } else if (role === "Warehouse") {
    addTab("overview", "Overview Desk", LayoutDashboard);
    addTab("store", "Inventory Stock", Layers);
    addTab("warehouses", "Warehouses ERP", WarehouseIcon);
    addTab("procurement", "Procurement ERP", ShoppingCart);
    addTab("media", "Media Manager", FolderOpen);
  } else if (role === "Accounts") {
    addTab("overview", "Overview Desk", LayoutDashboard);
    addTab("hrms", "Enterprise HRMS", Users);
    addTab("analytics", "Enterprise Analytics", BarChart3);
    addTab("reports", "Reports Hub", FileText);
    addTab("store", "Inventory Stock", Layers);
    addTab("warehouses", "Warehouses ERP", WarehouseIcon);
    addTab("procurement", "Procurement ERP", ShoppingCart);
    addTab("quotations", "Quotation Ledger", FileText);
    addTab("finance", "Finance & Ledgers", Receipt);
  }

  // Ensure active tab is within permitted role views, fallback to first allowed tab if invalid
  const isCurrentTabAllowed = allowedTabs.some(t => t.id === activeTab);
  const selectedActiveTab = isCurrentTabAllowed ? activeTab : (allowedTabs[0]?.id || "overview");

  return (
    <div className="bg-[#f8fafc] min-h-screen text-left flex flex-col lg:flex-row font-sans">
      
      {/* LEFT NAVIGATION SYSTEM */}
      <aside className="w-full lg:w-64 bg-brand-navy text-white flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-brand-navy/20">
        
        {/* User Identity Box */}
        <div className="p-6 border-b border-slate-800 space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-orange text-white font-black text-sm flex items-center justify-center uppercase shadow-md">
              {currentUser.username.slice(0, 2)}
            </div>
            <div>
              <span className="text-xs text-slate-400 font-mono block uppercase">Active Operator</span>
              <h4 className="font-bold text-sm tracking-tight text-white uppercase">{currentUser.username}</h4>
            </div>
          </div>
          
          <div className="flex justify-between items-center bg-slate-900 px-3 py-1.5 rounded border border-slate-800 text-[10px] font-mono font-black text-brand-orange uppercase">
            <span>ROLE: {currentUser.role}</span>
          </div>
        </div>

        {/* Allowed Dynamic Operations list */}
        <nav className="flex-1 py-4 space-y-0.5 overflow-y-auto max-h-[60vh] lg:max-h-none">
          {allowedTabs.map((tab) => {
            const Icon = tab.icon;
            const isTabActive = selectedActiveTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full px-6 py-2.5 text-xs text-left transition-all flex items-center justify-between cursor-pointer font-bold uppercase tracking-wider ${
                  isTabActive 
                    ? "bg-brand-orange text-white border-r-4 border-white font-black" 
                    : "text-slate-300 hover:bg-[#1a283b] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </span>
                {tab.id === "leads" && localLeads.length > 0 && (
                  <span className="bg-rose-500 text-[9px] text-white font-bold px-1.5 py-0.5 rounded-full">
                    {localLeads.filter(l => l.slaCallStatus !== "Contacted").length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Global Footer Controls */}
        <div className="p-4 border-t border-slate-800 bg-[#0c1421] space-y-3">
          <div className="text-[10px] text-slate-400 leading-relaxed font-mono">
            <span className="text-white font-bold block">FEDERAL COMMAND HUB:</span>
            PORT: 3000 | PK-KHI-OPS
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full py-2 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800 text-rose-300 text-xs font-bold uppercase rounded flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Terminate Session
          </button>
        </div>

      </aside>

      {/* RIGHT OPERATIONS BOARD AREA */}
      <main className="flex-1 p-6 space-y-6 overflow-x-hidden">
        
        {/* Workspace Title Ribbon */}
        <div className="bg-white border-2 border-brand-navy p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
          <div>
            <h1 className="text-xl md:text-2xl font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-orange animate-pulse" />
              Bsecure Operations Workspace
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-1">
              Federal Green Energy Operations Dashboard • Security Clearance Level: PRO-OPERATOR ({currentUser.role})
            </p>
          </div>
          <div className="text-[10px] font-mono bg-slate-100 border text-slate-600 px-3 py-1 rounded">
            LATEST ACCORD: {new Date().toLocaleDateString("en-PK")}
          </div>
        </div>

        {/* WORKSPACE ELEMENT SWITCHER */}
        <div className="space-y-6">
          {selectedActiveTab === "overview" && (
            <AdminOverview 
              leads={localLeads} 
              products={products} 
              bundles={bundles} 
              quotations={quotations} 
              projects={projects} 
              setTab={setActiveTab}
            />
          )}

          {selectedActiveTab === "crm" && (
            <AdminCRM 
              leads={localLeads} 
              projects={projects} 
              quotations={quotations} 
            />
          )}

          {selectedActiveTab === "leads" && (
            <AdminLeads 
              leads={localLeads} 
              onUpdateLeadSLA={onUpdateLeadSLA}
              onUpdateFullLead={handleUpdateFullLead}
              onDeleteLead={handleDeleteLead}
              onConvertToQuotation={handleConvertToQuotation}
            />
          )}

          {selectedActiveTab === "quotations" && (
            <AdminQuotations 
              leads={localLeads} 
              products={products} 
              quotations={quotations}
              onAddQuotation={handleSaveQuotationLocal}
              onUpdateQuoteStatus={handleUpdateQuoteStatus}
              onDeleteQuotation={handleDeleteQuotationLocal}
            />
          )}

          {selectedActiveTab === "projects" && (
            <AdminProjects 
              projects={projects} 
              leads={localLeads}
              onUpdateProjectStage={async (id, stage) => {
                const target = projects.find(p => p.id === id);
                if (target) {
                  await handleSaveProjectLocal({ ...target, stage });
                }
              }}
              onUpdateFullProject={handleSaveProjectLocal}
            />
          )}

          {selectedActiveTab === "store" && (
            <AdminStore 
              products={products} 
              onAddProduct={onAddProduct} 
              onDeleteProduct={onDeleteProduct} 
              onBulkDeleteProducts={onBulkDeleteProducts}
              onBulkImportProducts={onBulkImportProducts}
            />
          )}

          {selectedActiveTab === "warehouses" && (
            <AdminWarehouses />
          )}

          {selectedActiveTab === "procurement" && (
            <AdminProcurement />
          )}

          {selectedActiveTab === "finance" && (
            <AdminFinance />
          )}

          {selectedActiveTab === "packages" && (
            <AdminPackages 
              bundles={bundles} 
              products={products}
              onUpdateBundlePrice={onUpdateBundlePrice} 
            />
          )}

          {selectedActiveTab === "cms" && (
            <AdminCms onSave={onReloadCMS} />
          )}

          {selectedActiveTab === "header" && (
            <AdminNavbar onSave={onReloadCMS} />
          )}

          {selectedActiveTab === "footer" && (
            <AdminFooter onSave={onReloadCMS} />
          )}

          {selectedActiveTab === "integrations" && (
            <AdminIntegrations onSave={onReloadCMS} />
          )}

          {selectedActiveTab === "media" && (
            <AdminMedia />
          )}

          {selectedActiveTab === "users" && (
            <AdminUsers />
          )}

          {selectedActiveTab === "logs" && (
            <AdminLogs />
          )}

          {selectedActiveTab === "devops" && (
            <AdminDiagnostics />
          )}

          {selectedActiveTab === "communication" && (
            <AdminCommunication />
          )}

          {selectedActiveTab === "hrms" && (
            <AdminHRMS />
          )}

          {selectedActiveTab === "analytics" && (
            <AdminAnalytics />
          )}

          {selectedActiveTab === "reports" && (
            <AdminReports />
          )}
        </div>

      </main>

    </div>
  );
}
