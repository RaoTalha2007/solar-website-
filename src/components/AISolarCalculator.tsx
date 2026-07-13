import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, ArrowRight, Zap, RefreshCw, Layers, Calculator, ShieldCheck } from "lucide-react";
import { SolarBundle } from "../types";

interface AISolarCalculatorProps {
  bundles: SolarBundle[];
  onSelectBundle: (id: string) => void;
  onClose?: () => void;
}

export default function AISolarCalculator({ bundles, onSelectBundle, onClose }: AISolarCalculatorProps) {
  const [bill, setBill] = useState("");
  const [isCalculating, setIsCalculating] = useState(false);
  const [result, setResult] = useState<{
    recommendedSize: string;
    avgUnits: number;
    recommendedBundleId: string;
    panelsNeeded: number;
    estimatedSavings: number;
    explanation: string;
  } | null>(null);

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const billNum = parseFloat(bill);
    if (isNaN(billNum) || billNum <= 0) return;

    setIsCalculating(true);

    // Simulate AI thinking and calculation engine processing
    setTimeout(() => {
      // Sizing logic parameters
      const estimatedUnits = Math.round(billNum / 60); // approx 60 PKR per unit average tariff in Pakistan
      let recommendedSize = "2kW";
      let recommendedBundleId = "2kw";
      let panelsNeeded = 3;
      let explanation = "";

      if (billNum > 45000) {
        recommendedSize = "5kW";
        recommendedBundleId = "5kw";
        panelsNeeded = 8;
        explanation = "Based on your high utility bill (>45k PKR), a standard 5kW Hybrid system with Lithium batteries is optimal. This will cover continuous heavy air conditioning loads, ventilation systems, and offset your grid consumption by up to 85% during daytime hours.";
      } else if (billNum > 20000) {
        recommendedSize = "3kW";
        recommendedBundleId = "3kw";
        panelsNeeded = 6;
        explanation = "For average household consumption, a 3kW Hybrid system is highly recommended. It comfortably drives up to two 1.5-ton DC inverter air conditioners during high solar generation, keeps heavy lighting, fans, and water pumps operational, and stores energy in low voltage lithium cells.";
      } else {
        recommendedSize = "2kW";
        recommendedBundleId = "2kw";
        panelsNeeded = 3;
        explanation = "Your electricity utility profile fits the compact 2kW Hybrid package. This system is exceptionally budget-friendly and designed to keep your core home appliances (fans, LED lights, refrigerators, laptops, routers) powered continuously with zero interruption during loadshedding.";
      }

      // 80% solar generation savings estimate
      const estimatedSavings = Math.round(billNum * 0.82);

      setResult({
        recommendedSize,
        avgUnits: estimatedUnits,
        recommendedBundleId,
        panelsNeeded,
        estimatedSavings,
        explanation
      });
      setIsCalculating(false);
    }, 1200);
  };

  const resetCalculator = () => {
    setBill("");
    setResult(null);
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-lg p-6 sm:p-8 relative">
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-brand-orange" />
      
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-orange-50 text-brand-orange rounded-lg">
          <Sparkles className="w-6 h-6 stroke-[2]" />
        </div>
        <div>
          <h3 className="font-display font-bold text-xl text-brand-navy">
            AI-Engine Solar Sizer
          </h3>
          <p className="text-xs text-slate-500">
            System dimensioning & instant ROI forecast based on PKR utility bill
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.form
            key="calc-form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onSubmit={handleCalculate}
            className="space-y-6"
          >
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Enter Average Monthly Electricity Bill (PKR)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-3 text-sm font-semibold text-slate-400">
                  PKR
                </span>
                <input
                  type="number"
                  required
                  min="500"
                  value={bill}
                  onChange={(e) => setBill(e.target.value)}
                  placeholder="e.g. 35000"
                  className="w-full pl-14 pr-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange text-base font-bold text-brand-navy"
                />
              </div>
              <p className="text-xs text-slate-400 mt-2">
                We calculate off-peak average tariffs (approx PKR 60/unit) to dimension the system.
              </p>
            </div>

            {/* Modular Hook Explanation (Visible only to developers/inspectors) */}
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60 font-mono text-[10px] text-slate-500 space-y-1.5 leading-normal">
              <span className="text-brand-orange font-bold uppercase tracking-wider block text-[9px]">
                DEVELOPER API INTERACTION HOOK:
              </span>
              <p>
                {"// Replace simulate timer with actual Gemini server endpoint:"}
                <br />
                {"const res = await fetch('/api/sizing-estimator', { method: 'POST', body: { bill } })"}
              </p>
            </div>

            <button
              type="submit"
              disabled={isCalculating}
              className="w-full py-3.5 bg-brand-navy hover:bg-brand-navy-light text-white text-sm font-bold rounded-lg flex items-center justify-center gap-2 shadow transition-all cursor-pointer active:scale-98"
            >
              {isCalculating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-brand-orange" />
                  Calculating Sizing & ROI...
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4 text-brand-orange" />
                  Analyze Utility Metrics
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="calc-result"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            {/* Quick Sizing Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex flex-col justify-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Recommended System
                </span>
                <span className="text-2xl font-black text-brand-orange font-display">
                  {result.recommendedSize} Hybrid
                </span>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex flex-col justify-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Estimated Monthly Savings
                </span>
                <span className="text-2xl font-black text-brand-navy font-display">
                  PKR {result.estimatedSavings.toLocaleString("en-PK")}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                System Specs Suggested
              </span>
              <p className="text-xs font-semibold text-brand-navy">
                Requires approximately <span className="text-brand-orange font-bold">{result.panelsNeeded}</span> premium panels (~580W-620W) & hybrid storage battery bank. Estimated monthly generation: {result.avgUnits} Units.
              </p>
            </div>

            <div className="p-4 bg-orange-50/50 border border-orange-100 rounded-lg">
              <span className="text-[10px] font-bold text-brand-orange uppercase tracking-wider block mb-1">
                AI Engineering Rationale
              </span>
              <p className="text-xs leading-relaxed text-brand-navy-light font-medium">
                {result.explanation}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={resetCalculator}
                className="px-4 py-3 border border-slate-200 text-brand-navy hover:bg-slate-50 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Reset
              </button>
              
              <button
                onClick={() => onSelectBundle(result.recommendedBundleId)}
                className="flex-1 py-3 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer"
              >
                Configure {result.recommendedSize} Package
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
