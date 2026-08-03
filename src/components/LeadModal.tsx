import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, ShieldCheck, FileText, ArrowRight, ArrowLeft, 
  User, MapPin, Building2, Zap, UploadCloud, CheckCircle2,
  Trash2, FileCode, Check
} from "lucide-react";
import { dbPublicUploadMedia } from "../lib/supabase";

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
    city: string;
    propertyType: string;
    electricalConfig: string;
    roofType: string;
    roofSize: string;
    connectedLoad: number;
    appliances: { name: string; quantity: number; load: number }[];
    attachments: { name: string; url: string; type: string }[];
    customerNotes?: string;
  }) => void;
}

interface ApplianceInput {
  name: string;
  quantity: number;
  wattage: number; // in Watts
}

export default function LeadModal({
  isOpen,
  onClose,
  selectedPackageId,
  selectedPackageName,
  packagePrice,
  onSubmit
}: LeadModalProps) {
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  // Form States - Step 1: Contact
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Karachi");
  const [address, setAddress] = useState("");

  // Form States - Step 2: Property & Roof
  const [propertyType, setPropertyType] = useState("Residential");
  const [electricalConfig, setElectricalConfig] = useState("Single Phase");
  const [roofType, setRoofType] = useState("Concrete");
  const [roofSize, setRoofSize] = useState("");

  // Form States - Step 3: Appliance Sizing
  const [monthlyBill, setMonthlyBill] = useState("");
  const [appliances, setAppliances] = useState<ApplianceInput[]>([
    { name: "Ceiling Fans", quantity: 5, wattage: 80 },
    { name: "LED Lights", quantity: 10, wattage: 15 },
    { name: "Inverter AC (1.5 Ton)", quantity: 1, wattage: 1500 },
    { name: "Refrigerator", quantity: 1, wattage: 350 },
    { name: "Water Pump (1 HP)", quantity: 1, wattage: 746 },
    { name: "Deep Freezer", quantity: 0, wattage: 400 },
    { name: "Electric Geyser", quantity: 0, wattage: 2000 },
    { name: "UPS", quantity: 0, wattage: 500 }
  ]);

  // Form States - Step 4: Attachments & Notes
  const [customerNotes, setCustomerNotes] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; url: string; type: string }[]>([]);

  // Calculate connected load in kW
  const totalConnectedLoadWatts = appliances.reduce(
    (sum, app) => sum + app.quantity * app.wattage,
    0
  );
  const connectedLoadKW = parseFloat((totalConnectedLoadWatts / 1000).toFixed(2));

  // Cities selection
  const PAKISTAN_CITIES = [
    "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Peshawar", 
    "Quetta", "Multan", "Faisalabad", "Sialkot", "Gujranwala", "Other"
  ];

  const handleApplianceChange = (index: number, val: number) => {
    const updated = [...appliances];
    updated[index].quantity = Math.max(0, val);
    setAppliances(updated);
  };

  const handleCustomApplianceAdd = () => {
    setAppliances([
      ...appliances,
      { name: "Custom Appliance", quantity: 1, wattage: 100 }
    ]);
  };

  const handleCustomApplianceNameChange = (index: number, newName: string) => {
    const updated = [...appliances];
    updated[index].name = newName;
    setAppliances(updated);
  };

  const handleCustomApplianceWattChange = (index: number, newWatt: number) => {
    const updated = [...appliances];
    updated[index].wattage = Math.max(1, newWatt);
    setAppliances(updated);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError("");

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Convert to base64
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (error) => reject(error);
        });

        // Call our public upload helper
        const result = await dbPublicUploadMedia(file.name, file.type, "Lead Attachments", base64);
        if (result && result.url) {
          setUploadedFiles(prev => [
            ...prev,
            { name: file.name, url: result.url, type: file.type }
          ]);
        } else {
          throw new Error("Failed to upload " + file.name);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to upload attachment: " + (err.message || "Unknown error"));
    } finally {
      setUploading(false);
    }
  };

  const removeUploadedFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const validateStep = (currentStep: number) => {
    setError("");
    if (currentStep === 1) {
      if (!name.trim()) return "Please enter your full name.";
      if (!email.trim() || !email.includes("@")) return "Please enter a valid email address.";
      if (!phone.trim()) return "Please enter your contact number.";
      
      const cleanPhone = phone.replace(/[^0-9+]/g, "");
      if (cleanPhone.length < 10) return "Please enter a valid Pakistani mobile number (e.g. 03001234567).";
      if (!address.trim()) return "Please provide your installation site address.";
    }

    if (currentStep === 2) {
      if (!roofSize.trim() || parseInt(roofSize) <= 0) return "Please specify your estimated roof size.";
    }

    if (currentStep === 3) {
      if (!monthlyBill) return "Please provide an estimate of your current monthly bill (PKR).";
      const billNum = parseFloat(monthlyBill);
      if (isNaN(billNum) || billNum <= 0) return "Please enter a valid electricity bill amount.";
      if (connectedLoadKW <= 0) return "At least one appliance must be configured to estimate load requirements.";
    }

    return "";
  };

  const handleNextStep = () => {
    const validationError = validateStep(step);
    if (validationError) {
      setError(validationError);
      return;
    }
    setStep(prev => prev + 1);
  };

  const handlePrevStep = () => {
    setError("");
    setStep(prev => prev - 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateStep(3); // Double-check calculations step
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    
    // Submit clean payload mapping exactly to system expectations
    onSubmit({
      name,
      email,
      phone: phone.replace(/[^0-9+]/g, ""),
      address,
      monthlyBill: parseFloat(monthlyBill),
      city,
      propertyType,
      electricalConfig,
      roofType,
      roofSize: roofSize + " sq ft",
      connectedLoad: connectedLoadKW,
      appliances: appliances
        .filter(a => a.quantity > 0)
        .map(a => ({ name: a.name, quantity: a.quantity, load: a.wattage })),
      attachments: uploadedFiles,
      customerNotes
    });

    // Reset Form
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setRoofSize("");
    setMonthlyBill("");
    setCustomerNotes("");
    setUploadedFiles([]);
    setStep(1);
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
            className="relative bg-white w-full max-w-2xl rounded-xl shadow-2xl border border-slate-100 overflow-hidden z-10 flex flex-col max-h-[90vh]"
          >
            {/* Top Accent Accent Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-brand-orange" />

            {/* Header */}
            <div className="bg-brand-navy text-white px-6 py-5 flex items-center justify-between relative mt-1.5">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-brand-orange text-white rounded-md">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-white">
                    Request Solar Proposal
                  </h3>
                  <p className="text-xs text-slate-300">
                    Bsecure Custom Engineering Sizing & Commercial Quotation
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1 rounded-full hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Progress Steps Header Indicators */}
            <div className="bg-slate-50 border-b border-slate-100 px-6 py-3.5 flex items-center justify-between text-xs text-slate-400 font-medium select-none">
              <div className="flex items-center gap-1.5 font-bold">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-brand-navy text-white' : 'bg-slate-200 text-slate-500'}`}>1</span>
                <span className={step === 1 ? 'text-brand-navy' : ''}>Contact</span>
              </div>
              <div className="h-px bg-slate-200 flex-1 mx-4" />
              <div className="flex items-center gap-1.5 font-bold">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-brand-navy text-white' : 'bg-slate-200 text-slate-500'}`}>2</span>
                <span className={step === 2 ? 'text-brand-navy' : ''}>Site specs</span>
              </div>
              <div className="h-px bg-slate-200 flex-1 mx-4" />
              <div className="flex items-center gap-1.5 font-bold">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-brand-navy text-white' : 'bg-slate-200 text-slate-500'}`}>3</span>
                <span className={step === 3 ? 'text-brand-navy' : ''}>Load calc</span>
              </div>
              <div className="h-px bg-slate-200 flex-1 mx-4" />
              <div className="flex items-center gap-1.5 font-bold">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center ${step >= 4 ? 'bg-brand-navy text-white' : 'bg-slate-200 text-slate-500'}`}>4</span>
                <span className={step === 4 ? 'text-brand-navy' : ''}>Attachments</span>
              </div>
            </div>

            {/* Form body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-xs rounded border border-red-100 font-semibold flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-red-600 rounded-full shrink-0" />
                  {error}
                </div>
              )}

              {/* Package Sticky Badge */}
              <div className="bg-orange-50 border border-orange-100 rounded-lg p-3 text-xs text-brand-navy flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Engineering Target: </span>
                  <span className="font-bold text-brand-orange">{selectedPackageName}</span>
                  <p className="mt-0.5 text-slate-500">
                    Your answers will help our engineers customize components, structure height, and logistics for this capacity.
                  </p>
                </div>
              </div>

              {/* STEP 1: CONTACT INFO */}
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2 text-brand-navy font-display font-semibold text-sm pb-1 border-b border-slate-100">
                    <User className="w-4 h-4 text-brand-orange" />
                    <span>Personal Profile & Location Details</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Muhammad Sameer"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm text-brand-navy font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 03700349043"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm text-brand-navy font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="sameer@domain.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm text-brand-navy font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Target City *
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm text-brand-navy font-semibold bg-white"
                      >
                        {PAKISTAN_CITIES.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Installation Site Address *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Complete street address (e.g. Office No 613, Progressive Centre, main Shahrah-e-Faisal, PECHS, Karachi)"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm text-brand-navy resize-none font-medium"
                    />
                  </div>
                </motion.div>
              )}

              {/* STEP 2: PROPERTY & ROOF SPECS */}
              {step === 2 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2 text-brand-navy font-display font-semibold text-sm pb-1 border-b border-slate-100">
                    <Building2 className="w-4 h-4 text-brand-orange" />
                    <span>Property Classification & Engineering Context</span>
                  </div>

                  {/* Grid of Radio Selection Cards */}
                  <div className="space-y-4">
                    {/* Property Type */}
                    <div>
                      <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Property Classification
                      </span>
                      <div className="grid grid-cols-3 gap-2.5">
                        {["Residential", "Commercial", "Industrial"].map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setPropertyType(type)}
                            className={`p-3.5 border rounded-lg text-center font-bold text-xs transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                              propertyType === type
                                ? "border-brand-orange bg-orange-50/40 text-brand-navy"
                                : "border-slate-200 hover:border-slate-300 text-slate-600 bg-white"
                            }`}
                          >
                            <span className="capitalize">{type}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Phase Configuration */}
                    <div>
                      <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Utility Connection Phase
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {["Single Phase", "Three Phase"].map((phase) => (
                          <button
                            key={phase}
                            type="button"
                            onClick={() => setElectricalConfig(phase)}
                            className={`p-3.5 border rounded-lg text-center font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                              electricalConfig === phase
                                ? "border-brand-orange bg-orange-50/40 text-brand-navy"
                                : "border-slate-200 hover:border-slate-300 text-slate-600 bg-white"
                            }`}
                          >
                            <Zap className={`w-3.5 h-3.5 ${electricalConfig === phase ? "text-brand-orange" : "text-slate-400"}`} />
                            <span>{phase}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Roof Type Selection */}
                    <div>
                      <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Roof Surface Structural Type
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {["Concrete", "Metallic Sheet", "Slate Tile", "Other"].map((rType) => (
                          <button
                            key={rType}
                            type="button"
                            onClick={() => setRoofType(rType)}
                            className={`py-3 px-2 border rounded-lg text-center font-bold text-xs transition-all cursor-pointer block ${
                              roofType === rType
                                ? "border-brand-orange bg-orange-50/40 text-brand-navy"
                                : "border-slate-200 hover:border-slate-300 text-slate-500 bg-white"
                            }`}
                          >
                            {rType}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Roof size */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Estimated Clear Roof Space (Square Feet) *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          required
                          min="50"
                          placeholder="e.g. 1200"
                          value={roofSize}
                          onChange={(e) => setRoofSize(e.target.value)}
                          className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm font-semibold text-brand-navy"
                        />
                        <span className="absolute right-4 top-2.5 text-xs font-bold text-slate-400 font-mono">
                          SQ FT
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                        * A typical 3kW system requires ~250-300 sq ft, while a 5kW system requires ~400-500 sq ft of shadow-free rooftop space.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: DETAILED LOAD PROFILING */}
              {step === 3 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2 text-brand-navy font-display font-semibold text-sm pb-1 border-b border-slate-100 justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-brand-orange" />
                      <span>Appliance Sizing Load Profiler</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Calculated Connected Load</span>
                      <span className="text-sm font-bold text-brand-orange font-mono">{connectedLoadKW} kW</span>
                    </div>
                  </div>

                  {/* Monthly Bill Input */}
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/60 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Average Monthly Electricity Bill (PKR) *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">
                          PKR
                        </span>
                        <input
                          type="number"
                          required
                          min="1"
                          placeholder="e.g. 45000"
                          value={monthlyBill}
                          onChange={(e) => setMonthlyBill(e.target.value)}
                          className="w-full pl-12 pr-4 py-2 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm font-bold text-brand-navy"
                        />
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 leading-relaxed">
                      We match your peak connected load of <strong className="text-brand-navy">{connectedLoadKW} kW</strong> against your bills to ensure the recommended inverter/solar layout handles your daily spikes safely.
                    </div>
                  </div>

                  {/* Appliances list editor */}
                  <div className="space-y-2 max-h-[250px] overflow-y-auto pr-2 divide-y divide-slate-100">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider pb-1">
                      Configure Operating Appliances
                    </span>

                    {appliances.map((app, index) => (
                      <div key={index} className="flex items-center justify-between py-2.5 gap-4">
                        <div className="flex-1 min-w-0">
                          {app.name === "Custom Appliance" ? (
                            <input
                              type="text"
                              value={app.name}
                              onChange={(e) => handleCustomApplianceNameChange(index, e.target.value)}
                              className="text-xs font-bold text-brand-navy border-b border-dashed border-slate-300 focus:outline-none focus:border-brand-orange bg-transparent py-0.5"
                            />
                          ) : (
                            <span className="text-xs font-bold text-brand-navy block truncate">{app.name}</span>
                          )}
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-slate-400 font-mono">Load:</span>
                            <input
                              type="number"
                              disabled={app.name !== "Custom Appliance"}
                              value={app.wattage}
                              onChange={(e) => handleCustomApplianceWattChange(index, parseInt(e.target.value) || 1)}
                              className="w-12 text-[10px] font-bold text-slate-500 font-mono border-b border-transparent focus:outline-none focus:border-brand-orange bg-transparent text-left py-0 isDisabled:opacity-80"
                            />
                            <span className="text-[10px] text-slate-400 font-mono">Watts</span>
                          </div>
                        </div>

                        {/* Quantity Counter controls */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleApplianceChange(index, app.quantity - 1)}
                            className="w-6 h-6 rounded border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 cursor-pointer text-xs font-bold"
                          >
                            -
                          </button>
                          <span className="w-8 text-center text-xs font-bold text-brand-navy font-mono">
                            {app.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleApplianceChange(index, app.quantity + 1)}
                            className="w-6 h-6 rounded border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 cursor-pointer text-xs font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleCustomApplianceAdd}
                    className="text-xs font-semibold text-brand-orange hover:text-brand-orange-hover flex items-center gap-1 cursor-pointer"
                  >
                    + Add Custom Appliance Load
                  </button>
                </motion.div>
              )}

              {/* STEP 4: ATTACHMENTS & CUSTOMER NOTES */}
              {step === 4 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2 text-brand-navy font-display font-semibold text-sm pb-1 border-b border-slate-100">
                    <UploadCloud className="w-4 h-4 text-brand-orange" />
                    <span>Rooftop Layout Drawings & Electrical DB Board Panels</span>
                  </div>

                  {/* Drag and Drop Container */}
                  <div className="border-2 border-dashed border-slate-200 rounded-lg p-5 text-center bg-slate-50 hover:bg-slate-100/50 hover:border-brand-orange/40 transition-all relative">
                    <input
                      type="file"
                      multiple
                      accept="image/*,application/pdf"
                      onChange={handleFileUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      disabled={uploading}
                    />
                    <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
                    <span className="block text-xs font-bold text-brand-navy mb-1">
                      {uploading ? "Uploading materials..." : "Drag & Drop or Click to Upload Layouts"}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      Supports PNG, JPG, PDF (Max 10MB per file)
                    </span>
                  </div>

                  {/* List of uploaded items */}
                  {uploadedFiles.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Uploaded Documents ({uploadedFiles.length})
                      </span>
                      <div className="grid grid-cols-1 gap-2">
                        {uploadedFiles.map((file, i) => (
                          <div key={i} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileCode className="w-4 h-4 text-brand-orange shrink-0" />
                              <span className="font-semibold text-brand-navy truncate">{file.name}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeUploadedFile(i)}
                              className="p-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Customer Notes */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Additional Engineering Request Instructions
                    </label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Roof is on the 4th floor. Raised structure of 8 feet is required to clear shade from the adjacent block."
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-orange/10 focus:border-brand-orange text-sm text-brand-navy resize-none font-medium"
                    />
                  </div>
                </motion.div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-4 py-2 border border-slate-200 hover:bg-white text-slate-600 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-5 py-2.5 bg-brand-navy hover:bg-slate-800 text-white text-xs font-bold rounded-md flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                >
                  Continue Sizing S.L.A
                  <ArrowRight className="w-3.5 h-3.5 text-brand-orange" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-6 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold rounded-md flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-brand-orange/10"
                >
                  <Check className="w-4 h-4" />
                  Submit Engineering Request
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
