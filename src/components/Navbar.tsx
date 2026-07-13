import React from "react";
import { Menu, X, Settings, PhoneCall } from "lucide-react";
import { BrandSettings, WebsiteSettings, NavbarItem } from "../types";

interface NavbarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  brandSettings: BrandSettings;
  websiteSettings: WebsiteSettings | null;
  navbarItems: NavbarItem[];
  onRequestQuote: () => void;
}

export default function Navbar({ 
  currentTab, 
  setTab, 
  brandSettings, 
  websiteSettings, 
  navbarItems, 
  onRequestQuote 
}: NavbarProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  // Use dynamic navItems if available, otherwise use default fallback list
  const navItems = navbarItems && navbarItems.length > 0 
    ? navbarItems.map(item => ({ id: item.targetTab, label: item.label }))
    : [
        { id: "home", label: "Home" },
        { id: "shop", label: "Shop" },
        { id: "packages", label: "Solar Packages" },
        { id: "contact", label: "Contact Us" }
      ];

  const handleNavClick = (targetTab: string) => {
    setIsOpen(false);
    
    // Check if it's one of the primary full page tabs
    if (targetTab === "shop" || targetTab === "packages" || targetTab === "admin") {
      setTab(targetTab);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      // Homepage section target (e.g. home, about, services, projects, faqs, contact)
      setTab("home");
      setTimeout(() => {
        let sectionId = targetTab;
        if (targetTab === "home") {
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (targetTab === "contact") sectionId = "contact-section";
        else if (targetTab === "about") sectionId = "about-section";
        else if (targetTab === "services") sectionId = "services-section";
        else if (targetTab === "projects") sectionId = "projects-section";
        else if (targetTab === "faqs") sectionId = "faqs-section";
        else if (targetTab === "gallery") sectionId = "gallery-section";
        else if (targetTab === "blog") sectionId = "blog-section";

        const section = document.getElementById(sectionId);
        if (section) {
          section.scrollIntoView({ behavior: "smooth" });
        }
      }, 150);
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-brand-navy shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 sm:h-20">
          {/* Logo & Brand Identity */}
          <div className="flex items-center">
            <button 
              onClick={() => handleNavClick("home")}
              className="flex items-center gap-3 group focus:outline-none cursor-pointer"
            >
              {brandSettings.logoUrl ? (
                <img 
                  src={brandSettings.logoUrl} 
                  alt={brandSettings.logoName} 
                  className="h-10 sm:h-12 w-auto max-w-[180px] object-contain transition-transform group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-brand-orange flex items-center justify-center font-bold text-white rounded shadow-sm transition-transform group-hover:scale-105">B</div>
                  <span className="font-black text-base sm:text-lg tracking-tight uppercase text-brand-navy">
                    {brandSettings.logoName || "Bsecure"} <span className="text-brand-orange">Engineering</span>
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              // Highlight selected tab logic
              const isSelected = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    isSelected
                      ? "text-brand-orange bg-orange-50/50"
                      : "text-brand-navy hover:text-brand-orange hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* CTA Actions */}
          <div className="hidden md:flex items-center gap-4">
            <button
              onClick={() => setTab("admin")}
              className={`p-2.5 text-slate-500 hover:text-brand-orange hover:bg-slate-50 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider border border-transparent hover:border-slate-100 ${
                currentTab === "admin" ? "text-brand-orange bg-orange-50/50" : ""
              }`}
              title="Admin Panel"
            >
              <Settings className="w-4 h-4 animate-spin-slow text-brand-orange" />
              <span className="hidden lg:inline">Admin Panel</span>
            </button>
            
            <button
              onClick={onRequestQuote}
              className="bg-brand-orange hover:bg-brand-orange-hover text-white px-6 py-2.5 rounded font-bold uppercase text-xs tracking-wider hover:bg-[#e67e00] transition-colors shadow-lg cursor-pointer flex items-center gap-2 active:scale-95"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Get a Quote
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center md:hidden gap-2">
            <button
              onClick={() => setTab("admin")}
              className="p-2 text-slate-500 hover:text-brand-orange hover:bg-slate-100 rounded-md"
              title="Admin Panel"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 text-brand-navy hover:text-brand-orange hover:bg-slate-100 rounded-md focus:outline-none"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white shadow-lg">
          <div className="px-2 pt-2 pb-4 space-y-1 sm:px-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`block w-full text-left px-4 py-3 rounded-md text-base font-medium transition-colors ${
                  currentTab === item.id
                    ? "bg-orange-50 text-brand-orange font-bold"
                    : "text-brand-navy hover:bg-slate-50 hover:text-brand-orange"
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-4 px-4">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onRequestQuote();
                }}
                className="w-full py-3 bg-brand-orange text-white font-bold rounded-md text-center block shadow hover:bg-brand-orange-hover transition-colors"
              >
                Get a Quote
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
