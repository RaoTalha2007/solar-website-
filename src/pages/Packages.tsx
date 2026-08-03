import React from "react";
import { SolarBundle } from "../types";
import { Check, ShieldAlert, ArrowRight, Sparkles, AlertCircle, FileSpreadsheet, Battery, Zap } from "lucide-react";

interface PackagesProps {
  bundles: SolarBundle[];
  onTriggerQuote: (bundle: SolarBundle) => void;
}

export default function Packages({ bundles = [], onTriggerQuote }: PackagesProps) {
  const formatPKR = (num: number) => {
    return "PKR " + num.toLocaleString("en-PK");
  };

  return (
    <div className="bg-white min-h-screen py-12 px-4 sm:px-6 lg:px-8 font-sans">
      
      {/* Page Header */}
      <div className="max-w-7xl mx-auto text-center mb-16 space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 border border-orange-100 text-brand-orange text-xs font-bold rounded-full uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5 fill-brand-orange" />
          <span>PRE-OPTIMIZED ENGINEERING SOLUTIONS</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black font-display text-brand-navy tracking-tight">
          Complete Solar Installation Tiers
        </h1>
        <p className="text-sm sm:text-base text-slate-500 max-w-2xl mx-auto leading-relaxed">
          Select an engineered hybrid solar bundle designed for maximum resilience under Karachi utility parameters. All costs are baked transparently into our flat-fee system—zero surprise charges.
        </p>
      </div>

      {/* SLA Alert Callout (Karachi Specific) */}
      <div className="max-w-5xl mx-auto mb-12 bg-slate-50 border-l-4 border-brand-orange p-4 sm:p-5 rounded-r-lg flex items-start gap-3 text-left">
        <AlertCircle className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
        <div>
          <h4 className="font-display font-bold text-sm text-brand-navy">
            1-Hour Callback & 24-Hour Site Survey SLA Enabled
          </h4>
          <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
            Due to fast-moving international hardware tariffs, all quotations generated are locked to the day's market baseline. Requesting a quotation triggers a direct dispatch request to Sameer or Ehsan for an on-site physical structural check within 24 hours.
          </p>
        </div>
      </div>

      {/* PACKAGES BENTO GRID / COLUMN LAYOUT */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {bundles.map((bundle) => {
          // Highlight the 3kW package as popular/standard
          const isPopular = bundle.id === "3kw";
          
          return (
            <div
              key={bundle.id}
              className={`bg-white border-2 overflow-hidden shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between relative ${
                isPopular 
                  ? "border-brand-navy ring-4 ring-brand-navy/5" 
                  : "border-brand-navy/50 hover:border-brand-navy"
              }`}
            >
              {/* Popular Tag */}
              {isPopular && (
                <div className="bg-brand-navy text-white text-center py-1.5 text-[10px] font-bold tracking-widest uppercase flex items-center justify-center gap-1 border-b border-brand-navy">
                  <Sparkles className="w-3 h-3 text-brand-orange fill-brand-orange" />
                  Most Requested Tier (Karachi Standard)
                </div>
              )}

              {/* Core Info Header */}
              <div className="p-6 border-b border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                    {bundle.capacity} System Rating
                  </span>
                  <span className="px-2.5 py-0.5 bg-orange-50 text-brand-orange font-mono font-bold text-[9px] uppercase">
                    Hybrid Grid
                  </span>
                </div>
                
                <h3 className="font-display font-black text-lg text-brand-navy uppercase tracking-tight">
                  {bundle.name}
                </h3>

                <div className="pt-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    All-Inclusive Flat Fee
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black font-display text-brand-navy">
                      {formatPKR(bundle.price)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Itemized Cost & BOM Checklist */}
              <div className="p-6 flex-1 space-y-4">
                <span className="text-xs font-bold text-brand-navy uppercase tracking-wider block">
                  Bill of Materials Checklist:
                </span>
                
                <ul className="space-y-3">
                  {(bundle.items || []).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600">
                      <div className="p-0.5 bg-orange-50 text-brand-orange rounded-full shrink-0 mt-0.5 border border-orange-100">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span className="leading-relaxed font-medium">{item}</span>
                    </li>
                  ))}
                  <li className="flex items-start gap-2.5 text-xs text-slate-600 border-t border-dashed border-slate-200 pt-3">
                    <div className="p-0.5 bg-orange-50 text-brand-orange rounded-full shrink-0 mt-0.5 border border-orange-100">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <span className="leading-relaxed">
                      Engineering Labor & Structuring Fees: <strong className="text-brand-navy">{formatPKR(bundle.laborCost)}</strong> (Baked in)
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 text-xs text-slate-600">
                    <div className="p-0.5 bg-orange-50 text-brand-orange rounded-full shrink-0 mt-0.5 border border-orange-100">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <span className="leading-relaxed">
                      Cargo Delivery & Karachi Hub Logistics (Baked in)
                    </span>
                  </li>
                </ul>
              </div>

              {/* Action Quote Button */}
              <div className="p-6 border-t border-slate-100 bg-slate-50/50">
                <button
                  onClick={() => onTriggerQuote(bundle)}
                  className={`w-full py-3.5 px-4 rounded text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-98 ${
                    isPopular 
                      ? "bg-brand-orange hover:bg-brand-orange-hover text-white hover:shadow-md" 
                      : "bg-brand-navy hover:bg-brand-navy-light text-white"
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 text-brand-orange shrink-0" />
                  Request Instant Quotation
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Disconnected Checkout Policy Notice */}
      <div className="max-w-4xl mx-auto mt-16 text-center space-y-3 bg-slate-50/50 p-6 rounded-xl border border-slate-100">
        <div className="flex items-center justify-center gap-2 text-brand-navy text-xs font-bold uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4 text-brand-orange" />
          Offline Security Framework
        </div>
        <p className="text-xs text-slate-500 leading-relaxed max-w-2xl mx-auto">
          In alignment with our engineering standards, Bsecure Engineering disables online shopping cart payments. Solar setups require custom utility balancing. Clicking <strong>Request Instant Quotation</strong> creates a secure client record in our state ledger and prepares a downloadable PDF/HTML ledger complete with localized engineer warranty sign-offs.
        </p>
      </div>

    </div>
  );
}
