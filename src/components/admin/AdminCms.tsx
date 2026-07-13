import React, { useState, useEffect } from "react";
import { 
  Sparkles, Save, LayoutTemplate, Plus, Trash, HelpCircle, 
  MessageSquare, Lightbulb, Link2, Eye, HelpCircle as FaqIcon 
} from "lucide-react";
import { 
  dbGetHeroSection, dbSaveHeroSection,
  dbGetTestimonials, dbSaveTestimonials,
  dbGetServices, dbSaveServices,
  dbGetFAQs, dbSaveFAQs,
  dbGetPartners, dbSavePartners
} from "../../lib/supabase";
import { HeroSection } from "../../types";

interface AdminCmsProps {
  onSave?: () => void;
}

export default function AdminCms({ onSave }: AdminCmsProps) {
  const [activeSubTab, setActiveSubTab] = useState<"hero" | "services" | "testimonials" | "faqs" | "partners">("hero");
  
  // States
  const [hero, setHero] = useState<HeroSection>({
    heading: "",
    subheading: "",
    bgUrl: "",
    primaryCtaText: "",
    secondaryCtaText: ""
  });

  const [services, setServices] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);

  // Feedback notifications
  const [successMsg, setSuccessMsg] = useState("");

  // Load All CMS data on Mount
  useEffect(() => {
    const loadCmsData = async () => {
      const h = await dbGetHeroSection();
      const s = await dbGetServices();
      const t = await dbGetTestimonials();
      const f = await dbGetFAQs();
      const p = await dbGetPartners();

      setHero(h);
      setServices(s);
      setTestimonials(t);
      setFaqs(f);
      setPartners(p);
    };
    loadCmsData();
  }, []);

  const triggerToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  // Save Handlers
  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    await dbSaveHeroSection(hero);
    onSave?.();
    triggerToast("Hero Section updated successfully! Live website refreshed.");
  };

  const handleAddService = () => {
    const newService = {
      id: "s-" + Date.now(),
      title: "New Custom Service",
      desc: "Full details regarding this custom smart solar service portfolio item.",
      icon: "Home"
    };
    const updated = [...services, newService];
    setServices(updated);
  };

  const handleSaveServices = async () => {
    await dbSaveServices(services);
    onSave?.();
    triggerToast("Services list catalog saved successfully!");
  };

  const handleDeleteService = (id: string) => {
    setServices(prev => prev.filter(s => s.id !== id));
  };

  const handleAddTestimonial = () => {
    const newTestimonial = {
      id: "t-" + Date.now(),
      name: "Client Name",
      designation: "Client Designation",
      feedback: "This team delivered exceptional craftsmanship and solar savings.",
      rating: 5
    };
    setTestimonials(prev => [...prev, newTestimonial]);
  };

  const handleSaveTestimonials = async () => {
    await dbSaveTestimonials(testimonials);
    onSave?.();
    triggerToast("Customer Testimonials updated successfully!");
  };

  const handleDeleteTestimonial = (id: string) => {
    setTestimonials(prev => prev.filter(t => t.id !== id));
  };

  const handleAddFaq = () => {
    const newFaq = {
      id: "f-" + Date.now(),
      question: "Frequently Asked Question?",
      answer: "A comprehensive answer detailing all aspects of solar engineering guidelines."
    };
    setFaqs(prev => [...prev, newFaq]);
  };

  const handleSaveFaqs = async () => {
    await dbSaveFAQs(faqs);
    onSave?.();
    triggerToast("FAQ list directory updated successfully!");
  };

  const handleDeleteFaq = (id: string) => {
    setFaqs(prev => prev.filter(f => f.id !== id));
  };

  const handleAddPartner = () => {
    const newPartner = {
      id: "p-" + Date.now(),
      name: "Partner Alliance Brand",
      logoUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=100&auto=format&fit=crop&q=60"
    };
    setPartners(prev => [...prev, newPartner]);
  };

  const handleSavePartners = async () => {
    await dbSavePartners(partners);
    onSave?.();
    triggerToast("Partner Brand list updated successfully!");
  };

  const handleDeletePartner = (id: string) => {
    setPartners(prev => prev.filter(p => p.id !== id));
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-6 text-left relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-brand-orange" />
            Dynamic Headless CMS Terminal
          </h2>
          <p className="text-xs text-slate-500">
            Reconfigure all public marketing content blocks dynamically with no code changes.
          </p>
        </div>

        {successMsg && (
          <div className="bg-emerald-50 text-emerald-700 text-xs px-4 py-2 border border-emerald-200 font-bold uppercase animate-pulse">
            {successMsg}
          </div>
        )}
      </div>

      {/* Mini Tabs Bar */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-px">
        <button
          onClick={() => setActiveSubTab("hero")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
            activeSubTab === "hero" ? "border-brand-orange text-brand-orange bg-orange-50/10" : "border-transparent text-slate-500 hover:text-brand-navy"
          }`}
        >
          Hero Section
        </button>
        <button
          onClick={() => setActiveSubTab("services")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
            activeSubTab === "services" ? "border-brand-orange text-brand-orange bg-orange-50/10" : "border-transparent text-slate-500 hover:text-brand-navy"
          }`}
        >
          Services ({services.length})
        </button>
        <button
          onClick={() => setActiveSubTab("testimonials")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
            activeSubTab === "testimonials" ? "border-brand-orange text-brand-orange bg-orange-50/10" : "border-transparent text-slate-500 hover:text-brand-navy"
          }`}
        >
          Testimonials ({testimonials.length})
        </button>
        <button
          onClick={() => setActiveSubTab("faqs")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
            activeSubTab === "faqs" ? "border-brand-orange text-brand-orange bg-orange-50/10" : "border-transparent text-slate-500 hover:text-brand-navy"
          }`}
        >
          FAQ Portal ({faqs.length})
        </button>
        <button
          onClick={() => setActiveSubTab("partners")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
            activeSubTab === "partners" ? "border-brand-orange text-brand-orange bg-orange-50/10" : "border-transparent text-slate-500 hover:text-brand-navy"
          }`}
        >
          Alliances ({partners.length})
        </button>
      </div>

      {/* 1. Hero Section Form */}
      {activeSubTab === "hero" && (
        <form onSubmit={handleSaveHero} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Hero Primary Title *</label>
              <textarea
                required
                rows={3}
                value={hero.heading}
                onChange={(e) => setHero({ ...hero, heading: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-sm rounded font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Hero Slogan & Description *</label>
              <textarea
                required
                rows={3}
                value={hero.subheading}
                onChange={(e) => setHero({ ...hero, subheading: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-sm rounded font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Hero Background Image URL *</label>
              <input
                type="text"
                required
                value={hero.bgUrl}
                onChange={(e) => setHero({ ...hero, bgUrl: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-sm rounded font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Primary Button Text *</label>
              <input
                type="text"
                required
                value={hero.primaryCtaText}
                onChange={(e) => setHero({ ...hero, primaryCtaText: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-sm rounded font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Secondary Button Text *</label>
              <input
                type="text"
                required
                value={hero.secondaryCtaText}
                onChange={(e) => setHero({ ...hero, secondaryCtaText: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-sm rounded font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 bg-brand-navy hover:bg-brand-navy/90 text-white font-bold uppercase text-xs tracking-wider rounded cursor-pointer flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> Save Hero Settings
          </button>
        </form>
      )}

      {/* 2. Services Management */}
      {activeSubTab === "services" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-dashed border-slate-100">
            <span className="text-xs text-slate-500 font-mono">Manage list of corporate services cataloged on home view</span>
            <button
              onClick={handleAddService}
              className="px-3 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Service Card
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((srv, idx) => (
              <div key={srv.id} className="p-4 border-2 border-slate-100 space-y-3 relative">
                <button
                  onClick={() => handleDeleteService(srv.id)}
                  className="absolute right-3 top-3 text-rose-500 hover:text-rose-700 cursor-pointer"
                  title="Delete"
                >
                  <Trash className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold uppercase text-slate-500">Service Title</label>
                    <input
                      type="text"
                      value={srv.title}
                      onChange={(e) => {
                        const copy = [...services];
                        copy[idx].title = e.target.value;
                        setServices(copy);
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 text-xs rounded"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold uppercase text-slate-500">Icon Class (lucide)</label>
                    <input
                      type="text"
                      value={srv.icon}
                      onChange={(e) => {
                        const copy = [...services];
                        copy[idx].icon = e.target.value;
                        setServices(copy);
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 text-xs rounded"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold uppercase text-slate-500">Service Description</label>
                  <textarea
                    rows={2}
                    value={srv.desc}
                    onChange={(e) => {
                      const copy = [...services];
                      copy[idx].desc = e.target.value;
                      setServices(copy);
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-200 text-xs rounded"
                  />
                </div>
              </div>
            ))}
          </div>

          {services.length > 0 && (
            <button
              onClick={handleSaveServices}
              className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy/90 text-white font-bold uppercase text-xs tracking-wider rounded cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save Services List
            </button>
          )}
        </div>
      )}

      {/* 3. Testimonials Management */}
      {activeSubTab === "testimonials" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-dashed border-slate-100">
            <span className="text-xs text-slate-500 font-mono">Configure client comments and customer satisfaction blocks</span>
            <button
              onClick={handleAddTestimonial}
              className="px-3 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Testimonial Card
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {testimonials.map((test, idx) => (
              <div key={test.id} className="p-4 border-2 border-slate-100 space-y-3 relative">
                <button
                  onClick={() => handleDeleteTestimonial(test.id)}
                  className="absolute right-3 top-3 text-rose-500 hover:text-rose-700 cursor-pointer"
                  title="Delete"
                >
                  <Trash className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold uppercase text-slate-500">Client Name</label>
                    <input
                      type="text"
                      value={test.name}
                      onChange={(e) => {
                        const copy = [...testimonials];
                        copy[idx].name = e.target.value;
                        setTestimonials(copy);
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 text-xs rounded"
                    />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <label className="block text-[9px] font-bold uppercase text-slate-500">Designation / Role</label>
                    <input
                      type="text"
                      value={test.designation}
                      onChange={(e) => {
                        const copy = [...testimonials];
                        copy[idx].designation = e.target.value;
                        setTestimonials(copy);
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 text-xs rounded"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold uppercase text-slate-500">Testimonial Feedback Text</label>
                  <textarea
                    rows={2}
                    value={test.feedback}
                    onChange={(e) => {
                      const copy = [...testimonials];
                      copy[idx].feedback = e.target.value;
                      setTestimonials(copy);
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-200 text-xs rounded"
                  />
                </div>
              </div>
            ))}
          </div>

          {testimonials.length > 0 && (
            <button
              onClick={handleSaveTestimonials}
              className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy/90 text-white font-bold uppercase text-xs tracking-wider rounded cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save Testimonials List
            </button>
          )}
        </div>
      )}

      {/* 4. FAQs Management */}
      {activeSubTab === "faqs" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-dashed border-slate-100">
            <span className="text-xs text-slate-500 font-mono">Edit FAQ queries to resolve general pre-sales inquiries</span>
            <button
              onClick={handleAddFaq}
              className="px-3 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ Card
            </button>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={faq.id} className="p-4 border-2 border-slate-100 space-y-3 relative">
                <button
                  onClick={() => handleDeleteFaq(faq.id)}
                  className="absolute right-3 top-3 text-rose-500 hover:text-rose-700 cursor-pointer"
                  title="Delete"
                >
                  <Trash className="w-4 h-4" />
                </button>

                <div className="space-y-1">
                  <label className="block text-[9px] font-bold uppercase text-slate-500">FAQ Question *</label>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => {
                      const copy = [...faqs];
                      copy[idx].question = e.target.value;
                      setFaqs(copy);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 text-xs font-bold text-brand-navy"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold uppercase text-slate-500">FAQ Answer *</label>
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => {
                      const copy = [...faqs];
                      copy[idx].answer = e.target.value;
                      setFaqs(copy);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 text-xs text-slate-600"
                  />
                </div>
              </div>
            ))}
          </div>

          {faqs.length > 0 && (
            <button
              onClick={handleSaveFaqs}
              className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy/90 text-white font-bold uppercase text-xs tracking-wider rounded cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save FAQs List
            </button>
          )}
        </div>
      )}

      {/* 5. Partners Alliance Management */}
      {activeSubTab === "partners" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-dashed border-slate-100">
            <span className="text-xs text-slate-500 font-mono">Manage manufacturers and strategic industrial alliances</span>
            <button
              onClick={handleAddPartner}
              className="px-3 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Alliance Partner
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {partners.map((prt, idx) => (
              <div key={prt.id} className="p-4 border-2 border-slate-100 space-y-3 relative flex flex-col justify-between">
                <button
                  onClick={() => handleDeletePartner(prt.id)}
                  className="absolute right-3 top-3 text-rose-500 hover:text-rose-700 cursor-pointer"
                  title="Delete"
                >
                  <Trash className="w-4 h-4" />
                </button>

                <div className="space-y-2">
                  <div className="h-10 flex items-center justify-center bg-slate-50 rounded">
                    <img
                      src={prt.logoUrl}
                      alt={prt.name}
                      className="h-8 max-w-full object-contain mix-blend-multiply"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  
                  <div className="space-y-1 pt-1">
                    <label className="block text-[8px] font-bold uppercase text-slate-400">Partner Name</label>
                    <input
                      type="text"
                      value={prt.name}
                      onChange={(e) => {
                        const copy = [...partners];
                        copy[idx].name = e.target.value;
                        setPartners(copy);
                      }}
                      className="w-full px-2 py-1 border border-slate-200 text-xs rounded font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[8px] font-bold uppercase text-slate-400">Logo Image URL</label>
                    <input
                      type="text"
                      value={prt.logoUrl}
                      onChange={(e) => {
                        const copy = [...partners];
                        copy[idx].logoUrl = e.target.value;
                        setPartners(copy);
                      }}
                      className="w-full px-2 py-1 border border-slate-200 text-xs rounded text-slate-500"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {partners.length > 0 && (
            <button
              onClick={handleSavePartners}
              className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy/90 text-white font-bold uppercase text-xs tracking-wider rounded cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save Partners Alliance List
            </button>
          )}
        </div>
      )}
      
    </div>
  );
}
