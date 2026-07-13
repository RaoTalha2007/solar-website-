import React, { useState } from "react";
import { Plus, Trash, Edit, Save, Tag, ShieldCheck, AlertCircle, RefreshCw, Layers } from "lucide-react";
import { Product } from "../../types";

interface AdminStoreProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
}

export default function AdminStore({ products, onAddProduct, onDeleteProduct }: AdminStoreProps) {
  // Lists
  const categoriesList = [
    "Solar Panels",
    "Inverters",
    "Batteries",
    "Mounting Structures",
    "Electrical Accessories"
  ];

  // Forms States
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Form Fields
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Solar Panels");
  const [price, setPrice] = useState("");
  const [specs, setSpecs] = useState("");
  const [image, setImage] = useState("");
  const [brand, setBrand] = useState("");
  const [stock, setStock] = useState("");
  const [status, setStatus] = useState<"In Stock" | "Low Stock" | "Out of Stock">("In Stock");
  const [discount, setDiscount] = useState("");
  const [featured, setFeatured] = useState(false);

  const resetForm = () => {
    setName("");
    setCategory("Solar Panels");
    setPrice("");
    setSpecs("");
    setImage("");
    setBrand("");
    setStock("");
    setStatus("In Stock");
    setDiscount("");
    setFeatured(false);
    setEditingProd(null);
    setIsAdding(false);
  };

  const handleEditClick = (prod: Product) => {
    setEditingProd(prod);
    setName(prod.name);
    setCategory(prod.category);
    setPrice(prod.price.toString());
    setSpecs(prod.specs);
    setImage(prod.image);
    setBrand(prod.brand || "");
    setStock(prod.stock ? prod.stock.toString() : "");
    setStatus(prod.status || "In Stock");
    setDiscount(prod.discount ? prod.discount.toString() : "");
    setFeatured(!!prod.featured);
    setIsAdding(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price || !specs.trim()) return;

    const priceNum = parseFloat(price);
    const stockNum = stock ? parseInt(stock) : 50;
    const discNum = discount ? parseFloat(discount) : 0;

    const targetId = editingProd ? editingProd.id : "prod-" + Date.now();
    const finalImage = image || "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&auto=format&fit=crop&q=60";

    const savedItem: Product = {
      id: targetId,
      name,
      category,
      price: priceNum,
      specs,
      image: finalImage,
      brand,
      stock: stockNum,
      status: stockNum === 0 ? "Out of Stock" : stockNum <= 15 ? "Low Stock" : "In Stock",
      featured,
      discount: discNum
    };

    onAddProduct(savedItem); // dbSaveProduct updates state in App.tsx
    resetForm();
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-6 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-orange" />
            Storefront Inventory controller
          </h2>
          <p className="text-xs text-slate-500">
            CRUD manage catalog products, allocate raw stocks, tag discounts, and highlight featured widgets.
          </p>
        </div>

        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="px-4 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Import New Product
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleFormSubmit} className="bg-slate-50 p-5 border border-slate-200 rounded-lg space-y-4">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <h3 className="text-xs font-bold uppercase text-brand-navy font-mono">
              {editingProd ? "Edit Product Specifications" : "Import Product Specs To Inventory"}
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
              <label className="block text-[9px] font-bold uppercase text-slate-500">Product Title *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Equipment Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              >
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Base Cost (PKR) *</label>
              <input
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Stock Count *</label>
              <input
                type="number"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Brand / Manufacturer</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Discount Amount (%)</label>
              <input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
                placeholder="e.g. 10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Product Image URL</label>
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded text-slate-600 font-mono"
                placeholder="https://images.unsplash.com/..."
              />
            </div>
            <div className="flex items-center gap-3 pt-5">
              <input
                type="checkbox"
                id="featured"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-brand-orange"
              />
              <label htmlFor="featured" className="text-xs font-bold uppercase text-brand-navy cursor-pointer">
                Feature on Public Shop
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[9px] font-bold uppercase text-slate-500">Technical Specifications *</label>
            <textarea
              required
              rows={3}
              value={specs}
              onChange={(e) => setSpecs(e.target.value)}
              className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              placeholder="e.g. 580W capacity, mono perc cell array, rust proof stand compatible..."
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1"
          >
            <Save className="w-4 h-4 text-brand-orange" /> Commit Stock To Inventory
          </button>
        </form>
      )}

      {/* Products list table */}
      <div className="overflow-x-auto border-2 border-slate-100 rounded-lg">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-[10px] font-mono font-bold uppercase text-slate-400 border-b border-slate-200">
              <th className="p-4">Item details</th>
              <th className="p-4">Category</th>
              <th className="p-4">Manufacturer</th>
              <th className="p-4">Sells Cost</th>
              <th className="p-4">Stock status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400 font-mono">
                  No products configured in database. Import items to show in catalog.
                </td>
              </tr>
            ) : (
              products.map((prod) => (
                <tr key={prod.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 flex items-center gap-3">
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="w-10 h-10 object-cover bg-slate-100 border border-slate-200"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <span className="font-bold text-brand-navy uppercase block max-w-xs truncate">{prod.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">ID: {prod.id}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 bg-slate-100 font-bold uppercase text-[9px] text-slate-600 rounded">
                      {prod.category}
                    </span>
                  </td>
                  <td className="p-4 font-bold text-slate-600">{prod.brand || "Bsecure"}</td>
                  <td className="p-4 font-bold font-mono text-brand-navy">
                    Rs. {prod.price.toLocaleString()}
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                      prod.stock && prod.stock > 15 
                        ? "bg-emerald-50 text-emerald-700" 
                        : prod.stock && prod.stock > 0 
                        ? "bg-amber-50 text-amber-700" 
                        : "bg-rose-50 text-rose-700"
                    }`}>
                      {prod.stock && prod.stock > 15 ? "In Stock" : prod.stock && prod.stock > 0 ? "Low Stock" : "Out of Stock"} ({prod.stock || 0})
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => handleEditClick(prod)}
                        className="p-1.5 bg-slate-100 hover:bg-brand-orange/10 hover:text-brand-orange text-slate-500 rounded transition-colors cursor-pointer"
                        title="Edit Spec"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteProduct(prod.id)}
                        className="p-1.5 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 text-slate-500 rounded transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
