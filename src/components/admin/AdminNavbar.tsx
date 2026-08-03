import React, { useState, useEffect } from "react";
import { Save, Plus, Trash, ArrowUp, ArrowDown, ShieldCheck, Check, Menu, Palette } from "lucide-react";
import { dbGetNavbarItems, dbSaveNavbarItems, dbGetBrandSettings, dbSaveBrandSettings } from "../../lib/supabase";
import { NavbarItem, BrandSettings } from "../../types";
import MediaPicker from "./MediaPicker";

interface AdminNavbarProps {
  onSave?: () => void;
}

export default function AdminNavbar({ onSave }: AdminNavbarProps) {
  const [items, setItems] = useState<NavbarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  // New Menu Item State
  const [newLabel, setNewLabel] = useState("");
  const [newTab, setNewTab] = useState("home");

  // Visual features state (simulated in localStorage settings)
  const [isSticky, setIsSticky] = useState(true);
  const [showCTA, setShowCTA] = useState(true);
  const [brand, setBrand] = useState<BrandSettings | null>(null);

  useEffect(() => {
    const fetchNav = async () => {
      try {
        const n = await dbGetNavbarItems();
        setItems(n);
        
        const b = await dbGetBrandSettings();
        setBrand(b);

        const stickyState = localStorage.getItem("bsec_nav_sticky") !== "false";
        const ctaState = localStorage.getItem("bsec_nav_cta") !== "false";
        setIsSticky(stickyState);
        setShowCTA(ctaState);
      } catch (err) {
        console.error("Error loading navbar config:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchNav();
  }, []);

  const triggerToast = () => {
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  const handleSave = async () => {
    await dbSaveNavbarItems(items);
    if (brand) {
      await dbSaveBrandSettings(brand);
    }
    localStorage.setItem("bsec_nav_sticky", isSticky.toString());
    localStorage.setItem("bsec_nav_cta", showCTA.toString());
    onSave?.();
    triggerToast();
  };

  const handleAddMenu = () => {
    if (!newLabel.trim()) return;
    const newItem: NavbarItem = {
      id: "nav-" + Date.now(),
      label: newLabel,
      targetTab: newTab,
      order: items.length + 1
    };
    setItems([...items, newItem]);
    setNewLabel("");
  };

  const handleDeleteMenu = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const moveOrder = (index: number, direction: "up" | "down") => {
    const newItems = [...items];
    if (direction === "up" && index > 0) {
      const temp = newItems[index];
      newItems[index] = newItems[index - 1];
      newItems[index - 1] = temp;
    } else if (direction === "down" && index < newItems.length - 1) {
      const temp = newItems[index];
      newItems[index] = newItems[index + 1];
      newItems[index + 1] = temp;
    }
    // Reassign orders
    const rearranged = newItems.map((item, idx) => ({
      ...item,
      order: idx + 1
    }));
    setItems(rearranged);
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm font-mono text-slate-400">
        Loading navbar links...
      </div>
    );
  }

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <Menu className="w-5 h-5 text-brand-orange" />
            Main Navigation menu builder
          </h2>
          <p className="text-xs text-slate-500">
            Customize header menus, sort priorities, dropdown subcategories, and trigger CTA features.
          </p>
        </div>

        {success && (
          <div className="bg-emerald-50 text-emerald-700 text-xs px-4 py-2 border border-emerald-200 font-bold uppercase flex items-center gap-1.5 animate-pulse">
            <Check className="w-4 h-4" /> Navbar Live Refreshed!
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Columns: Menu List Manager */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
            Active Menu Ordering
          </h3>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div 
                key={item.id} 
                className="p-3 border-2 border-slate-100 flex items-center justify-between hover:border-slate-300 transition-colors bg-slate-50/50"
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 h-5 bg-brand-navy text-white font-mono text-[10px] font-bold flex items-center justify-center rounded">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="font-bold text-xs uppercase text-brand-navy block">{item.label}</span>
                    <span className="text-[10px] text-slate-400 font-mono">Triggers: Tab ({item.targetTab})</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => moveOrder(idx, "up")}
                    disabled={idx === 0}
                    className="p-1 text-slate-500 hover:text-brand-orange disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => moveOrder(idx, "down")}
                    disabled={idx === items.length - 1}
                    className="p-1 text-slate-500 hover:text-brand-orange disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <div className="w-px h-4 bg-slate-200 mx-1" />
                  <button 
                    onClick={() => handleDeleteMenu(item.id)}
                    className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                    title="Delete Menu"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Menu Item */}
          <div className="p-4 border-2 border-dashed border-slate-200 bg-slate-50/30 rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Menu Label *</label>
              <input
                type="text"
                required
                placeholder="e.g. Gallery"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Navigation Destination *</label>
              <select
                value={newTab}
                onChange={(e) => setNewTab(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded"
              >
                <option value="home">Home Page</option>
                <option value="about">About Section</option>
                <option value="services">Services Catalog</option>
                <option value="packages">Solar Packages</option>
                <option value="shop">Store Shop</option>
                <option value="projects">Portfolio Projects</option>
                <option value="gallery">Media Gallery</option>
                <option value="blog">Support Blog</option>
                <option value="faqs">FAQs Panel</option>
                <option value="contact">Contact Us</option>
              </select>
            </div>
            <button
              onClick={handleAddMenu}
              className="w-full py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Append Menu Link
            </button>
          </div>
        </div>

        {/* Right Column: Layout Behaviours & Brand Identity */}
        <div className="space-y-5 bg-slate-50 p-5 border border-slate-200">
          <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
            Global Layout Behaviours
          </h3>

          <div className="space-y-4">
            {/* Toggle 1 */}
            <div className="flex items-center justify-between p-2 bg-white border border-slate-200">
              <div>
                <span className="font-bold text-xs text-brand-navy uppercase block">Sticky Header Navigation</span>
                <span className="text-[10px] text-slate-400">Keeps navbar fixed on top scroll</span>
              </div>
              <button
                onClick={() => setIsSticky(!isSticky)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  isSticky ? "bg-brand-orange" : "bg-slate-300"
                }`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                  isSticky ? "left-5.5" : "left-0.5"
                }`} />
              </button>
            </div>

            {/* Toggle 2 */}
            <div className="flex items-center justify-between p-2 bg-white border border-slate-200">
              <div>
                <span className="font-bold text-xs text-brand-navy uppercase block">CTA Action Trigger</span>
                <span className="text-[10px] text-slate-400">Display 'Get a Quote' button</span>
              </div>
              <button
                onClick={() => setShowCTA(!showCTA)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  showCTA ? "bg-brand-orange" : "bg-slate-300"
                }`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                  showCTA ? "left-5.5" : "left-0.5"
                }`} />
              </button>
            </div>
          </div>

          {/* Brand Identity Form */}
          {brand && (
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-brand-orange" />
                Corporate Identity
              </h3>

              <div className="space-y-3">
                <MediaPicker
                  value={brand.logoUrl}
                  onChange={(url) => setBrand({ ...brand, logoUrl: url })}
                  label="Corporate Logo"
                  allowedTypes={["image/"]}
                />

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Logo Alt/Company Name Text
                  </label>
                  <input
                    type="text"
                    value={brand.logoName}
                    onChange={(e) => setBrand({ ...brand, logoName: e.target.value })}
                    className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded"
                    placeholder="e.g. Bsecure"
                  />
                </div>

                <MediaPicker
                  value={brand.heroBgUrl}
                  onChange={(url) => setBrand({ ...brand, heroBgUrl: url })}
                  label="Default Hero Background Override"
                  allowedTypes={["image/"]}
                />
              </div>
            </div>
          )}

          <div className="p-3 bg-orange-50 border border-orange-100 rounded text-[11px] text-slate-600 space-y-1">
            <span className="font-bold text-brand-navy uppercase block">Dynamic Logo Sync</span>
            <p className="leading-relaxed">
              If a custom logo image URL is configured inside the general brand settings, it overrides the standard Bsecure text logo automatically.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100">
        <button
          onClick={handleSave}
          className="px-6 py-3.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-2"
        >
          <Save className="w-4 h-4 text-brand-orange" /> Deploy Header Settings
        </button>
      </div>
    </div>
  );
}
