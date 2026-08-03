import React, { useState, useEffect } from "react";
import { Plus, Trash, Edit, Save, ShieldAlert, Sparkles, AlertCircle, Cpu, ClipboardList } from "lucide-react";
import { SolarBundle, Product } from "../../types";
import { dbSaveBundle, dbDeleteBundle } from "../../lib/supabase";

interface AdminPackagesProps {
  bundles: SolarBundle[];
  products: Product[];
  onUpdateBundlePrice: (id: string, price: number, laborCost: number) => void;
  // Let's add full bundle save callback
  onSaveFullBundle?: (bundle: SolarBundle) => void;
}

export default function AdminPackages({ 
  bundles = [], 
  products = [], 
  onUpdateBundlePrice,
  onSaveFullBundle 
}: AdminPackagesProps) {
  const [editingBundle, setEditingBundle] = useState<SolarBundle | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Form Fields
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState("");
  const [laborCost, setLaborCost] = useState("0");
  const [transportationCost, setTransportationCost] = useState("0");
  const [installationCost, setInstallationCost] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [warranty, setWarranty] = useState("5");
  const [assignedProductIds, setAssignedProductIds] = useState<string[]>([]);
  const [customItemsText, setCustomItemsText] = useState("");

  // Live Auto-calculated cost
  const [autoPrice, setAutoPrice] = useState(0);

  // Recalculate automatic price in real-time
  useEffect(() => {
    let sum = 0;
    // Add up assigned products pricing
    assignedProductIds.forEach((pid) => {
      const prod = products.find(p => p.id === pid);
      if (prod) sum += prod.price;
    });

    // Add up overhead costs
    const labor = parseFloat(laborCost) || 0;
    const trans = parseFloat(transportationCost) || 0;
    const install = parseFloat(installationCost) || 0;
    const disc = parseFloat(discount) || 0;

    const computed = sum + labor + trans + install - disc;
    setAutoPrice(computed > 0 ? computed : 0);
  }, [assignedProductIds, laborCost, transportationCost, installationCost, discount, products]);

  const resetForm = () => {
    setName("");
    setCapacity("");
    setLaborCost("0");
    setTransportationCost("0");
    setInstallationCost("0");
    setDiscount("0");
    setWarranty("5");
    setAssignedProductIds([]);
    setCustomItemsText("");
    setEditingBundle(null);
    setIsAdding(false);
  };

  const handleEditClick = (bundle: SolarBundle) => {
    setEditingBundle(bundle);
    setName(bundle.name);
    setCapacity(bundle.capacity);
    setLaborCost(bundle.laborCost.toString());
    setTransportationCost(bundle.transportationCost?.toString() || "0");
    setInstallationCost(bundle.installationCost?.toString() || "0");
    setDiscount(bundle.discount?.toString() || "0");
    setWarranty(bundle.warrantyYears?.toString() || "5");
    setAssignedProductIds(bundle.linkedProducts || []);
    setCustomItemsText(bundle.items.join("\n"));
    setIsAdding(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !capacity.trim()) return;

    // Split custom items input
    const itemsArray = customItemsText
      .split("\n")
      .map(i => i.trim())
      .filter(i => i.length > 0);

    // If empty items, default list based on products
    if (itemsArray.length === 0) {
      assignedProductIds.forEach((pid) => {
        const prod = products.find(p => p.id === pid);
        if (prod) itemsArray.push(`1x ${prod.name} (${prod.category})`);
      });
      itemsArray.push("Professional System Grounding & Commissioning Support");
    }

    const finalBundle: SolarBundle = {
      id: editingBundle ? editingBundle.id : "bundle-" + Date.now(),
      name,
      capacity,
      price: autoPrice,
      laborCost: parseFloat(laborCost) || 0,
      transportationCost: parseFloat(transportationCost) || 0,
      installationCost: parseFloat(installationCost) || 0,
      discount: parseFloat(discount) || 0,
      warrantyYears: parseInt(warranty) || 5,
      items: itemsArray,
      linkedProducts: assignedProductIds
    };

    // Save using Supabase core API wrapper
    await dbSaveBundle(finalBundle);
    
    // Trigger callback to refresh central state
    if (onSaveFullBundle) {
      onSaveFullBundle(finalBundle);
    } else {
      onUpdateBundlePrice(finalBundle.id, finalBundle.price, finalBundle.laborCost);
    }
    
    // Live feedback reload window list
    resetForm();
    window.location.reload(); // Quick refresh to sync all package references across tabs
  };

  const handleProductToggle = (id: string) => {
    if (assignedProductIds.includes(id)) {
      setAssignedProductIds(assignedProductIds.filter(pid => pid !== id));
    } else {
      setAssignedProductIds([...assignedProductIds, id]);
    }
  };

  const handleDeleteBundle = async (id: string) => {
    if (confirm("Are you sure you want to delete this solar package tier?")) {
      await dbDeleteBundle(id);
      window.location.reload();
    }
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-6 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <Cpu className="w-5 h-5 text-brand-orange" />
            Solar Package design studio
          </h2>
          <p className="text-xs text-slate-500">
            Create or edit solar packages with auto-summed BOM lists, transportation logs, and labor overheads.
          </p>
        </div>

        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="px-4 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Build New Package
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleFormSubmit} className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <h3 className="text-xs font-bold uppercase text-brand-navy font-mono">
              {editingBundle ? "Edit Package Parameters" : "Draft New Solar Package Tier"}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-400 hover:text-rose-500 uppercase font-mono cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Package Display Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. 5kW Standard Hybrid"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-bold text-brand-navy"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">System Rating Capacity *</label>
              <input
                type="text"
                required
                placeholder="e.g. 5kW"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-bold font-mono"
              />
            </div>
          </div>

          {/* Pricing parameters row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-white p-3.5 border border-slate-200 rounded">
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Labor Fee (PKR)</label>
              <input
                type="number"
                value={laborCost}
                onChange={(e) => setLaborCost(e.target.value)}
                className="w-full bg-slate-50/50 px-2 py-1.5 border border-slate-200 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Logistics (PKR)</label>
              <input
                type="number"
                value={transportationCost}
                onChange={(e) => setTransportationCost(e.target.value)}
                className="w-full bg-slate-50/50 px-2 py-1.5 border border-slate-200 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Install Fee (PKR)</label>
              <input
                type="number"
                value={installationCost}
                onChange={(e) => setInstallationCost(e.target.value)}
                className="w-full bg-slate-50/50 px-2 py-1.5 border border-slate-200 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Promo Discount (PKR)</label>
              <input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full bg-slate-50/50 px-2 py-1.5 border border-slate-200 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <label className="block text-[8px] font-bold uppercase text-slate-400">Warranty Years</label>
              <input
                type="number"
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                className="w-full bg-slate-50/50 px-2 py-1.5 border border-slate-200 text-xs rounded font-mono"
              />
            </div>
          </div>

          {/* Core dynamic auto pricing panel */}
          <div className="p-4 bg-brand-navy text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-300">Automatic Price Calculation</span>
              <p className="text-[10px] text-slate-400">Sum of selected hardware products + labor + logistics + installation - discount</p>
            </div>
            <span className="text-xl sm:text-2xl font-black font-mono text-brand-orange">
              Rs. {autoPrice.toLocaleString("en-PK")}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Component Picker list */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Link Warehouse Products (adds to total price)</label>
              <div className="max-h-56 overflow-y-auto border border-slate-200 p-3 rounded bg-white space-y-2">
                {products.map((p) => {
                  const isChecked = assignedProductIds.includes(p.id);
                  return (
                    <div 
                      key={p.id} 
                      onClick={() => handleProductToggle(p.id)}
                      className={`p-2 border rounded flex items-center justify-between text-xs cursor-pointer select-none transition-colors ${
                        isChecked ? "border-brand-orange bg-orange-50/20" : "border-slate-100 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          readOnly
                          className="accent-brand-orange"
                        />
                        <span className="font-medium text-slate-700 truncate max-w-xs">{p.name}</span>
                      </div>
                      <span className="font-mono font-bold text-[11px] text-brand-navy">Rs. {p.price.toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Manual itemized cost BOM */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Custom Itemized BOM lines (One per line)</label>
              <textarea
                rows={7}
                value={customItemsText}
                onChange={(e) => setCustomItemsText(e.target.value)}
                className="w-full bg-white p-3 border border-slate-300 text-xs rounded font-medium"
                placeholder="e.g. 6x Longi 580W Panels&#10;1x Fixon 3kW Inverter&#10;Hot-Dipped Galvanized Stand&#10;Professional Commissioning SLA..."
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-3 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Save className="w-4.5 h-4.5" /> Deploy Custom Package Tier
          </button>
        </form>
      )}

      {/* Package listings summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {bundles.map((bundle) => (
          <div key={bundle.id} className="border-2 border-brand-navy p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">{bundle.capacity} Capacity</span>
                  <h3 className="font-black text-brand-navy text-base uppercase leading-tight mt-0.5">{bundle.name}</h3>
                </div>
                <span className="text-[10px] font-mono bg-orange-50 text-brand-orange px-2 py-0.5 font-bold rounded">
                  {bundle.warrantyYears || 5}Y Warranty
                </span>
              </div>

              <div className="py-2.5 border-y border-slate-100 flex items-baseline justify-between font-mono">
                <span className="text-xs text-slate-500 uppercase font-bold">Invoicing Sum:</span>
                <span className="text-lg font-black text-brand-navy">
                  Rs. {bundle.price.toLocaleString()}
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Checked Bill of Materials:</span>
                <ul className="text-[11px] text-slate-600 space-y-1 pl-1">
                  {bundle.items.slice(0, 4).map((item, idx) => (
                    <li key={idx} className="truncate">✓ {item}</li>
                  ))}
                  {bundle.items.length > 4 && (
                    <li className="text-[9px] text-slate-400 italic">and {bundle.items.length - 4} other items listed.</li>
                  )}
                </ul>
              </div>
            </div>

            <div className="flex gap-2 border-t border-slate-100 pt-3">
              <button
                onClick={() => handleEditClick(bundle)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer text-center"
              >
                Configure
              </button>
              <button
                onClick={() => handleDeleteBundle(bundle.id)}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold rounded cursor-pointer"
                title="Delete Package"
              >
                <Trash className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
