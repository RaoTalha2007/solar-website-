import React, { useState } from "react";
import { 
  FileText, Plus, Trash, Save, CheckCircle, XCircle, Share2, 
  MessageSquare, DollarSign, Printer, ArrowRight, Eye, ClipboardCheck 
} from "lucide-react";
import { Quotation as BaseQuotation, Lead, Product } from "../../types";

export interface Quotation {
  id: string;
  quotationNo: string;
  leadId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: string;
  bundleId?: string;
  bundleName?: string;
  basePrice?: number;
  laborCost?: number;
  transportationCost?: number;
  installationCost?: number;
  discountAmount?: number;
  totalPrice: number;
  status: "Draft" | "Pending Approval" | "Approved" | "Rejected" | "Sent" | "Declined" | any;
  items: string[];
  notes?: string;
  created_at: string;
  updated_at?: string;
  subtotal?: number;
  tax?: number;
  discount?: number;
  downPaymentPercent?: number;
  validityDays?: number;
}

interface AdminQuotationsProps {
  quotations: Quotation[];
  leads: Lead[];
  products: Product[];
  onAddQuotation: (quote: Quotation) => void;
  onUpdateQuoteStatus?: (id: string, status: "Draft" | "Sent" | "Approved" | "Rejected" | "Declined" | any) => void;
  onDeleteQuotation: (id: string) => void;
}

