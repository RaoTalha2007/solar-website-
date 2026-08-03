import React, { useState, useEffect } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import LeadModal from "./components/LeadModal";
import QuotationLedger from "./components/QuotationLedger";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Packages from "./pages/Packages";
import Admin from "./pages/Admin";
import CustomerPortal from "./pages/CustomerPortal";
import { Product, SolarBundle, Lead, BrandSettings, WebsiteSettings, HeroSection, NavbarItem } from "./types";
import { 
  dbGetProducts, 
  dbSaveProduct, 
  dbDeleteProduct, 
  dbBulkDeleteProducts,
  dbBulkImportProducts,
  dbGetBundles, 
  dbSaveBundle, 
  dbGetLeads, 
  dbSaveLead, 
  dbUpdateLeadSLA, 
  dbGetBrandSettings, 
  dbSaveBrandSettings,
  dbGetWebsiteSettings,
  dbGetHeroSection,
  dbGetNavbarItems,
  dbGetServices,
  dbGetTestimonials,
  dbGetFAQs,
  dbGetPartners,
  dbGetCMSProjects
} from "./lib/supabase";

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>("home");

  // Router listener to enable native URL access to different pages
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      if (path === "/admin/login") {
        setCurrentTab("admin");
      } else if (path === "/customer" || path.startsWith("/customer/")) {
        setCurrentTab("customer");
      } else if (path === "/shop") {
        setCurrentTab("shop");
      } else if (path === "/packages") {
        setCurrentTab("packages");
      } else {
        setCurrentTab("home");
      }
    };

    handleLocationChange();
    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  const handleSetTab = (tab: string) => {
    setCurrentTab(tab);
    setActiveQuotation(null);
    const targetPath = tab === "admin" ? "/admin/login" : tab === "customer" ? "/customer" : tab === "home" ? "/" : `/${tab}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, "", targetPath);
    }
  };

  // Core Global States
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<SolarBundle[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [brandSettings, setBrandSettings] = useState<BrandSettings>({
    logoUrl: "",
    logoName: "Bsecure Logo",
    heroBgUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80",
    heroBgName: "Beautiful Solar Farm Background"
  });

  // Headless CMS States
  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings | null>(null);
  const [heroSection, setHeroSection] = useState<HeroSection | null>(null);
  const [navbarItems, setNavbarItems] = useState<NavbarItem[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [cmsProjects, setCmsProjects] = useState<any[]>([]);

  // Modal & Quotation view overlays
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [selectedBundle, setSelectedBundle] = useState<SolarBundle | null>(null);
  const [activeQuotation, setActiveQuotation] = useState<{ lead: Lead; bundle: SolarBundle } | null>(null);

  // Load All dynamic databases (State Synchronization Callback)
  const loadAllData = async () => {
    try {
      const fetchedProducts = await dbGetProducts();
      const fetchedBundles = await dbGetBundles();
      const fetchedBrand = await dbGetBrandSettings();
      
      const fetchedSettings = await dbGetWebsiteSettings();
      const fetchedHero = await dbGetHeroSection();
      const fetchedNavbar = await dbGetNavbarItems();
      const fetchedServices = await dbGetServices();
      const fetchedTestimonials = await dbGetTestimonials();
      const fetchedFaqs = await dbGetFAQs();
      const fetchedPartners = await dbGetPartners();
      const fetchedCmsProjects = await dbGetCMSProjects();

      setProducts(fetchedProducts);
      setBundles(fetchedBundles);
      setBrandSettings(fetchedBrand);

      setWebsiteSettings(fetchedSettings);
      setHeroSection(fetchedHero);
      setNavbarItems(fetchedNavbar);
      setServices(fetchedServices);
      setTestimonials(fetchedTestimonials);
      setFaqs(fetchedFaqs);
      setPartners(fetchedPartners);
      setCmsProjects(fetchedCmsProjects);
    } catch (err) {
      console.error("Failed to fetch initial application state:", err);
    }
  };

  // Load Initial Data on Mount (Stable, single lifecycle trigger)
  useEffect(() => {
    loadAllData();
  }, []);

  // Handler: Add inventory product
  const handleAddProduct = async (product: Product) => {
    try {
      const saved = await dbSaveProduct(product);
      setProducts(prev => {
        const filtered = prev.filter(p => p.id !== product.id);
        return [...filtered, saved];
      });
    } catch (e) {
      console.error("Error adding product:", e);
    }
  };

  // Handler: Delete inventory product
  const handleDeleteProduct = async (id: string) => {
    try {
      const success = await dbDeleteProduct(id);
      if (success) {
        setProducts(prev => prev.filter(p => p.id !== id));
      }
    } catch (e) {
      console.error("Error deleting product:", e);
    }
  };

  // Handler: Bulk Delete inventory products
  const handleBulkDeleteProducts = async (ids: string[]) => {
    try {
      const success = await dbBulkDeleteProducts(ids);
      if (success) {
        setProducts(prev => prev.filter(p => !ids.includes(p.id)));
      }
      return success;
    } catch (e) {
      console.error("Error in bulk delete:", e);
      return false;
    }
  };

  // Handler: Bulk Import products
  const handleBulkImportProducts = async (importList: Partial<Product>[]) => {
    try {
      const result = await dbBulkImportProducts(importList);
      if (result.success) {
        const fetched = await dbGetProducts();
        setProducts(fetched);
      }
      return result;
    } catch (e) {
      console.error("Error in bulk import:", e);
      return { success: false, importedCount: 0, updatedCount: 0 };
    }
  };

  // Handler: Update standard package tier flat rates
  const handleUpdateBundlePrice = async (id: string, price: number, laborCost: number) => {
    try {
      const target = bundles.find(b => b.id === id);
      if (target) {
        const updatedBundle = { ...target, price, laborCost };
        const saved = await dbSaveBundle(updatedBundle);
        setBundles(prev => prev.map(b => b.id === id ? saved : b));
      }
    } catch (e) {
      console.error("Error updating bundle:", e);
    }
  };

  // Handler: Update corporate response SLAs on customer lead
  const handleUpdateLeadSLA = async (
    id: string, 
    field: "slaCallStatus" | "slaSiteVisitStatus", 
    value: string
  ) => {
    try {
      const success = await dbUpdateLeadSLA(id, field, value);
      if (success) {
        setLeads(prev => prev.map(l => l.id === id ? { ...l, [field]: value } : l));
      }
    } catch (e) {
      console.error("Error updating lead SLA:", e);
    }
  };

  // Handler: Update Brand Assets
  const handleUpdateBrandSettings = async (settings: BrandSettings) => {
    try {
      const saved = await dbSaveBrandSettings(settings);
      setBrandSettings(saved);
    } catch (e) {
      console.error("Error saving brand settings:", e);
    }
  };

  // Trigger quote modal from Navbar, home widgets, or shop items
  const handleRequestQuoteGeneric = (componentInquiryName?: string) => {
    // Select default 3kW package as sizing baseline if triggered generic
    const defaultBundle = bundles.find(b => b.id === "3kw") || null;
    setSelectedBundle(defaultBundle);
    setIsQuoteModalOpen(true);
  };

  const handleRequestQuoteSpecificBundle = (bundle: SolarBundle) => {
    setSelectedBundle(bundle);
    setIsQuoteModalOpen(true);
  };

  // Handler: Form Submission to database & Instant Quotation PDF screen render
  const handleLeadFormSubmit = async (formData: {
    name: string;
    email: string;
    phone: string;
    address: string;
    monthlyBill: number;
    city: string;
    propertyType: string;
    electricalConfig: string;
    roofType: string;
    roofSize: string;
    connectedLoad: number;
    appliances: { name: string; quantity: number; load: number }[];
    attachments: { name: string; url: string; type: string }[];
    customerNotes?: string;
  }) => {
    const token = "BSEC-" + Math.floor(Math.random() * 899 + 101);
    const activeBundle = selectedBundle || bundles.find(b => b.id === "3kw")!;

    const newLead: Lead = {
      id: "lead-" + Date.now(),
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      monthlyBill: formData.monthlyBill,
      packageId: activeBundle.id,
      packageName: activeBundle.name,
      timestamp: new Date().toISOString(),
      quotationNo: token,
      slaCallStatus: "Pending",
      slaSiteVisitStatus: "Pending",
      // Enterprise extensions
      city: formData.city,
      propertyType: formData.propertyType,
      electricalConfig: formData.electricalConfig,
      roofType: formData.roofType,
      roofSize: formData.roofSize,
      connectedLoad: formData.connectedLoad,
      appliances: formData.appliances,
      attachments: formData.attachments,
      customerNotes: formData.customerNotes,
      status: "New"
    };

    try {
      const savedLead = await dbSaveLead(newLead);
      setLeads(prev => [savedLead, ...prev]);
      setIsQuoteModalOpen(false);

      // Instantly load the cost estimation quotation ledger on screen viewport
      setActiveQuotation({
        lead: savedLead,
        bundle: activeBundle
      });
    } catch (e) {
      console.warn("Failed to complete full async save, displaying generated quotation locally:", e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Dynamic Navbar */}
      <Navbar 
        currentTab={currentTab} 
        setTab={handleSetTab} 
        brandSettings={brandSettings}
        websiteSettings={websiteSettings}
        navbarItems={navbarItems}
        onRequestQuote={() => handleRequestQuoteGeneric()}
      />

      {/* Main Body Layout */}
      <main className="flex-1">
        {activeQuotation ? (
          <QuotationLedger 
            lead={activeQuotation.lead} 
            bundle={activeQuotation.bundle} 
            onClose={() => setActiveQuotation(null)} 
          />
        ) : (
          <>
            {currentTab === "home" && (
              <Home 
                setTab={setCurrentTab} 
                brandSettings={brandSettings}
                heroSection={heroSection}
                services={services}
                testimonials={testimonials}
                faqs={faqs}
                partners={partners}
                cmsProjects={cmsProjects}
                websiteSettings={websiteSettings}
                bundles={bundles}
                onSelectBundle={(id) => {
                  const b = bundles.find(item => item.id === id);
                  if (b) handleRequestQuoteSpecificBundle(b);
                }}
              />
            )}
            
            {currentTab === "shop" && (
              <Shop 
                products={products} 
                onRequestQuote={handleRequestQuoteGeneric} 
              />
            )}
            
            {currentTab === "packages" && (
              <Packages 
                bundles={bundles} 
                onTriggerQuote={handleRequestQuoteSpecificBundle} 
              />
            )}

            {currentTab === "admin" && (
              <Admin 
                products={products}
                bundles={bundles}
                leads={leads}
                brandSettings={brandSettings}
                onAddProduct={handleAddProduct}
                onDeleteProduct={handleDeleteProduct}
                onBulkDeleteProducts={handleBulkDeleteProducts}
                onBulkImportProducts={handleBulkImportProducts}
                onUpdateBundlePrice={handleUpdateBundlePrice}
                onUpdateLeadSLA={handleUpdateLeadSLA}
                onUpdateBrandSettings={handleUpdateBrandSettings}
                onReloadCMS={loadAllData}
              />
            )}

            {currentTab === "customer" && (
              <CustomerPortal />
            )}
          </>
        )}
      </main>

      {/* Persistent Karachi Footprint Footer */}
      <Footer websiteSettings={websiteSettings} />

      {/* Automated Lead Capture Modal Form */}
      {selectedBundle && (
        <LeadModal 
          isOpen={isQuoteModalOpen} 
          onClose={() => setIsQuoteModalOpen(false)} 
          selectedPackageId={selectedBundle.id}
          selectedPackageName={selectedBundle.name}
          packagePrice={selectedBundle.price}
          onSubmit={handleLeadFormSubmit}
        />
      )}
    </div>
  );
}
