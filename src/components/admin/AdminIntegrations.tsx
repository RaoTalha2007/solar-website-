import React, { useState, useEffect } from "react";
import { 
  Save, CheckCircle, AlertTriangle, Link2, ExternalLink, Shield, Mail, 
  Map, BarChart, Settings, Share2, Globe, Send, RefreshCw, Eye, EyeOff
} from "lucide-react";
import { dbGetWebsiteSettings, dbSaveWebsiteSettings } from "../../lib/supabase";
import { WebsiteSettings } from "../../types";

interface AdminIntegrationsProps {
  onSave?: () => void;
}

export default function AdminIntegrations({ onSave }: AdminIntegrationsProps) {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  
  // SMTP Test Email UI state
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [testEmailSent, setTestEmailSent] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [testEmailError, setTestEmailError] = useState("");
  
  // Password Visibility toggles
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);
  const [showRecaptchaSecret, setShowRecaptchaSecret] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      const s = await dbGetWebsiteSettings();
      // Ensure all nullable/optional properties are initialized gracefully
      setSettings({
        ...s,
        // Social fields
        enableWhatsApp: s.enableWhatsApp ?? false,
        enableFacebook: s.enableFacebook ?? false,
        enableInstagram: s.enableInstagram ?? false,
        enableLinkedin: s.enableLinkedin ?? false,
        enableYoutube: s.enableYoutube ?? false,
        whatsappNewTab: s.whatsappNewTab ?? true,
        facebookNewTab: s.facebookNewTab ?? true,
        instagramNewTab: s.instagramNewTab ?? true,
        linkedinNewTab: s.linkedinNewTab ?? true,
        youtubeNewTab: s.youtubeNewTab ?? true,
        
        // Google fields
        enableGoogleMaps: s.enableGoogleMaps ?? false,
        enableAnalytics: s.enableAnalytics ?? false,
        googleSearchConsoleId: s.googleSearchConsoleId ?? "",
        googleMapsApiKey: s.googleMapsApiKey ?? "",
        
        // Meta fields
        enableMetaPixel: s.enableMetaPixel ?? false,
        metaPixelId: s.metaPixelId ?? "",
        
        // SMTP fields
        enableSMTP: s.enableSMTP ?? false,
        smtpHost: s.smtpHost ?? "",
        smtpPort: s.smtpPort ?? "",
        smtpUser: s.smtpUser ?? "",
        smtpPassword: s.smtpPassword ?? "",
        smtpSenderName: s.smtpSenderName ?? "",
        smtpSenderEmail: s.smtpSenderEmail ?? "",
        
        // reCAPTCHA fields
        enableRecaptcha: s.enableRecaptcha ?? false,
        recaptchaSiteKey: s.recaptchaSiteKey ?? "",
        recaptchaSecretKey: s.recaptchaSecretKey ?? "",
        recaptchaVersion: s.recaptchaVersion ?? "v2"
      });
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

  // Simple validation helpers
  const isValidUrl = (url: string): boolean => {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      // Allow relative or standard short protocols for WhatsApp (like wa.me) if they don't crash
      if (url.startsWith("https://wa.me/") || url.startsWith("https://facebook.com") || url.startsWith("https://") || url.startsWith("http://")) {
        return true;
      }
      return false;
    }
  };

  const handleSendTestEmail = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!testEmailAddress) return;
    setTestEmailLoading(true);
    setTestEmailError("");
    setTestEmailSent(false);
    
    try {
      const response = await fetch("/api/integrations/test-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("bsec_token")}`
        },
        body: JSON.stringify({ recipient: testEmailAddress })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setTestEmailSent(true);
        setTimeout(() => setTestEmailSent(false), 5000);
      } else {
        setTestEmailError(data.error || "Failed to dispatch test email.");
      }
    } catch (err: any) {
      setTestEmailError(err.message || "Network connection error occurred.");
    } finally {
      setTestEmailLoading(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="p-12 text-center text-sm text-slate-400 font-mono">
        Loading enterprise integration settings...
      </div>
    );
  }

  // System Status card computation helper
  const getSystemStatus = () => {
    const statuses = [
      {
        name: "WhatsApp Link",
        configured: !!settings.whatsappUrl,
        enabled: !!settings.enableWhatsApp,
        crucial: true
      },
      {
        name: "Facebook Link",
        configured: !!settings.facebookUrl,
        enabled: !!settings.enableFacebook,
        crucial: false
      },
      {
        name: "Instagram Link",
        configured: !!settings.instagramUrl,
        enabled: !!settings.enableInstagram,
        crucial: false
      },
      {
        name: "LinkedIn Link",
        configured: !!settings.linkedinUrl,
        enabled: !!settings.enableLinkedin,
        crucial: false
      },
      {
        name: "YouTube Link",
        configured: !!settings.youtubeUrl,
        enabled: !!settings.enableYoutube,
        crucial: false
      },
      {
        name: "Google Maps",
        configured: !!settings.googleMapsLat && !!settings.googleMapsLng,
        enabled: !!settings.enableGoogleMaps,
        crucial: true
      },
      {
        name: "Google Analytics",
        configured: !!settings.googleAnalyticsId,
        enabled: !!settings.enableAnalytics,
        crucial: true
      },
      {
        name: "Google Search Console",
        configured: !!settings.googleSearchConsoleId,
        enabled: !!settings.googleSearchConsoleId, // treated as active if key exists
        crucial: false
      },
      {
        name: "Meta Pixel",
        configured: !!settings.metaPixelId,
        enabled: !!settings.enableMetaPixel,
        crucial: true
      },
      {
        name: "SMTP Server",
        configured: !!settings.smtpHost && !!settings.smtpPort && !!settings.smtpUser,
        enabled: !!settings.enableSMTP,
        crucial: true
      },
      {
        name: "Google reCAPTCHA",
        configured: !!settings.recaptchaSiteKey && !!settings.recaptchaSecretKey,
        enabled: !!settings.enableRecaptcha,
        crucial: true
      }
    ];

    const configuredList = statuses.filter(s => s.configured && s.enabled).map(s => s.name);
    const missingList = statuses.filter(s => s.crucial && !s.configured).map(s => s.name);
    const disabledList = statuses.filter(s => s.configured && !s.enabled).map(s => s.name);

    return { configuredList, missingList, disabledList };
  };

  const statusData = getSystemStatus();

  return (
    <form onSubmit={handleSave} className="space-y-6 text-left">
      {/* Header Panel */}
      <div className="bg-white border-2 border-brand-navy p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-brand-orange animate-spin-slow" />
            Enterprise Integrations Manager
          </h2>
          <p className="text-xs text-slate-500">
            Centrally manage and audit secure integrations, social platform mappings, and tracking pixels.
          </p>
        </div>

        {success && (
          <div className="bg-emerald-50 text-emerald-700 text-xs px-4 py-2 border border-emerald-200 font-bold uppercase flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4" /> Live Integrations Updated!
          </div>
        )}
      </div>

      {/* Grid Layout of Enterprise Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. SOCIAL MEDIA CARD */}
        <div id="card-social-media" className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
              <Share2 className="w-4 h-4 text-brand-orange" />
              1. Social Media Links
            </h3>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 font-bold uppercase font-mono rounded">Channels</span>
          </div>

          <div className="space-y-4">
            {/* WhatsApp */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-700">WhatsApp Business</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.enableWhatsApp} 
                    onChange={(e) => setSettings({ ...settings, enableWhatsApp: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    {settings.enableWhatsApp ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="https://wa.me/923700349043"
                  value={settings.whatsappUrl || ""}
                  onChange={(e) => setSettings({ ...settings, whatsappUrl: e.target.value })}
                  className="flex-1 px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono"
                />
                <button
                  type="button"
                  disabled={!isValidUrl(settings.whatsappUrl || "")}
                  onClick={() => window.open(settings.whatsappUrl, "_blank")}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                  title="Test Link Preview"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.whatsappNewTab}
                    onChange={(e) => setSettings({ ...settings, whatsappNewTab: e.target.checked })}
                  />
                  <span>Open in New Tab</span>
                </label>
                {settings.whatsappUrl && (
                  <span className={`font-mono text-[9px] ${isValidUrl(settings.whatsappUrl) ? "text-emerald-600" : "text-amber-600"}`}>
                    {isValidUrl(settings.whatsappUrl) ? "✓ Valid Protocol" : "⚠ Absolute URL required"}
                  </span>
                )}
              </div>
            </div>

            {/* Facebook */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-700">Facebook Page</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.enableFacebook} 
                    onChange={(e) => setSettings({ ...settings, enableFacebook: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    {settings.enableFacebook ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="https://facebook.com/bsecure.engineering"
                  value={settings.facebookUrl || ""}
                  onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                  className="flex-1 px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono"
                />
                <button
                  type="button"
                  disabled={!isValidUrl(settings.facebookUrl || "")}
                  onClick={() => window.open(settings.facebookUrl, "_blank")}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.facebookNewTab}
                    onChange={(e) => setSettings({ ...settings, facebookNewTab: e.target.checked })}
                  />
                  <span>Open in New Tab</span>
                </label>
                {settings.facebookUrl && (
                  <span className={`font-mono text-[9px] ${isValidUrl(settings.facebookUrl) ? "text-emerald-600" : "text-amber-600"}`}>
                    {isValidUrl(settings.facebookUrl) ? "✓ Valid Protocol" : "⚠ Absolute URL required"}
                  </span>
                )}
              </div>
            </div>

            {/* Instagram */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-700">Instagram Handle</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.enableInstagram} 
                    onChange={(e) => setSettings({ ...settings, enableInstagram: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    {settings.enableInstagram ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="https://instagram.com/bsecure.engineering"
                  value={settings.instagramUrl || ""}
                  onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                  className="flex-1 px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono"
                />
                <button
                  type="button"
                  disabled={!isValidUrl(settings.instagramUrl || "")}
                  onClick={() => window.open(settings.instagramUrl, "_blank")}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.instagramNewTab}
                    onChange={(e) => setSettings({ ...settings, instagramNewTab: e.target.checked })}
                  />
                  <span>Open in New Tab</span>
                </label>
                {settings.instagramUrl && (
                  <span className={`font-mono text-[9px] ${isValidUrl(settings.instagramUrl) ? "text-emerald-600" : "text-amber-600"}`}>
                    {isValidUrl(settings.instagramUrl) ? "✓ Valid Protocol" : "⚠ Absolute URL required"}
                  </span>
                )}
              </div>
            </div>

            {/* LinkedIn */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-700">LinkedIn Corporate</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.enableLinkedin} 
                    onChange={(e) => setSettings({ ...settings, enableLinkedin: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    {settings.enableLinkedin ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="https://linkedin.com/company/bsecure-engineering"
                  value={settings.linkedinUrl || ""}
                  onChange={(e) => setSettings({ ...settings, linkedinUrl: e.target.value })}
                  className="flex-1 px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono"
                />
                <button
                  type="button"
                  disabled={!isValidUrl(settings.linkedinUrl || "")}
                  onClick={() => window.open(settings.linkedinUrl, "_blank")}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.linkedinNewTab}
                    onChange={(e) => setSettings({ ...settings, linkedinNewTab: e.target.checked })}
                  />
                  <span>Open in New Tab</span>
                </label>
                {settings.linkedinUrl && (
                  <span className={`font-mono text-[9px] ${isValidUrl(settings.linkedinUrl) ? "text-emerald-600" : "text-amber-600"}`}>
                    {isValidUrl(settings.linkedinUrl) ? "✓ Valid Protocol" : "⚠ Absolute URL required"}
                  </span>
                )}
              </div>
            </div>

            {/* YouTube */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-700">YouTube Channel</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.enableYoutube} 
                    onChange={(e) => setSettings({ ...settings, enableYoutube: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    {settings.enableYoutube ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="https://youtube.com/c/bsecure.engineering"
                  value={settings.youtubeUrl || ""}
                  onChange={(e) => setSettings({ ...settings, youtubeUrl: e.target.value })}
                  className="flex-1 px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono"
                />
                <button
                  type="button"
                  disabled={!isValidUrl(settings.youtubeUrl || "")}
                  onClick={() => window.open(settings.youtubeUrl, "_blank")}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.youtubeNewTab}
                    onChange={(e) => setSettings({ ...settings, youtubeNewTab: e.target.checked })}
                  />
                  <span>Open in New Tab</span>
                </label>
                {settings.youtubeUrl && (
                  <span className={`font-mono text-[9px] ${isValidUrl(settings.youtubeUrl) ? "text-emerald-600" : "text-amber-600"}`}>
                    {isValidUrl(settings.youtubeUrl) ? "✓ Valid Protocol" : "⚠ Absolute URL required"}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. GOOGLE SERVICES CARD */}
        <div id="card-google-services" className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
              <Map className="w-4 h-4 text-brand-orange" />
              2. Google Services
            </h3>
            <span className="text-[10px] bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 font-bold uppercase font-mono rounded">Cloud APIs</span>
          </div>

          <div className="space-y-4">
            {/* Google Maps Coordinates */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-700">Google Maps Hub</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.enableGoogleMaps} 
                    onChange={(e) => setSettings({ ...settings, enableGoogleMaps: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    {settings.enableGoogleMaps ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-slate-500 uppercase">Latitude</span>
                  <input 
                    type="text"
                    value={settings.googleMapsLat || ""}
                    onChange={(e) => setSettings({ ...settings, googleMapsLat: e.target.value })}
                    className="w-full px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-slate-500 uppercase">Longitude</span>
                  <input 
                    type="text"
                    value={settings.googleMapsLng || ""}
                    onChange={(e) => setSettings({ ...settings, googleMapsLng: e.target.value })}
                    className="w-full px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block">Google Maps API Key</span>
                <input 
                  type="text"
                  placeholder="AIzaSy..."
                  value={settings.googleMapsApiKey || ""}
                  onChange={(e) => setSettings({ ...settings, googleMapsApiKey: e.target.value })}
                  className="w-full px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white"
                />
              </div>

              <div className="text-[9px] font-mono text-slate-400 mt-1">
                {isNaN(Number(settings.googleMapsLat)) || isNaN(Number(settings.googleMapsLng)) ? (
                  <span className="text-amber-600">⚠ Coordinates must be numerical values</span>
                ) : (
                  <span className="text-emerald-600">✓ Coordinates parsed correctly ({Number(settings.googleMapsLat).toFixed(4)}, {Number(settings.googleMapsLng).toFixed(4)})</span>
                )}
              </div>
            </div>

            {/* Google Analytics */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-700">Google Analytics (G4)</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.enableAnalytics} 
                    onChange={(e) => setSettings({ ...settings, enableAnalytics: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                    {settings.enableAnalytics ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">Measurement ID</span>
                <input 
                  type="text"
                  placeholder="G-XXXXXXXXXX"
                  value={settings.googleAnalyticsId || ""}
                  onChange={(e) => setSettings({ ...settings, googleAnalyticsId: e.target.value })}
                  className="w-full px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white"
                />
              </div>
            </div>

            {/* Google Search Console */}
            <div className="p-3 border border-slate-100 rounded bg-slate-50 space-y-2">
              <span className="text-[10px] font-bold uppercase text-slate-700 block">Google Search Console Verification</span>
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">Site Verification ID</span>
                <input 
                  type="text"
                  placeholder="google-site-verification=..."
                  value={settings.googleSearchConsoleId || ""}
                  onChange={(e) => setSettings({ ...settings, googleSearchConsoleId: e.target.value })}
                  className="w-full px-2 py-1 text-xs border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 3. META PIXEL CARD */}
        <div id="card-meta" className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
              <BarChart className="w-4 h-4 text-brand-orange" />
              3. Meta (Facebook Pixel)
            </h3>
            <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 font-bold uppercase font-mono rounded">Marketing</span>
          </div>

          <div className="p-4 border border-slate-100 rounded bg-slate-50 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold uppercase text-slate-700">Meta Pixel Tracking</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settings.enableMetaPixel} 
                  onChange={(e) => setSettings({ ...settings, enableMetaPixel: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                  {settings.enableMetaPixel ? "Enabled" : "Disabled"}
                </span>
              </label>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">Meta Pixel ID</span>
              <input 
                type="text"
                placeholder="PX-XXXXXXXXXX"
                value={settings.metaPixelId || ""}
                onChange={(e) => setSettings({ ...settings, metaPixelId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
              />
            </div>
            <p className="text-[9px] text-slate-400">
              When enabled, Facebook Pixel metrics are sent to optimize marketing campaign footprints across Karachi segments.
            </p>
          </div>
        </div>

        {/* 4. SMTP CONFIGURATION CARD */}
        <div id="card-smtp" className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-brand-orange" />
              4. SMTP Mail Server
            </h3>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 font-bold uppercase font-mono rounded">Transactional</span>
          </div>

          <div className="p-4 border border-slate-100 rounded bg-slate-50 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold uppercase text-slate-700">Transactional Mailing</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settings.enableSMTP} 
                  onChange={(e) => setSettings({ ...settings, enableSMTP: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                  {settings.enableSMTP ? "Enabled" : "Disabled"}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">SMTP Host</span>
                <input 
                  type="text"
                  placeholder="smtp.example.com"
                  value={settings.smtpHost || ""}
                  onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">SMTP Port</span>
                <input 
                  type="text"
                  placeholder="587"
                  value={settings.smtpPort || ""}
                  onChange={(e) => setSettings({ ...settings, smtpPort: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">SMTP Username</span>
                <input 
                  type="text"
                  placeholder="user@example.com"
                  value={settings.smtpUser || ""}
                  onChange={(e) => setSettings({ ...settings, smtpUser: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">SMTP Password</span>
                <div className="relative">
                  <input 
                    type={showSmtpPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    value={settings.smtpPassword || ""}
                    onChange={(e) => setSettings({ ...settings, smtpPassword: e.target.value })}
                    className="w-full px-2.5 py-1.5 pr-8 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showSmtpPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block">Sender Display Name</span>
                <input 
                  type="text"
                  placeholder="Bsecure Dispatch"
                  value={settings.smtpSenderName || ""}
                  onChange={(e) => setSettings({ ...settings, smtpSenderName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-brand-orange focus:outline-none bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">Sender Email</span>
                <input 
                  type="email"
                  placeholder="no-reply@bsecure.com.pk"
                  value={settings.smtpSenderEmail || ""}
                  onChange={(e) => setSettings({ ...settings, smtpSenderEmail: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
                />
              </div>
            </div>

            {/* Test Email utility */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <span className="text-[9px] font-bold uppercase text-slate-600 block">Deliver SMTP Check</span>
              <div className="flex gap-2">
                <input 
                  type="email"
                  placeholder="recipient@example.com"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  className="flex-1 px-2 py-1 border border-slate-200 focus:border-brand-orange focus:outline-none text-xs"
                />
                <button
                  type="button"
                  disabled={testEmailLoading || !testEmailAddress}
                  onClick={handleSendTestEmail}
                  className="px-3 py-1 bg-brand-navy hover:bg-brand-navy-light text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  {testEmailLoading ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3" />
                  )}
                  <span>Test Email</span>
                </button>
              </div>

              {testEmailSent && (
                <div className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-100 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Live test email dispatched to {testEmailAddress} successfully.</span>
                </div>
              )}

              {testEmailError && (
                <div className="text-[10px] text-rose-600 font-bold bg-rose-50 px-2 py-1 rounded border border-rose-100 flex items-start gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{testEmailError}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. GOOGLE RECAPTCHA CARD */}
        <div id="card-recaptcha" className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-brand-orange" />
              5. Google reCAPTCHA Protection
            </h3>
            <span className="text-[10px] bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 font-bold uppercase font-mono rounded">Security</span>
          </div>

          <div className="p-4 border border-slate-100 rounded bg-slate-50 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold uppercase text-slate-700">Bot Mitigation</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settings.enableRecaptcha} 
                  onChange={(e) => setSettings({ ...settings, enableRecaptcha: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                <span className="ml-1.5 text-[10px] font-bold text-slate-600 uppercase">
                  {settings.enableRecaptcha ? "Enabled" : "Disabled"}
                </span>
              </label>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">Site Key</span>
              <input 
                type="text"
                placeholder="6Leix..."
                value={settings.recaptchaSiteKey || ""}
                onChange={(e) => setSettings({ ...settings, recaptchaSiteKey: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase block font-mono">Secret Key</span>
              <div className="relative">
                <input 
                  type={showRecaptchaSecret ? "text" : "password"}
                  placeholder="••••••••••••"
                  value={settings.recaptchaSecretKey || ""}
                  onChange={(e) => setSettings({ ...settings, recaptchaSecretKey: e.target.value })}
                  className="w-full px-2.5 py-1.5 pr-8 border border-slate-200 focus:border-brand-orange focus:outline-none font-mono bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowRecaptchaSecret(!showRecaptchaSecret)}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showRecaptchaSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">reCAPTCHA Version</span>
              <div className="flex gap-4 pt-1">
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input 
                    type="radio" 
                    name="recaptchaVersion" 
                    value="v2" 
                    checked={settings.recaptchaVersion === "v2"}
                    onChange={() => setSettings({ ...settings, recaptchaVersion: "v2" })}
                    className="accent-brand-orange"
                  />
                  <span>v2 (Visible Checkbox)</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input 
                    type="radio" 
                    name="recaptchaVersion" 
                    value="v3" 
                    checked={settings.recaptchaVersion === "v3"}
                    onChange={() => setSettings({ ...settings, recaptchaVersion: "v3" })}
                    className="accent-brand-orange"
                  />
                  <span>v3 (Invisible Score API)</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* 6. SYSTEM STATUS CARD */}
        <div id="card-system-status" className="bg-white border-2 border-brand-navy p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-brand-orange" />
              6. Connection & System Status
            </h3>
            <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 font-bold uppercase font-mono rounded">Diagnostic</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-100 rounded space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Configured ({statusData.configuredList.length})</span>
              <div className="space-y-1">
                {statusData.configuredList.length > 0 ? (
                  statusData.configuredList.map((item, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 font-mono bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 mr-1 mb-1">
                      ● {item}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-slate-400 font-mono italic">None</span>
                )}
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Disabled ({statusData.disabledList.length})</span>
              <div className="space-y-1">
                {statusData.disabledList.length > 0 ? (
                  statusData.disabledList.map((item, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 mr-1 mb-1">
                      ○ {item}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-slate-400 font-mono italic">None</span>
                )}
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-100 rounded space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Missing Crucial Configs ({statusData.missingList.length})</span>
            <div className="space-y-1">
              {statusData.missingList.length > 0 ? (
                statusData.missingList.map((item, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 font-mono bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100 mr-1 mb-1">
                    ⚠ {item}
                  </span>
                ))
              ) : (
                <span className="text-[10px] text-emerald-600 font-bold font-mono">✓ No crucial configs missing!</span>
              )}
            </div>
          </div>

          <div className="p-3 bg-brand-navy text-slate-300 rounded flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider">Overall Connection Footprint</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-brand-orange text-white px-2.5 py-0.5 rounded font-mono animate-pulse">
              ● STANDBY ACTIVE
            </span>
          </div>
        </div>

      </div>

      {/* Global Form Commit Footer */}
      <div className="pt-4 border-t border-slate-200 flex justify-end">
        <button
          type="submit"
          className="px-6 py-3.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-2"
        >
          <Save className="w-4 h-4 text-brand-orange" /> Commit All Enterprise Settings
        </button>
      </div>
    </form>
  );
}
