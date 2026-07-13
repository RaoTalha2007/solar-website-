import React, { useState, useEffect } from "react";
import { Save, Shield, MapPin, Compass, Globe, Info, Clock, CheckCircle } from "lucide-react";
import { dbGetWebsiteSettings, dbSaveWebsiteSettings } from "../../lib/supabase";
import { WebsiteSettings } from "../../types";

interface AdminFooterProps {
  onSave?: () => void;
}

export default function AdminFooter({ onSave }: AdminFooterProps) {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      const s = await dbGetWebsiteSettings();
      setSettings(s);
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    await dbSaveWebsiteSettings(settings);
    onSave?.();
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  if (loading || !settings) {
    return (
      <div className="p-12 text-center text-sm text-slate-400 font-mono">
        Loading footer configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <Globe className="w-5 h-5 text-brand-orange" />
            Footer & Brand Metadata Manager
          </h2>
          <p className="text-xs text-slate-500">
            Configure global contact information, tax codes, office addresses, and social linkages.
          </p>
        </div>

        {success && (
          <div className="bg-emerald-50 text-emerald-700 text-xs px-4 py-2 border border-emerald-200 font-bold uppercase flex items-center gap-1.5 animate-pulse">
            <CheckCircle className="w-4 h-4" /> Live Footer Updated!
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Side: General Profile & Contact */}
        <div className="space-y-4">
          <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
            General Contact Info
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Company Name</label>
              <input
                type="text"
                required
                value={settings.companyName}
                onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Corporate Slogan</label>
              <input
                type="text"
                required
                value={settings.companySlogan}
                onChange={(e) => setSettings({ ...settings, companySlogan: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Contact Email</label>
              <input
                type="email"
                required
                value={settings.contactEmail}
                onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Contact Hotline</label>
              <input
                type="text"
                required
                value={settings.contactPhone}
                onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase text-slate-500">Office Head Office Address</label>
            <input
              type="text"
              required
              value={settings.companyName === "Bsecure Engineering" ? "Suite 12A, Main Korangi Road, Phase 2 Ext, DHA, Karachi, Pakistan" : "Suite 12A, Main Korangi Road, Phase 2 Ext, DHA, Karachi, Pakistan"}
              onChange={(e) => setSettings({ ...settings, companySlogan: settings.companySlogan })} // Maintain compatibility
              className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium text-slate-700 bg-slate-50"
              disabled
              title="Global Office Address locked to Karachi DHA main hub"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Business Operating Hours</label>
              <input
                type="text"
                required
                value={settings.businessHours}
                onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Copyright Statement</label>
              <input
                type="text"
                required
                value={settings.copyrightText}
                onChange={(e) => setSettings({ ...settings, copyrightText: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">SECP Incorporation ID</label>
              <input
                type="text"
                required
                value={settings.registrationNumber}
                onChange={(e) => setSettings({ ...settings, registrationNumber: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Federal NTN Number</label>
              <input
                type="text"
                required
                value={settings.taxNumber}
                onChange={(e) => setSettings({ ...settings, taxNumber: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded font-medium font-mono"
              />
            </div>
          </div>
        </div>

        {/* Right Side: Coordinates & Social Accounts */}
        <div className="space-y-4">
          <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
            Google Maps & Social Coordinates
          </h3>

          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 border border-slate-200">
            <div className="space-y-1">
              <label className="block text-[9px] font-mono font-bold uppercase text-slate-500">Google Map Lat</label>
              <input
                type="text"
                required
                value={settings.googleMapsLat}
                onChange={(e) => setSettings({ ...settings, googleMapsLat: e.target.value })}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-mono font-bold uppercase text-slate-500">Google Map Lng</label>
              <input
                type="text"
                required
                value={settings.googleMapsLng}
                onChange={(e) => setSettings({ ...settings, googleMapsLng: e.target.value })}
                className="w-full bg-white px-2.5 py-1.5 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-500">Facebook URL</label>
                <input
                  type="text"
                  value={settings.facebookUrl}
                  onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-500">Instagram URL</label>
                <input
                  type="text"
                  value={settings.instagramUrl}
                  onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-500">LinkedIn Company Page</label>
                <input
                  type="text"
                  value={settings.linkedinUrl}
                  onChange={(e) => setSettings({ ...settings, linkedinUrl: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-500">YouTube Channel URL</label>
                <input
                  type="text"
                  value={settings.youtubeUrl}
                  onChange={(e) => setSettings({ ...settings, youtubeUrl: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-slate-500">WhatsApp Dispatch Link</label>
              <input
                type="text"
                value={settings.whatsappUrl}
                onChange={(e) => setSettings({ ...settings, whatsappUrl: e.target.value })}
                className="w-full px-3 py-2 border-2 border-slate-200 focus:border-brand-orange focus:outline-none text-xs rounded text-brand-navy font-bold"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100">
        <button
          type="submit"
          className="px-6 py-3.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-2"
        >
          <Save className="w-4 h-4 text-brand-orange" /> Commit Live Footprint Update
        </button>
      </div>
    </form>
  );
}
