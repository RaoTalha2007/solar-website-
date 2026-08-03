import React, { useState } from "react";
import { Image, FileText, Link, X, ExternalLink, RefreshCw } from "lucide-react";
import AdminMedia from "./AdminMedia";

interface MediaPickerProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  allowedTypes?: string[]; // e.g. ["image/", "application/pdf"]
  placeholder?: string;
}

export default function MediaPicker({
  value,
  onChange,
  label,
  allowedTypes,
  placeholder = "No media asset selected"
}: MediaPickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const isImage = value && (
    value.match(/\.(jpeg|jpg|gif|png|webp|svg)/i) || 
    value.startsWith("data:image/") ||
    value.includes("images.unsplash.com") ||
    value.includes("/uploads/")
  );

  const handleSelect = (url: string) => {
    onChange(url);
    setIsOpen(false);
  };

  return (
    <div className="space-y-1 text-left">
      {label && (
        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </label>
      )}
      
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded">
        {/* Thumbnail Preview Panel */}
        <div className="w-16 h-16 bg-white border border-slate-200 rounded flex items-center justify-center overflow-hidden shrink-0">
          {value ? (
            isImage ? (
              <img 
                src={value} 
                alt="Selected asset" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <FileText className="w-8 h-8 text-slate-400 stroke-[1.5]" />
            )
          ) : (
            <Image className="w-8 h-8 text-slate-300 stroke-[1.5]" />
          )}
        </div>

        {/* Selected File Details */}
        <div className="flex-1 min-w-0 space-y-1">
          {value ? (
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-700 font-mono block truncate uppercase" title={value}>
                {value.split("/").pop()}
              </span>
              <div className="flex items-center gap-3">
                <a 
                  href={value} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-[9px] font-bold text-brand-orange hover:underline uppercase flex items-center gap-0.5 shrink-0"
                >
                  <ExternalLink className="w-2.5 h-2.5" /> View Full Asset
                </a>
                <span className="text-[9px] text-emerald-600 font-mono font-bold uppercase shrink-0">
                  • Connected to Media
                </span>
              </div>
            </div>
          ) : (
            <span className="text-[10px] text-slate-400 italic block font-mono">
              {placeholder}
            </span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-3 py-1.5 bg-brand-navy hover:bg-brand-navy-light text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer transition-colors shrink-0"
          >
            {value ? "Change Asset" : "Select Asset"}
          </button>
          
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded cursor-pointer border border-rose-200 shrink-0"
              title="Clear selected asset reference"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Cloud Media Picker Dialog overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-brand-navy/80 backdrop-blur-xs">
          <div className="bg-white w-full max-w-5xl rounded shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-brand-navy text-white px-5 py-3 flex justify-between items-center border-b border-brand-navy-light shrink-0">
              <span className="text-xs font-black uppercase tracking-wider flex items-center gap-2">
                <Image className="w-4 h-4 text-brand-orange" />
                Select Cloud Media Asset
              </span>
              <button 
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-rose-500 cursor-pointer flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Close
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4">
              <p className="text-[10px] text-slate-500 mb-3 font-mono leading-relaxed bg-amber-50 border border-amber-200 p-2 rounded">
                💡 <b>Instructions:</b> Double-click an image preview or hover over a card and click the green <b>"Select Asset"</b> button to select it for the form field. Use the directories on the left to filter files or upload a new one.
              </p>
              <AdminMedia 
                pickerMode={true} 
                onSelect={handleSelect} 
                allowedTypes={allowedTypes} 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
