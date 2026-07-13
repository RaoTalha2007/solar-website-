import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ShieldCheck, FileText, ArrowRight } from "lucide-react";

interface LeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPackageId: string;
  selectedPackageName: string;
  packagePrice: number;
  onSubmit: (leadData: {
    name: string;
    email: string;
    phone: string;
    address: string;
    monthlyBill: number;
  }) => void;
}

export default function LeadModal({
  isOpen,
  onClose,
  selectedPackageId,
  selectedPackageName,
  packagePrice,
  onSubmit
}: LeadModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [monthlyBill, setMonthlyBill] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim() || !address.trim() || !monthlyBill) {
      setError("Please fill in all fields with valid information.");
      return;
    }
    
    // Simple Pakistan Phone Number Validation (e.g. 03xx-xxxxxxx)
    const cleanPhone = phone.replace(/[^0-9+]/g, "");
    if (cleanPhone.length < 10) {
      setError("Please enter a valid Pakistani mobile number (e.g., 03001234567).");
      return;
    }

    const billNum = parseFloat(monthlyBill);
    if (isNaN(billNum) || billNum <= 0) {
      setError("Please enter a valid monthly electricity bill amount.");
      return;
    }

    setError("");
    onSubmit({
      name,
      email,
      phone: cleanPhone,
      address,
      monthlyBill: billNum
    });

    // Reset Form
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setMonthlyBill("");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-navy/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="relative bg-white w-full max-w-lg rounded-xl shadow-2xl border border-slate-100 overflow-hidden z-10"
          >
            {/* Header */}
            <div className="bg-brand-navy text-white px-6 py-5 flex items-center justify-between relative">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-brand-orange text-white rounded-md">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-white">
                    Request Instant Quotation
                  </h3>
                  <p className="text-xs text-slate-300">
                    Bsecure Custom Pricing & Site Assessment SLA
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              
              {/* Decorative accent top line */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-brand-orange" />
            </div>

            {/* Form body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="bg-orange-50/50 border border-orange-100 rounded-lg p-3 text-xs text-brand-navy-light flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Selected Package: </span>
                  <span className="font-bold text-brand-orange">{selectedPackageName}</span>
                  <p className="mt-0.5 text-slate-500">
                    SLA Triggers Active: 1-Hour Call Back & 24-Hour Site Survey Visit.
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-xs rounded border border-red-100 font-semibold">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                {/* Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Muhammad Sameer"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange text-sm text-brand-navy"
                  />
                </div>

                {/* Contact Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="name@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange text-sm text-brand-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 03700349043"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange text-sm text-brand-navy"
                    />
                  </div>
                </div>

                {/* Monthly Bill */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Average Monthly Electricity Bill (PKR) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-sm font-semibold text-slate-400">
                      PKR
                    </span>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 35000"
                      value={monthlyBill}
                      onChange={(e) => setMonthlyBill(e.target.value)}
                      className="w-full pl-12 pr-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange text-sm font-semibold text-brand-navy"
                    />
                  </div>
                </div>

                {/* Delivery/Site Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Installation Site Address *
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Complete address (e.g. Office No 613, Block 6, PECHS, Karachi)"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange text-sm text-brand-navy resize-none"
                  />
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="w-full mt-6 py-3 bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold rounded-md flex items-center justify-center gap-2 shadow-sm transition-all duration-200 cursor-pointer active:scale-98 hover:shadow"
              >
                Generate Official Proposal Ledger
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
