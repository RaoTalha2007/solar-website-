import React, { useState } from "react";
import { Product } from "../types";
import { Search, Grid, ListFilter, ClipboardCheck, Tag, Eye, Info } from "lucide-react";

interface ShopProps {
  products: Product[];
  onRequestQuote: (productName: string) => void;
}

export default function Shop({ products, onRequestQuote }: ShopProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSpecsId, setActiveSpecsId] = useState<string | null>(null);

  const categories = [
    "All",
    "Solar Panels",
    "Inverters",
    "Batteries",
    "Mounting Structures",
    "Electrical Accessories"
  ];

  const filteredProducts = products.filter((product) => {
    const matchesCategory = selectedCategory === "All" || product.category === selectedCategory;
    const matchesSearch = 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.specs.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const formatPKR = (num: number) => {
    return "PKR " + num.toLocaleString("en-PK");
  };

  const toggleSpecs = (id: string) => {
    setActiveSpecsId(activeSpecsId === id ? null : id);
  };

  return (
    <div className="bg-white min-h-screen py-12 px-4 sm:px-6 lg:px-8 font-sans">
      
      {/* Page Header */}
      <div className="max-w-7xl mx-auto text-left mb-12 space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-brand-navy text-xs font-mono font-bold rounded-md">
          <Grid className="w-3.5 h-3.5 text-brand-orange" />
          <span>OFFICIAL HARDWARE INVENTORY & CATALOG</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-brand-navy tracking-tight">
          Engineering Components Marketplace
        </h1>
        <p className="text-sm text-slate-500 max-w-2xl leading-relaxed">
          Browse and filter certified, Tier-1 solar equipment and hardware. These are the identical high-fidelity components used across our standard installation bundles. Select items to request custom sizing quotation specs.
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* FILTERS SIDEBAR (Desktop) / TOP PANEL (Mobile) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Search Box */}
          <div className="bg-white p-5 border-2 border-brand-navy shadow-sm text-left">
            <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider mb-2">
              Search Components
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Panel, Inverter, Fixon..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white pl-10 pr-4 py-2.5 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange text-sm font-medium"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>

          {/* Categories Filter Menu */}
          <div className="bg-white p-5 border-2 border-brand-navy shadow-sm text-left">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-200">
              <ListFilter className="w-4 h-4 text-brand-orange" />
              <span className="text-xs font-bold text-brand-navy uppercase tracking-wider">
                Category Segments
              </span>
            </div>
            
            <div className="flex flex-row flex-wrap lg:flex-col gap-1.5">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-2 text-xs font-bold text-left transition-all cursor-pointer block border-l-4 ${
                    selectedCategory === category
                      ? "bg-brand-navy text-white border-brand-orange"
                      : "text-slate-600 hover:bg-slate-50 hover:text-brand-orange border-transparent"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Regional Standards Box */}
          <div className="p-5 bg-white border-2 border-brand-orange/50 shadow-sm text-left">
            <span className="text-[10px] font-bold text-brand-orange uppercase tracking-wider block mb-1">
              Karachi Utility Standard
            </span>
            <p className="text-xs text-slate-500 leading-relaxed">
              All inventory components are pre-evaluated for single-phase & three-phase load compatibility under Karachi K-Electric distribution parameters.
            </p>
          </div>

        </div>

        {/* PRODUCTS GRID */}
        <div className="lg:col-span-9">
          
          {filteredProducts.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-300 p-16 text-center text-slate-400">
              <Tag className="w-12 h-12 mx-auto text-slate-300 mb-3 stroke-[1.5]" />
              <p className="text-sm font-semibold text-brand-navy">No equipment matches your search query.</p>
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="mt-3 text-xs font-bold text-brand-orange hover:underline cursor-pointer uppercase tracking-wider"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const isSpecsOpen = activeSpecsId === product.id;
                
                return (
                  <div
                    key={product.id}
                    className="bg-white border-2 border-brand-navy hover:border-brand-orange shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    
                    {/* Image Area */}
                    <div className="relative aspect-video sm:aspect-square bg-slate-50 overflow-hidden border-b-2 border-brand-navy">
                      <img
                        src={product.image || "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=400&auto=format&fit=crop&q=60"}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute top-3 left-3 bg-brand-navy text-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider">
                        {product.category}
                      </span>
                    </div>

                    {/* Content Info */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4 text-left">
                      <div className="space-y-1.5">
                        <h3 className="font-display font-bold text-sm text-brand-navy line-clamp-2 leading-snug group-hover:text-brand-orange transition-colors uppercase tracking-tight">
                          {product.name}
                        </h3>
                        <p className="text-sm font-black text-slate-900 font-mono">
                          {formatPKR(product.price)}
                        </p>
                      </div>

                      {/* Tech Spec Sheet Box */}
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => toggleSpecs(product.id)}
                          className="flex items-center gap-1 text-[11px] font-bold text-brand-navy hover:text-brand-orange transition-colors cursor-pointer uppercase tracking-wider"
                        >
                          <Info className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span>{isSpecsOpen ? "Hide Technical Specifications" : "View Technical Specifications"}</span>
                        </button>

                        {isSpecsOpen && (
                          <div className="p-3 bg-slate-50 border border-slate-200 text-[10px] leading-relaxed text-slate-600 font-mono whitespace-pre-line animate-fade-in">
                            {product.specs}
                          </div>
                        )}
                      </div>

                      {/* Inquiry CTA */}
                      <button
                        onClick={() => onRequestQuote(product.name)}
                        className="w-full py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        Inquire About Component
                      </button>

                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
