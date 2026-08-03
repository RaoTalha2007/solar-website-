import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, ArrowRight, Zap, ShieldCheck, PenTool, Image, 
  Award, HeartHandshake, ChevronDown, Check, Quote, Building2, MapPin, Mail, Clock
} from "lucide-react";
import { BrandSettings, SolarBundle, HeroSection, WebsiteSettings } from "../types";
import AISolarCalculator from "../components/AISolarCalculator";

interface HomeProps {
  setTab: (tab: string) => void;
  brandSettings: BrandSettings;
  heroSection: HeroSection | null;
  services: any[];
  testimonials: any[];
  faqs: any[];
  partners: any[];
  cmsProjects: any[];
  websiteSettings: WebsiteSettings | null;
  bundles: SolarBundle[];
  onSelectBundle: (id: string) => void;
}

export default function Home({ 
  setTab, 
  brandSettings, 
  heroSection, 
  services = [], 
  testimonials = [], 
  faqs = [], 
  partners = [], 
  cmsProjects = [], 
  websiteSettings, 
  bundles = [], 
  onSelectBundle 
}: HomeProps) {
  const [showCalculatorModal, setShowCalculatorModal] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  // Fallback defaults in case CMS hasn't loaded or is empty
  const heroHeading = heroSection?.heading || "Industrial Grade Solar Infrastructure for Karachi";
  const heroSubheading = heroSection?.subheading || "Bsecure Engineering equips homes and commercial buildings with smart hybrid systems, tier-1 panels, and lithium storage solutions. Backed by a strict 1-Hour Call Response & 24-Hour Site Survey SLA.";
  const heroBg = heroSection?.bgUrl || brandSettings.heroBgUrl || "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1600&auto=format&fit=crop&q=80";
  const primaryCta = heroSection?.primaryCtaText || "Calculate Sizing & Price";
  const secondaryCta = heroSection?.secondaryCtaText || "Browse Shop Inventory";

  const companyName = websiteSettings?.companyName || "Bsecure Engineering";
  const companySlogan = websiteSettings?.companySlogan || "Secure, Smart, Sustainable Renewable Energy Systems";

  // Helper to render service icons dynamically
  const renderServiceIcon = (iconName: string) => {
    switch (iconName?.toLowerCase()) {
      case "home":
        return <ShieldCheck className="w-6 h-6 text-brand-orange" />;
      case "building":
        return <Building2 className="w-6 h-6 text-brand-orange" />;
      case "cpu":
        return <Zap className="w-6 h-6 text-brand-orange" />;
      case "shieldcheck":
      default:
        return <Award className="w-6 h-6 text-brand-orange" />;
    }
  };

  return (
    <div className="relative bg-white font-sans text-left">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-white py-16 sm:py-24 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Hero Left Content */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 border border-orange-100 text-brand-orange text-xs font-bold rounded-full uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>Karachi's Premier Solar Engineering Firm</span>
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black font-display tracking-tight text-brand-navy leading-tight">
                {heroHeading}
              </h1>
              
              <p className="text-base sm:text-lg text-slate-500 leading-relaxed max-w-2xl">
                {heroSubheading}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <button
                  onClick={() => setShowCalculatorModal(true)}
                  className="px-8 py-4 bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold rounded-md shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <Zap className="w-4 h-4 fill-white text-white animate-bounce" />
                  {primaryCta}
                </button>

                <button
                  onClick={() => setTab("shop")}
                  className="px-8 py-4 bg-brand-navy hover:bg-slate-800 text-white text-sm font-bold rounded-md shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  {secondaryCta}
                  <ArrowRight className="w-4 h-4 text-brand-orange" />
                </button>
              </div>

              {/* Quick Trust Badges */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-100 max-w-lg text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-orange shrink-0" />
                  <span className="font-semibold text-brand-navy">1-Hr Call Back SLA</span>
                </div>
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-brand-orange shrink-0" />
                  <span className="font-semibold text-brand-navy">Tier-1 Hardware Only</span>
                </div>
                <div className="flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-brand-orange shrink-0" />
                  <span className="font-semibold text-brand-navy">Zero-Down Finance Aid</span>
                </div>
              </div>
            </div>

            {/* Hero Right Visual Column */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-video lg:aspect-square bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 shadow-xl group">
                <img
                  src={heroBg}
                  alt="Modern industrial solar installation"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-linear-to-t from-brand-navy/60 via-transparent to-transparent" />
                
                {/* On-Image Card */}
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-xs p-4 rounded-xl border border-slate-100 shadow flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      Active Campaign Assets
                    </span>
                    <span className="text-xs font-bold text-brand-navy">
                      {brandSettings.heroBgName || "Karachi Solar Footprint"}
                    </span>
                  </div>
                  <button
                    onClick={() => setTab("admin")}
                    className="p-1.5 bg-slate-100 hover:bg-brand-orange hover:text-white rounded text-slate-600 transition-colors cursor-pointer"
                    title="Customize Assets in Admin Settings"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. SERVICES SECTION */}
      <section id="services" className="py-16 sm:py-24 bg-slate-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="inline-block px-3 py-1 bg-orange-50 border border-orange-100 text-brand-orange text-xs font-bold rounded-full uppercase tracking-wider">
              Dynamic Services Directory
            </span>
            <h2 className="text-3xl font-black text-brand-navy font-display tracking-tight sm:text-4xl">
              Engineered to Surpass Karachi’s Grid Obstacles
            </h2>
            <div className="h-1 w-20 bg-brand-orange mx-auto rounded" />
            <p className="text-sm text-slate-500 leading-relaxed max-w-2xl mx-auto">
              We construct all mechanical structure components using thick-gauge hot-dipped galvanized stands engineered specifically to resist sea-breeze moisture corrosion.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {services && services.length > 0 ? (
              services.map((svc: any, idx: number) => (
                <div key={svc.id || idx} className="p-6 bg-white border border-slate-200 hover:border-brand-orange rounded-xl shadow-xs hover:shadow-md transition-all text-left space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="w-12 h-12 bg-orange-50 text-brand-orange rounded-lg flex items-center justify-center font-bold text-lg">
                      {renderServiceIcon(svc.icon)}
                    </div>
                    <h3 className="text-lg font-bold text-brand-navy font-display">
                      {svc.title}
                    </h3>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      {svc.desc}
                    </p>
                  </div>
                  <div className="pt-2">
                    <span className="text-[10px] font-mono font-bold text-slate-400">SERVICE {String(idx + 1).padStart(2, "0")}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center text-slate-400 text-sm font-mono">
                No custom services defined yet. Edit them inside the CMS Manager.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. ABOUT SECTION */}
      <section id="about" className="py-16 sm:py-24 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            <div className="text-left space-y-6">
              <span className="inline-block px-3 py-1 bg-slate-100 text-brand-navy text-xs font-bold rounded-full uppercase tracking-wider">
                Corporate Credentials
              </span>
              <h2 className="text-3xl font-black text-brand-navy font-display leading-tight tracking-tight">
                Operating Out of Karachi's Progressive Commercial Axis
              </h2>
              <div className="h-1 w-20 bg-brand-orange rounded" />
              <p className="text-base text-slate-500 leading-relaxed">
                {companyName} is Pakistan's premier solar engineering firm. Our main technical planning office is located at <strong>Progressive Centre, PECHS, Karachi</strong>. 
                From this central logistics hub, we coordinate the rapid distribution of physical solar panels, galvanized stands, inverter parts, and engineering personnel to site installations across Karachi, including DHA, Clifton, Gulshan, PECHS, and Korangi Industrial Zone.
              </p>
              <p className="text-sm text-slate-500 italic">
                Slogan: "{companySlogan}"
              </p>
              
              <div className="space-y-3 font-semibold text-sm text-brand-navy">
                <div className="flex items-center gap-2.5">
                  <div className="w-1.5 h-1.5 bg-brand-orange rounded-full" />
                  <span>Real-time market rate adjustments for maximum client transparency.</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-1.5 h-1.5 bg-brand-orange rounded-full" />
                  <span>Complete system engineering labor is standard. No hidden billing.</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-1.5 h-1.5 bg-brand-orange rounded-full" />
                  <span>Integration of net-metering licenses with K-Electric networks.</span>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="relative aspect-video sm:aspect-4/3 bg-slate-200 rounded-xl overflow-hidden border border-slate-200 shadow-lg">
                <img
                  src="https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=800&auto=format&fit=crop&q=80"
                  alt="Industrial commercial solar grid planning"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-brand-navy/60 to-transparent" />
                <div className="absolute bottom-6 left-6 text-white text-left space-y-1">
                  <p className="text-lg font-black tracking-tight">{companyName}</p>
                  <p className="text-xs text-slate-200 uppercase font-mono">REG: {websiteSettings?.registrationNumber || "SEC-908124-B"}</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4. ACTIVE PORTFOLIO PROJECTS SECTION */}
      <section id="projects" className="py-16 sm:py-24 bg-slate-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="inline-block px-3 py-1 bg-orange-50 border border-orange-100 text-brand-orange text-xs font-bold rounded-full uppercase tracking-wider">
              Completed Engineering Deployments
            </span>
            <h2 className="text-3xl font-black text-brand-navy font-display tracking-tight sm:text-4xl">
              Our Karachi Project Showcases
            </h2>
            <div className="h-1 w-20 bg-brand-orange mx-auto rounded" />
            <p className="text-sm text-slate-500 leading-relaxed max-w-2xl mx-auto">
              Real high-yield residential and industrial-grade solar grid commissionings completed across premium locations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {cmsProjects && cmsProjects.length > 0 ? (
              cmsProjects.map((proj: any, idx: number) => (
                <div key={proj.id || idx} className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg transition-all text-left flex flex-col group">
                  <div className="aspect-video relative overflow-hidden bg-slate-100">
                    <img 
                      src={proj.image} 
                      alt={proj.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute top-4 right-4 bg-brand-navy text-white text-[10px] font-mono font-bold px-2.5 py-1 rounded">
                      {proj.capacity}
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <h3 className="font-bold text-lg text-brand-navy leading-tight">{proj.title}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                        {proj.location}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Deployment Grade</span>
                      <span className="text-brand-orange font-bold font-mono">Premium Hybrid</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center text-slate-400 text-sm font-mono">
                No dynamic showcase projects added yet. Edit them inside the CMS Settings.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS SECTION */}
      <section id="testimonials" className="py-16 sm:py-24 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="inline-block px-3 py-1 bg-orange-50 border border-orange-100 text-brand-orange text-xs font-bold rounded-full uppercase tracking-wider">
              Client Commendations
            </span>
            <h2 className="text-3xl font-black text-brand-navy font-display tracking-tight sm:text-4xl">
              Endorsed by Karachi's Top Businesses & Residences
            </h2>
            <div className="h-1 w-20 bg-brand-orange mx-auto rounded" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials && testimonials.length > 0 ? (
              testimonials.map((test: any, idx: number) => (
                <div key={test.id || idx} className="p-8 bg-slate-50 border border-slate-100 rounded-2xl text-left relative flex flex-col justify-between space-y-6">
                  <div className="space-y-4 relative">
                    <Quote className="w-10 h-10 text-orange-200/50 absolute -top-4 -left-2 z-0" />
                    <p className="text-sm text-slate-600 leading-relaxed italic relative z-10">
                      "{test.feedback}"
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-200/60 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-brand-navy">{test.name}</h4>
                      <p className="text-[11px] text-slate-400">{test.designation}</p>
                    </div>
                    <div className="flex gap-0.5">
                      {Array.from({ length: test.rating || 5 }).map((_, i) => (
                        <span key={i} className="text-brand-orange text-xs">★</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center text-slate-400 text-sm font-mono">
                No active testimonials loaded yet.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. BRAND ALLIANCE PARTNERS SECTION */}
      {partners && partners.length > 0 && (
        <section id="partners" className="py-12 bg-slate-50 border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-center text-[10px] font-mono tracking-widest text-slate-400 uppercase mb-8">
              AUTHORIZED ENGINEERING SUPPLY CHAIN PARTNERS
            </p>
            <div className="flex flex-wrap justify-center items-center gap-12 opacity-80">
              {partners.map((partner: any) => (
                <div key={partner.id} className="flex items-center gap-2 grayscale hover:grayscale-0 transition-all">
                  <img 
                    src={partner.logoUrl} 
                    alt={partner.name} 
                    className="h-8 w-auto max-w-[120px] object-contain rounded"
                    referrerPolicy="no-referrer"
                  />
                  <span className="font-bold text-slate-500 font-mono text-xs">{partner.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. FAQS PORTAL SECTION */}
      <section id="faqs" className="py-16 sm:py-24 bg-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 space-y-4">
            <span className="inline-block px-3 py-1 bg-orange-50 border border-orange-100 text-brand-orange text-xs font-bold rounded-full uppercase tracking-wider">
              Resolving Sizing Questions
            </span>
            <h2 className="text-3xl font-black text-brand-navy font-display tracking-tight sm:text-4xl">
              Solar Knowledge & Grid Inquiries
            </h2>
            <div className="h-1 w-20 bg-brand-orange mx-auto rounded" />
          </div>

          <div className="space-y-4 text-left">
            {faqs && faqs.length > 0 ? (
              faqs.map((faq: any, idx: number) => {
                const isOpen = expandedFaq === faq.id;
                return (
                  <div key={faq.id || idx} className="border border-slate-200 rounded-lg overflow-hidden transition-all">
                    <button
                      onClick={() => setExpandedFaq(isOpen ? null : faq.id)}
                      className="w-full flex justify-between items-center p-5 font-bold text-brand-navy hover:bg-slate-50 text-left text-sm sm:text-base cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className={`w-4 h-4 text-brand-orange transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                        >
                          <div className="p-5 bg-slate-50 text-slate-500 text-xs sm:text-sm leading-relaxed border-t border-slate-100">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-slate-400 text-sm font-mono">
                No FAQs compiled.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CALCULATION DRAWER / MODAL POPUP */}
      <AnimatePresence>
        {showCalculatorModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCalculatorModal(false)}
              className="absolute inset-0 bg-brand-navy/60 backdrop-blur-xs"
            />
            
            {/* Calculator Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl overflow-hidden z-10"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowCalculatorModal(false)}
                className="absolute top-4 right-4 z-20 p-1.5 bg-white/80 hover:bg-slate-100 text-brand-navy rounded-full shadow-sm transition-colors cursor-pointer"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>

              <AISolarCalculator
                bundles={bundles}
                onSelectBundle={(id) => {
                  setShowCalculatorModal(false);
                  onSelectBundle(id);
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
