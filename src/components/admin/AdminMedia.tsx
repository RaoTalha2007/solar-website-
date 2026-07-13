import React, { useState, useEffect } from "react";
import { 
  Folder, Image, FileText, Video, Search, Copy, Check, Trash, 
  Upload, Sparkles, FolderPlus, Edit3, Grid, List, Eye 
} from "lucide-react";
import { MediaFile } from "../../types";
import { dbGetMedia, dbSaveMedia, dbDeleteMedia } from "../../lib/supabase";

export default function AdminMedia() {
  const [mediaList, setMediaList] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string>("All");
  
  // Selection / Rename States
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const folders = ["All", "Products", "Hero Images", "Gallery", "Logos", "PDFs", "Documents", "Videos"];

  useEffect(() => {
    const fetchMedia = async () => {
      const data = await dbGetMedia();
      setMediaList(data);
      setLoading(false);
    };
    fetchMedia();
  }, []);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const newFile: MediaFile = {
          id: "media-" + Date.now(),
          name: file.name,
          folder: (selectedFolder === "All" ? "Products" : selectedFolder) as any,
          url: reader.result as string,
          size: (file.size / 1024).toFixed(0) + " KB",
          type: file.type,
          created_at: new Date().toISOString()
        };
        const saved = await dbSaveMedia(newFile);
        setMediaList(prev => [saved, ...prev]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to permanently delete this asset from the media library?")) {
      const success = await dbDeleteMedia(id);
      if (success) {
        setMediaList(prev => prev.filter(m => m.id !== id));
        if (previewFile?.id === id) setPreviewFile(null);
      }
    }
  };

  const handleCopyUrl = (file: MediaFile) => {
    const copyUrl = file.url.startsWith("data:") ? `${window.location.origin}/#media-asset` : file.url;
    navigator.clipboard.writeText(copyUrl);
    setCopiedId(file.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const startRename = (file: MediaFile) => {
    setRenameId(file.id);
    setRenameValue(file.name);
  };

  const handleSaveRename = async (file: MediaFile) => {
    if (!renameValue.trim()) return;
    const updatedFile = { ...file, name: renameValue };
    
    // Save locally
    const list = JSON.parse(localStorage.getItem("bsec_media") || "[]") as MediaFile[];
    const idx = list.findIndex(m => m.id === file.id);
    if (idx >= 0) {
      list[idx].name = renameValue;
      localStorage.setItem("bsec_media", JSON.stringify(list));
    }
    
    setMediaList(prev => prev.map(m => m.id === file.id ? { ...m, name: renameValue } : m));
    setRenameId(null);
  };

  // Filter list
  const filteredMedia = mediaList.filter(file => {
    const matchesFolder = selectedFolder === "All" || file.folder === selectedFolder;
    const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left grid grid-cols-1 lg:grid-cols-4 gap-6">
      
      {/* Folder sidebar selector */}
      <div className="lg:col-span-1 space-y-4 border-r border-slate-100 pr-4">
        <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy border-b pb-1">
          Media Directories
        </h3>

        <div className="space-y-1">
          {folders.map(f => (
            <button
              key={f}
              onClick={() => setSelectedFolder(f)}
              className={`w-full p-2.5 text-xs font-bold uppercase tracking-wider text-left transition-all flex items-center justify-between rounded cursor-pointer ${
                selectedFolder === f 
                  ? "bg-brand-navy text-white" 
                  : "text-slate-600 hover:bg-slate-50 hover:text-brand-orange"
              }`}
            >
              <div className="flex items-center gap-2">
                <Folder className={`w-4 h-4 ${selectedFolder === f ? "text-brand-orange" : "text-slate-400"}`} />
                <span>{f}</span>
              </div>
              <span className="text-[10px] font-mono opacity-60">
                {f === "All" ? mediaList.length : mediaList.filter(m => m.folder === f).length}
              </span>
            </button>
          ))}
        </div>

        {/* Upload Button */}
        <div className="pt-4 border-t border-dashed border-slate-200">
          <label className="w-full py-3 px-4 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider text-center flex items-center justify-center gap-2 cursor-pointer shadow-sm rounded">
            <Upload className="w-4 h-4 animate-bounce" />
            Upload File
            <input
              type="file"
              onChange={handleUpload}
              className="hidden"
              accept="image/*,application/pdf"
            />
          </label>
          <span className="text-[10px] text-slate-400 text-center block mt-1.5 font-mono">
            Directly uploads into <b>{selectedFolder === "All" ? "Products" : selectedFolder}</b>
          </span>
        </div>
      </div>

      {/* Media view list */}
      <div className="lg:col-span-3 space-y-5">
        
        {/* Top filter and search */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight">
              Shopify Media Assets Manager
            </h2>
            <p className="text-xs text-slate-500 font-mono">
              Directory path: /public/media/{selectedFolder.toLowerCase().replace(" ", "_")}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Search file name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 text-xs focus:border-brand-orange focus:outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm font-mono text-slate-400">
            Cataloging media files...
          </div>
        ) : filteredMedia.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs border-2 border-dashed border-slate-200 bg-slate-50">
            No media files found in folder <b>{selectedFolder}</b>. Drag & drop or upload files to seed directories.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredMedia.map(file => {
              const isImage = file.type.startsWith("image/");
              return (
                <div 
                  key={file.id}
                  className="border-2 border-slate-100 bg-slate-50/50 hover:border-brand-navy hover:shadow-md transition-all p-3 space-y-2.5 relative flex flex-col justify-between"
                >
                  {/* File preview box */}
                  <div className="h-32 bg-white border border-slate-100 flex items-center justify-center overflow-hidden relative group">
                    {isImage ? (
                      <img 
                        src={file.url} 
                        alt={file.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <FileText className="w-12 h-12 text-slate-300 stroke-[1.5]" />
                    )}

                    {/* Preview overlay button */}
                    <button
                      onClick={() => setPreviewFile(file)}
                      className="absolute inset-0 bg-brand-navy/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs gap-1 cursor-pointer font-bold uppercase tracking-wider"
                    >
                      <Eye className="w-4 h-4 text-brand-orange" /> Preview
                    </button>
                  </div>

                  {/* File descriptions */}
                  <div className="space-y-1">
                    {renameId === file.id ? (
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="w-full border border-brand-orange text-[10px] px-1.5 py-1 text-slate-800"
                        />
                        <button
                          onClick={() => handleSaveRename(file)}
                          className="p-1 bg-brand-orange text-white text-[10px] uppercase font-bold rounded"
                        >
                          Ok
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-bold text-[11px] text-brand-navy block truncate max-w-[120px] uppercase leading-tight">
                          {file.name}
                        </span>
                        <button 
                          onClick={() => startRename(file)}
                          className="text-slate-400 hover:text-brand-orange"
                          title="Rename"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono">
                      <span>{file.size}</span>
                      <span>Folder: {file.folder}</span>
                    </div>
                  </div>

                  {/* File actions */}
                  <div className="flex gap-1.5 border-t border-slate-100 pt-2 text-[10px] font-bold">
                    <button
                      onClick={() => handleCopyUrl(file)}
                      className="flex-1 py-1 px-1.5 bg-slate-100 hover:bg-brand-navy hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1 uppercase"
                    >
                      {copiedId === file.id ? (
                        <>
                          <Check className="w-3 h-3 text-green-500" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy URL
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(file.id)}
                      className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded cursor-pointer"
                      title="Permanently Delete"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Global overlay preview modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-navy/70 backdrop-blur-xs">
          <div className="bg-white w-full max-w-2xl p-5 shadow-2xl space-y-4 border-t-4 border-brand-orange">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="font-mono text-xs font-bold text-slate-400">File Preview Component</span>
              <button 
                onClick={() => setPreviewFile(null)}
                className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Close View
              </button>
            </div>

            <div className="h-96 bg-slate-900 flex items-center justify-center overflow-hidden">
              {previewFile.type.startsWith("image/") ? (
                <img 
                  src={previewFile.url} 
                  alt={previewFile.name} 
                  className="max-h-full max-w-full object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="text-center text-slate-400 space-y-3 font-mono">
                  <FileText className="w-16 h-16 text-slate-600 mx-auto" />
                  <p>Document File Type: {previewFile.type}</p>
                  <p>Size: {previewFile.size}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between font-mono text-xs text-slate-500">
              <span>Path Name: {previewFile.name}</span>
              <span>Uploaded: {new Date(previewFile.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