export default function AdminQuotations({
  quotations,
  leads,
  products,
  onAddQuotation,
  onUpdateQuoteStatus,
  onDeleteQuotation
}: AdminQuotationsProps) {
  
  const [isAdding, setIsAdding] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // Form states
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [items, setItems] = useState<{ name: string; qty: number; price: number }[]>([
    { name: "5kW Hybrid Solar Inverter (Tier-1 IP65)", qty: 1, price: 185000 },
    { name: "580W Mono-PERC Solar Panels", qty: 10, price: 34000 }
  ]);
  const [taxRate, setTaxRate] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [downPayment, setDownPayment] = useState("50"); // e.g. 50%
  const [notes, setNotes] = useState("Validity: 7 days due to PKR market fluctuations.");

  // Temporary item to add to the invoice
  const [tempItemName, setTempItemName] = useState("");
  const [tempItemPrice, setTempItemPrice] = useState("");
  const [tempItemQty, setTempItemQty] = useState("1");

  // Selection for active invoice view modal
  const [activeViewQuote, setActiveViewQuote] = useState<Quotation | null>(null);

  const resetForm = () => {
    setSelectedLead(null);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setItems([
      { name: "5kW Hybrid Solar Inverter (Tier-1 IP65)", qty: 1, price: 185000 },
      { name: "580W Mono-PERC Solar Panels", qty: 10, price: 34000 }
    ]);
    setTaxRate("0");
    setDiscount("0");
    setDownPayment("50");
    setNotes("Validity: 7 days due to PKR market fluctuations.");
    setIsAdding(false);
  };

  const handleSelectLead = (lead: Lead) => {
    setSelectedLead(lead);
    setCustomerName(lead.name);
    setCustomerPhone(lead.phone);
    setCustomerEmail(lead.email || "");
    
    // Auto populate default components
    if (lead.packageName.includes("3kW")) {
      setItems([
        { name: "3kW Smart Hybrid Inverter", qty: 1, price: 125000 },
        { name: "580W Mono-PERC Panels", qty: 6, price: 34000 },
        { name: "Installation & System Grounding", qty: 1, price: 45000 }
      ]);
    } else if (lead.packageName.includes("5kW")) {
      setItems([
        { name: "5kW Smart Hybrid Inverter", qty: 1, price: 185000 },
        { name: "580W Mono-PERC Panels", qty: 10, price: 34000 },
        { name: "Installation & System Grounding", qty: 1, price: 55000 }
      ]);
    } else {
      setItems([
        { name: "2kW On-Grid Inverter", qty: 1, price: 85000 },
        { name: "580W Mono-PERC Panels", qty: 4, price: 34000 },
        { name: "Installation & Mounting Structure", qty: 1, price: 35000 }
      ]);
    }
  };

  const handleAddInvoiceItem = () => {
    if (!tempItemName.trim() || !tempItemPrice) return;
    setItems([
      ...items,
      {
        name: tempItemName,
        price: parseFloat(tempItemPrice) || 0,
        qty: parseInt(tempItemQty) || 1
      }
    ]);
    setTempItemName("");
    setTempItemPrice("");
    setTempItemQty("1");
  };

  const handleRemoveInvoiceItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleSaveQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || items.length === 0) return;

    // Calculations
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const taxValue = subtotal * (parseFloat(taxRate) / 100);
    const discValue = parseFloat(discount) || 0;
    const finalTotal = subtotal + taxValue - discValue;

    const newQuote: Quotation = {
      id: "quote-" + Date.now(),
      quotationNo: "BSEC-Q" + Math.floor(1000 + Math.random() * 9000),
      leadId: selectedLead?.id,
      customerName,
      customerPhone,
      customerEmail,
      items: items.map(i => `${i.qty}x ${i.name} (@ Rs. ${i.price.toLocaleString()})`),
      subtotal,
      tax: taxValue,
      discount: discValue,
      totalPrice: finalTotal,
      status: "Draft",
      created_at: new Date().toISOString(),
      downPaymentPercent: parseInt(downPayment) || 50,
      validityDays: 7,
      notes
    };

    onAddQuotation(newQuote);
    resetForm();
  };

  // WhatsApp Dispatch prefilled link builder
  const getWhatsAppLink = (quote: Quotation) => {
    const cleanPhone = quote.customerPhone.replace(/[^0-9]/g, "");
    // Default to PK prefix if needed
    const formattedPhone = cleanPhone.startsWith("0") ? "92" + cleanPhone.slice(1) : cleanPhone;
    
    const message = `Dear ${quote.customerName},\n\nThis is Bsecure Engineering Karachi. We have compiled your commercial quotation summary:\n\n*Quotation No:* ${quote.quotationNo}\n*Invoiced Amount:* Rs. ${quote.totalPrice.toLocaleString()}\n*Down Payment Required:* ${quote.downPaymentPercent || 50}%\n\n*Components:* \n${quote.items.map(i => `• ${i}`).join("\n")}\n\nOur certified surveyor can mobilize for structural check today. Kindly tap the link to review detailed blueprint parameters.\n\nWarm regards,\nSales Operations Desk\nBsecure Engineering Pakistan\n+92-21-3454232`;
    
    return `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-orange" />
            Invoicing & Commercial Quotations Hub
          </h2>
          <p className="text-xs text-slate-500">
            Generate itemized estimations, adjust Federal taxes, check margins, and dispatch WhatsApp sales guidelines.
          </p>
        </div>

        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="px-4 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Draft Proposal
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleSaveQuotation} className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <h3 className="text-xs font-bold uppercase text-brand-navy font-mono">
              Draft Quotation Invoice
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-400 hover:text-rose-500 uppercase font-mono cursor-pointer"
            >
              Cancel Draft
            </button>
          </div>

          {/* Step 1: Pick CRM Lead */}
          <div className="space-y-1">
            <label className="block text-[9px] font-bold uppercase text-slate-500">Pick Pending Client from CRM Pipeline (Auto-populates coordinates)</label>
            <div className="flex flex-wrap gap-1.5">
              {leads.filter(l => l.status !== "Converted").map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => handleSelectLead(l)}
                  className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer border ${
                    selectedLead?.id === l.id 
                      ? "bg-brand-navy text-white border-brand-navy" 
                      : "bg-white text-slate-600 border-slate-200 hover:border-brand-orange hover:text-brand-orange"
                  }`}
                >
                  {l.name} ({l.packageName})
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Client Profile */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-400">Client Name *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-400">Contact Number *</label>
              <input
                type="text"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-400">Email Address</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded"
              />
            </div>
          </div>

          {/* Step 3: Itemized Editor */}
          <div className="space-y-2 border-t pt-3">
            <span className="block text-[10px] font-bold uppercase text-slate-500">Invoice Items Bill of Materials</span>
            
            {/* Added list */}
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {items.map((it, idx) => (
                <div key={idx} className="p-2 border border-slate-100 bg-white flex justify-between items-center text-xs">
                  <div className="font-semibold text-slate-700">
                    {it.qty}x {it.name} <span className="text-[10px] font-normal text-slate-400">(@ Rs. {it.price.toLocaleString()})</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="font-bold text-brand-navy">Rs. {(it.price * it.qty).toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveInvoiceItem(idx)}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick append input */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-white p-2 border border-slate-200">
              <input
                type="text"
                placeholder="Item name / specs description..."
                value={tempItemName}
                onChange={(e) => setTempItemName(e.target.value)}
                className="p-1 border border-slate-300 text-xs rounded sm:col-span-2"
              />
              <input
                type="number"
                placeholder="Unit Price (PKR)"
                value={tempItemPrice}
                onChange={(e) => setTempItemPrice(e.target.value)}
                className="p-1 border border-slate-300 text-xs rounded font-mono"
              />
              <div className="flex gap-1.5">
                <input
                  type="number"
                  placeholder="Qty"
                  value={tempItemQty}
                  onChange={(e) => setTempItemQty(e.target.value)}
                  className="p-1 border border-slate-300 text-xs rounded w-16 text-center font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddInvoiceItem}
                  className="px-3 bg-brand-navy hover:bg-brand-navy/90 text-white text-[10px] font-bold uppercase rounded cursor-pointer"
                >
                  Append
                </button>
              </div>
            </div>
          </div>

          {/* Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 border-t pt-3">
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Federal Tax rate (%)</label>
              <input
                type="number"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Discounts Deduction (PKR)</label>
              <input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Down Payment %</label>
              <input
                type="number"
                value={downPayment}
                onChange={(e) => setDownPayment(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Memo Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Save className="w-4 h-4" /> Save & Generate Invoice Proposal
          </button>
        </form>
      )}

      {/* Grid listing */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {quotations.map((quote) => (
          <div key={quote.id} className="border-2 border-brand-navy p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-mono text-[10px] font-bold text-brand-navy block">{quote.quotationNo}</span>
                  <h3 className="font-black text-brand-navy text-sm uppercase block truncate max-w-[150px] mt-0.5">{quote.customerName}</h3>
                </div>
                <span className={`px-2 py-0.5 text-[9px] font-mono font-bold uppercase rounded ${
                  quote.status === "Approved" 
                    ? "bg-emerald-100 text-emerald-800" 
                    : quote.status === "Draft" 
                    ? "bg-slate-100 text-slate-700" 
                    : "bg-blue-100 text-blue-800"
                }`}>
                  {quote.status}
                </span>
              </div>

              <div className="py-2 bg-slate-50 border border-slate-100 text-center font-mono">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Invoiced PKR</span>
                <span className="text-base font-black text-brand-navy">
                  Rs. {quote.totalPrice.toLocaleString("en-PK")}
                </span>
              </div>

              <div className="text-[11px] text-slate-500 space-y-1">
                <span className="font-bold text-[9px] uppercase tracking-wider text-slate-400 block">Linked Items:</span>
                <ul className="space-y-0.5 max-h-24 overflow-y-auto pl-1">
                  {quote.items.map((it, idx) => (
                    <li key={idx} className="truncate">• {it}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              {/* WhatsApp direct dispatch button */}
              <a
                href={getWhatsAppLink(quote)}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2 bg-[#25d366] hover:bg-[#128c7e] text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-xs"
              >
                <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Invoice
              </a>

              <div className="flex gap-2">
                <button
                  onClick={() => setActiveViewQuote(quote)}
                  className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer text-center flex items-center justify-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Specs
                </button>

                {quote.status !== "Approved" && (
                  <button
                    onClick={() => onUpdateQuoteStatus(quote.id, "Approved")}
                    className="px-3.5 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase rounded cursor-pointer"
                    title="Approve & Lock Invoice"
                  >
                    Approve
                  </button>
                )}

                <button
                  onClick={() => onDeleteQuotation(quote.id)}
                  className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded cursor-pointer"
                  title="Delete proposal"
                >
                  <Trash className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Preview Invoice Details Modal overlay */}
      {activeViewQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-navy/70 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl p-6 shadow-2xl space-y-4 border-t-4 border-brand-orange text-slate-800">
            <div className="flex justify-between items-center border-b pb-2">
              <div>
                <span className="font-mono text-[10px] font-bold text-slate-400">Proposal Summary</span>
                <h3 className="font-black text-brand-navy text-sm uppercase">{activeViewQuote.quotationNo}</h3>
              </div>
              <button 
                onClick={() => setActiveViewQuote(null)}
                className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Close Invoice
              </button>
            </div>

            <div className="space-y-3 font-mono text-[11px]">
              <div className="grid grid-cols-2 gap-2 border-b pb-2 text-slate-600">
                <div>
                  <span className="block text-[9px] font-bold uppercase text-slate-400">Client Info</span>
                  <p className="font-bold text-slate-800">{activeViewQuote.customerName}</p>
                  <p>Ph: {activeViewQuote.customerPhone}</p>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] font-bold uppercase text-slate-400">Dispatch Details</span>
                  <p>Date: {new Date(activeViewQuote.created_at).toLocaleDateString()}</p>
                  <p>Validity: {activeViewQuote.validityDays} Days</p>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-1.5">
                <span className="block text-[9px] font-bold uppercase text-slate-400">Itemized Breakdown</span>
                <div className="space-y-1">
                  {activeViewQuote.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between border-b border-slate-100 pb-1 text-slate-700">
                      <span>{it}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Invoicing summary */}
              <div className="space-y-1 border-t pt-2 text-right text-slate-600">
                <p>Subtotal: Rs. {activeViewQuote.subtotal?.toLocaleString() || activeViewQuote.totalPrice.toLocaleString()}</p>
                {activeViewQuote.tax > 0 && <p>Taxes & Duties: Rs. {activeViewQuote.tax.toLocaleString()}</p>}
                {activeViewQuote.discount > 0 && <p>Discounts: -Rs. {activeViewQuote.discount.toLocaleString()}</p>}
                <p className="text-sm font-black text-brand-navy pt-1 border-t">
                  Grand Total Invoiced: Rs. {activeViewQuote.totalPrice.toLocaleString()}
                </p>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-[10px] space-y-1 leading-relaxed rounded">
                <span className="font-bold uppercase block">Down-payment Milestone Requirements:</span>
                <p>
                  A <b>{activeViewQuote.downPaymentPercent || 50}% down payment</b> is mandatory to activate equipment warehouse reservation. Remainder is payable upon system mounting & testing commissioning.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
