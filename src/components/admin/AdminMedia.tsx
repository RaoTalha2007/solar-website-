import React, { useState, useEffect, useRef } from "react";
import { 
  Folder, Image, FileText, Video, Search, Copy, Check, Trash, Trash2,
  Upload, FolderPlus, Edit3, Grid, List, Eye, RefreshCw, AlertCircle, 
  CheckCircle2, Star, Move, ArrowUpDown, SlidersHorizontal, Lock, CheckCircle,
  X, ChevronRight, HelpCircle, FileDown, ExternalLink, Sparkles
} from "lucide-react";
import { MediaFile } from "../../types";
import { dbGetMedia, dbDeleteMedia, dbUploadMedia, dbUpdateMedia } from "../../lib/supabase";
import { compressAndConvertToWebp } from "../../lib/media-utils";

interface AdminMediaProps {
  pickerMode?: boolean;
  onSelect?: (url: string) => void;
  allowedTypes?: string[]; // e.g. ["image/", "application/pdf"]
}

export default function AdminMedia({ pickerMode = false, onSelect, allowedTypes }: AdminMediaProps) {
  const [mediaList, setMediaList] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string>("All");
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Custom & Nested Directories State
  const [folders, setFolders] = useState<string[]>(() => {
    const cached = localStorage.getItem("bsec_media_folders");
    if (cached) return JSON.parse(cached);
    return ["Products", "Hero Images", "Gallery", "Logos", "PDFs", "Documents", "Videos"];
  });
  const [newFolderName, setNewFolderName] = useState("");
  const [showFolderForm, setShowFolderForm] = useState(false);

  // Sorting & Filtering Options
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name-az" | "name-za" | "size-desc" | "size-asc">("newest");
  const [filterType, setFilterType] = useState<"all" | "images" | "pdfs" | "docs">("all");

  // Selection / Rename / Replace / Bulk Action States
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [bulkMoveFolder, setBulkMoveFolder] = useState<string>("");
  const [showBulkMoveMenu, setShowBulkMoveMenu] = useState(false);

  // Operator Authorization state
  const [currentUser, setCurrentUser] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);

  // Duplicate Resolution State
  const [duplicateQueue, setDuplicateQueue] = useState<{
    files: File[];
    currentIndex: number;
    existingMedia: MediaFile;
  } | null>(null);

  useEffect(() => {
    // Load logged-in operator
    const cached = localStorage.getItem("bsec_current_user");
    if (cached) {
      try {
        setCurrentUser(JSON.parse(cached));
      } catch (e) {
        console.error("Failed to parse operator info", e);
      }
    }
    fetchMedia();
  }, []);

  const canModify = currentUser && ["Owner", "Administrator", "Content Editor"].includes(currentUser.role);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const data = await dbGetMedia();
      setMediaList(data);
    } catch (e) {
      console.error("Failed to fetch media catalog:", e);
    } finally {
      setLoading(false);
    }
  };

  // Create custom folders & nested simulation
  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const cleanName = newFolderName.trim();
    if (folders.includes(cleanName)) {
      alert("Folder already exists.");
      return;
    }
    const updated = [...folders, cleanName];
    setFolders(updated);
    localStorage.setItem("bsec_media_folders", JSON.stringify(updated));
    setNewFolderName("");
    setShowFolderForm(false);
    setSelectedFolder(cleanName);
  };

  const handleDeleteFolder = (folderName: string) => {
    if (["Products", "Hero Images", "Gallery", "Logos", "PDFs", "Documents", "Videos"].includes(folderName)) {
      alert("System folder directories cannot be removed.");
      return;
    }
    const count = mediaList.filter(m => m.folder === folderName).length;
    if (count > 0) {
      if (!confirm(`This folder contains ${count} asset(s). Deleting the directory will re-categorize all these files as 'Documents'. Do you wish to proceed?`)) {
        return;
      }
      // Re-categorize files
      mediaList.forEach(async (m) => {
        if (m.folder === folderName) {
          await dbUpdateMedia(m.id, { folder: "Documents" });
        }
      });
      fetchMedia();
    }
    const updated = folders.filter(f => f !== folderName);
    setFolders(updated);
    localStorage.setItem("bsec_media_folders", JSON.stringify(updated));
    if (selectedFolder === folderName) {
      setSelectedFolder("All");
    }
  };

  // Perform bulk upload
  const handleBulkUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!canModify) {
      alert("Access Denied: Your operator profile lacks upload clearances.");
      return;
    }

    const fileArray = Array.from(files);
    const targetFolder = selectedFolder === "All" || selectedFolder === "Favorites" || selectedFolder === "Recently Uploaded" 
      ? "Products" 
      : selectedFolder;

    // Check duplicates before uploading
    const duplicates = fileArray.filter(f => {
      const ext = f.name.substring(f.name.lastIndexOf(".")).toLowerCase();
      const webpName = f.type.startsWith("image/") ? f.name.substring(0, f.name.lastIndexOf(".")) + ".webp" : f.name;
      return mediaList.some(m => m.name === webpName && m.folder === targetFolder);
    });

    if (duplicates.length > 0) {
      // Find the first duplicate and queue the remaining files
      const firstDupFile = duplicates[0];
      const webpName = firstDupFile.type.startsWith("image/") ? firstDupFile.name.substring(0, firstDupFile.name.lastIndexOf(".")) + ".webp" : firstDupFile.name;
      const existing = mediaList.find(m => m.name === webpName && m.folder === targetFolder)!;
      
      setDuplicateQueue({
        files: fileArray,
        currentIndex: fileArray.indexOf(firstDupFile),
        existingMedia: existing
      });
    } else {
      // No duplicates, proceed with standard parallel uploading
      await uploadFileBatch(fileArray, targetFolder);
    }
  };

  // Batch process files
  const uploadFileBatch = async (files: File[], folder: string) => {
    setUploading(true);
    let successCount = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(`Processing ${i + 1}/${files.length}: ${file.name}...`);
        
        const { base64, type, name } = await compressAndConvertToWebp(file);
        const uploadedFile = await dbUploadMedia(name, type, folder, base64);
        if (uploadedFile) {
          successCount++;
        }
      }
      fetchMedia();
    } catch (error: any) {
      console.error("Bulk upload error:", error);
      alert(`Error uploading files: ${error.message || error}`);
    } finally {
      setUploading(false);
      setUploadProgress("");
      if (bulkFileInputRef.current) bulkFileInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Duplicate resolutions
  const resolveDuplicate = async (resolution: "overwrite" | "rename" | "skip") => {
    if (!duplicateQueue) return;
    
    const { files, currentIndex, existingMedia } = duplicateQueue;
    const file = files[currentIndex];
    const targetFolder = existingMedia.folder;

    try {
      setUploading(true);
      if (resolution === "overwrite") {
        setUploadProgress(`Overwriting existing file ${existingMedia.name}...`);
        const { base64, type, name } = await compressAndConvertToWebp(file);
        
        // Delete old
        await dbDeleteMedia(existingMedia.id);
        // Upload new
        await dbUploadMedia(name, type, targetFolder, base64);
      } else if (resolution === "rename") {
        setUploadProgress(`Auto-renaming and uploading...`);
        // Append epoch timestamp to guarantee uniqueness
        const dotIndex = file.name.lastIndexOf(".");
        const cleanBase = dotIndex !== -1 ? file.name.substring(0, dotIndex) : file.name;
        const extension = dotIndex !== -1 ? file.name.substring(dotIndex) : "";
        const renamedName = `${cleanBase}_${Date.now()}${extension}`;
        
        const renamedFile = new File([file], renamedName, { type: file.type });
        const { base64, type, name } = await compressAndConvertToWebp(renamedFile);
        await dbUploadMedia(name, type, targetFolder, base64);
      }
      
      // Look for next duplicate in queue
      let nextIndex = currentIndex + 1;
      let nextDuplicateFound = false;

      while (nextIndex < files.length) {
        const nextFile = files[nextIndex];
        const nextWebpName = nextFile.type.startsWith("image/") ? nextFile.name.substring(0, nextFile.name.lastIndexOf(".")) + ".webp" : nextFile.name;
        const nextExisting = mediaList.find(m => m.name === nextWebpName && m.folder === targetFolder);
        
        if (nextExisting) {
          setDuplicateQueue({
            files,
            currentIndex: nextIndex,
            existingMedia: nextExisting
          });
          nextDuplicateFound = true;
          break;
        } else {
          // Upload this non-duplicate file directly in background
          setUploadProgress(`Uploading ${nextFile.name}...`);
          const { base64, type, name } = await compressAndConvertToWebp(nextFile);
          await dbUploadMedia(name, type, targetFolder, base64);
        }
        nextIndex++;
      }

      if (!nextDuplicateFound) {
        setDuplicateQueue(null);
        fetchMedia();
      }
    } catch (e: any) {
      console.error(e);
      alert("Resolution failed: " + e.message);
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  };

  // Replace existing file (keeping references)
  const handleReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>, fileItem: MediaFile) => {
    const newFile = e.target.files?.[0];
    if (!newFile) return;

    try {
      setUploading(true);
      setReplacingId(fileItem.id);
      
      const { base64, type, name } = await compressAndConvertToWebp(newFile);
      const uploaded = await dbUploadMedia(name, type, fileItem.folder, base64);
      
      if (uploaded) {
        await dbDeleteMedia(fileItem.id);
        alert(`Successfully replaced image! Please refresh or save any active forms to lock in visual updates.`);
        fetchMedia();
      }
    } catch (error: any) {
      console.error("Replace image error:", error);
      alert("Failed to replace image: " + error.message);
    } finally {
      setUploading(false);
      setReplacingId(null);
    }
  };

  // Toggle favorite flag
  const handleToggleFavorite = async (file: MediaFile) => {
    if (!canModify) return;
    const targetState = !file.favorite;
    const updated = await dbUpdateMedia(file.id, { favorite: targetState });
    if (updated) {
      setMediaList(prev => prev.map(m => m.id === file.id ? { ...m, favorite: targetState } : m));
      if (previewFile?.id === file.id) {
        setPreviewFile({ ...previewFile, favorite: targetState });
      }
    }
  };

  // Rename action
  const handleSaveRename = async (file: MediaFile) => {
    if (!renameValue.trim() || !canModify) return;
    const updated = await dbUpdateMedia(file.id, { name: renameValue.trim() });
    if (updated) {
      setMediaList(prev => prev.map(m => m.id === file.id ? { ...m, name: renameValue.trim() } : m));
      setRenameId(null);
    } else {
      alert("Failed to update name on the database.");
    }
  };

  // Delete action (checks usage)
  const handleDelete = async (file: MediaFile) => {
    if (!canModify) {
      alert("Access Denied: Your profile lacks removal privileges.");
      return;
    }
    const usages = file.usage || [];
    if (usages.length > 0) {
      alert(`CRITICAL VIOLATION BLOCKED:\n\nCannot delete "${file.name}" because it is currently embedded in ${usages.length} live section(s):\n${usages.map(u => `• ${u}`).join("\n")}\n\nPlease remove these references first before deletion.`);
      return;
    }

    if (confirm(`Are you sure you want to permanently delete "${file.name}"? This operation cannot be undone.`)) {
      const success = await dbDeleteMedia(file.id);
      if (success) {
        setMediaList(prev => prev.filter(m => m.id !== file.id));
        if (previewFile?.id === file.id) setPreviewFile(null);
        setSelectedIds(prev => prev.filter(id => id !== file.id));
      }
    }
  };

  // Multi-select helpers
  const handleCheckboxToggle = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSelectAll = (filteredItems: MediaFile[]) => {
    const filteredIds = filteredItems.map(m => m.id);
    const allSelected = filteredIds.every(id => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(selectedIds.filter(id => !filteredIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filteredIds])));
    }
  };

  // Bulk operation actions
  const handleBulkDelete = async () => {
    if (!canModify) return;
    const filesToDelete = mediaList.filter(m => selectedIds.includes(m.id));
    const inUse = filesToDelete.filter(m => m.usage && m.usage.length > 0);

    if (inUse.length > 0) {
      alert(`BULK DELETION BLOCKED:\n\n${inUse.length} of the selected files are currently in active use and cannot be removed:\n${inUse.map(f => `• ${f.name} (in use by: ${f.usage?.join(", ")})`).join("\n")}\n\nPlease de-select them and try again.`);
      return;
    }

    if (confirm(`Are you sure you want to permanently delete all ${selectedIds.length} selected assets?`)) {
      setUploading(true);
      let count = 0;
      for (const id of selectedIds) {
        const ok = await dbDeleteMedia(id);
        if (ok) count++;
      }
      alert(`Successfully removed ${count} media files.`);
      setSelectedIds([]);
      fetchMedia();
      setUploading(false);
    }
  };

  const handleBulkMove = async (targetFolder: string) => {
    if (!canModify || !targetFolder) return;
    setUploading(true);
    let count = 0;
    for (const id of selectedIds) {
      const ok = await dbUpdateMedia(id, { folder: targetFolder });
      if (ok) count++;
    }
    alert(`Moved ${count} files to folder "${targetFolder}".`);
    setSelectedIds([]);
    setShowBulkMoveMenu(false);
    fetchMedia();
    setUploading(false);
  };

  const handleBulkFavorite = async (state: boolean) => {
    if (!canModify) return;
    setUploading(true);
    for (const id of selectedIds) {
      await dbUpdateMedia(id, { favorite: state });
    }
    setSelectedIds([]);
    fetchMedia();
    setUploading(false);
  };

  const handleCopyUrl = (file: MediaFile) => {
    const copyUrl = file.url.startsWith("/") ? `${window.location.origin}${file.url}` : file.url;
    navigator.clipboard.writeText(copyUrl);
    setCopiedId(file.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Drag and drop multi-file uploading
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      handleBulkUpload(e.dataTransfer.files);
    }
  };

  // Trigger double-linkage custom tab navigation event
  const triggerUsageNavigation = (usageName: string) => {
    setPreviewFile(null);
    let tab = "overview";
    let subTab = "";
    
    if (usageName.includes("Brand") || usageName.includes("Logo") || usageName.includes("Hero Background")) {
      tab = "navbar";
    } else if (usageName.includes("CMS") || usageName.includes("Partner") || usageName.includes("Showcase")) {
      tab = "cms";
    } else if (usageName.includes("Product")) {
      tab = "store";
    } else if (usageName.includes("Project") || usageName.includes("blueprint") || usageName.includes("drawings")) {
      tab = "projects";
    } else if (usageName.includes("Favicon") || usageName.includes("SEO")) {
      tab = "footer";
    }

    // Dispatch global custom event for applet router to catch
    const event = new CustomEvent("bsec_navigate_tab", { 
      detail: { tab, subTab, label: usageName } 
    });
    window.dispatchEvent(event);
  };

  // Filter & Sort Logic
  const processedMedia = mediaList.filter(file => {
    // Search query match
    const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          file.folder.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Type selection match
    let matchesType = true;
    if (filterType === "images") {
      matchesType = file.type.startsWith("image/");
    } else if (filterType === "pdfs") {
      matchesType = file.type === "application/pdf";
    } else if (filterType === "docs") {
      matchesType = !file.type.startsWith("image/") && file.type !== "application/pdf";
    }

    // Picker specific restrictions
    const matchesAllowed = !allowedTypes || allowedTypes.some(t => file.type.startsWith(t));

    // Category folder directories match
    let matchesFolder = true;
    if (selectedFolder === "Favorites") {
      matchesFolder = !!file.favorite;
    } else if (selectedFolder === "Recently Uploaded") {
      // Created within the last 24 hours
      const diffMs = Date.now() - new Date(file.created_at).getTime();
      matchesFolder = diffMs <= 24 * 60 * 60 * 1000;
    } else if (selectedFolder !== "All") {
      matchesFolder = file.folder === selectedFolder;
    }

    return matchesSearch && matchesType && matchesAllowed && matchesFolder;
  });

  // Sort
  const sortedMedia = [...processedMedia].sort((a, b) => {
    if (sortBy === "newest") {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    } else if (sortBy === "oldest") {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    } else if (sortBy === "name-az") {
      return a.name.localeCompare(b.name);
    } else if (sortBy === "name-za") {
      return b.name.localeCompare(a.name);
    } else if (sortBy === "size-desc") {
      // simple weight parsing (e.g., "14.2 KB", "1.2 MB")
      const getBytes = (s: string) => {
        const val = parseFloat(s) || 0;
        if (s.toLowerCase().includes("mb")) return val * 1024 * 1024;
        if (s.toLowerCase().includes("kb")) return val * 1024;
        return val;
      };
      return getBytes(b.size) - getBytes(a.size);
    } else if (sortBy === "size-asc") {
      const getBytes = (s: string) => {
        const val = parseFloat(s) || 0;
        if (s.toLowerCase().includes("mb")) return val * 1024 * 1024;
        if (s.toLowerCase().includes("kb")) return val * 1024;
        return val;
      };
      return getBytes(a.size) - getBytes(b.size);
    }
    return 0;
  });

  return (
    <div 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`bg-white border-2 p-5 shadow-sm text-left grid grid-cols-1 lg:grid-cols-4 gap-6 transition-all duration-200 rounded-sm relative ${
        isDragOver ? "border-brand-orange bg-orange-50/20" : "border-brand-navy"
      }`}
    >
      
      {/* 1. DIRECTORY LIST SIDEBAR */}
      <div className="lg:col-span-1 space-y-4 border-r border-slate-100 pr-4">
        <div className="flex justify-between items-center border-b pb-2">
          <h3 className="font-bold text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
            <Folder className="w-4 h-4 text-brand-orange" />
            Media Directories
          </h3>
          {uploading && <RefreshCw className="w-3.5 h-3.5 text-brand-orange animate-spin" />}
        </div>

        {/* Dynamic Folder Scroller */}
        <div className="space-y-1 max-h-[300px] lg:max-h-[450px] overflow-y-auto pr-1">
          {/* Virtual Categories */}
          <button
            onClick={() => { setSelectedFolder("All"); setSelectedIds([]); }}
            className={`w-full p-2 text-xs font-bold uppercase tracking-wider text-left transition-all flex items-center justify-between rounded cursor-pointer ${
              selectedFolder === "All" ? "bg-brand-navy text-white" : "text-slate-600 hover:bg-slate-50 hover:text-brand-orange"
            }`}
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>All Assets</span>
            </div>
            <span className="text-[10px] font-mono opacity-60">{mediaList.length}</span>
          </button>

          <button
            onClick={() => { setSelectedFolder("Favorites"); setSelectedIds([]); }}
            className={`w-full p-2 text-xs font-bold uppercase tracking-wider text-left transition-all flex items-center justify-between rounded cursor-pointer ${
              selectedFolder === "Favorites" ? "bg-brand-navy text-white" : "text-slate-600 hover:bg-slate-50 hover:text-brand-orange"
            }`}
          >
            <div className="flex items-center gap-2">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>Favorites</span>
            </div>
            <span className="text-[10px] font-mono opacity-60">{mediaList.filter(m => m.favorite).length}</span>
          </button>

          <button
            onClick={() => { setSelectedFolder("Recently Uploaded"); setSelectedIds([]); }}
            className={`w-full p-2 text-xs font-bold uppercase tracking-wider text-left transition-all flex items-center justify-between rounded cursor-pointer ${
              selectedFolder === "Recently Uploaded" ? "bg-brand-navy text-white" : "text-slate-600 hover:bg-slate-50 hover:text-brand-orange"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Recently Added</span>
            </div>
            <span className="text-[10px] font-mono opacity-60">
              {mediaList.filter(m => (Date.now() - new Date(m.created_at).getTime()) <= 24*60*60*1000).length}
            </span>
          </button>

          <div className="h-px bg-slate-200 my-2" />

          {/* Standard and custom folders */}
          {folders.map(f => (
            <div key={f} className="group/folder flex items-center justify-between rounded hover:bg-slate-50">
              <button
                onClick={() => { setSelectedFolder(f); setSelectedIds([]); }}
                className={`flex-1 p-2 text-xs font-bold uppercase tracking-wider text-left transition-all flex items-center justify-between rounded cursor-pointer ${
                  selectedFolder === f 
                    ? "bg-brand-navy/90 text-white" 
                    : "text-slate-600 hover:text-brand-orange"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Folder className={`w-3.5 h-3.5 ${selectedFolder === f ? "text-brand-orange" : "text-slate-400"}`} />
                  <span className="truncate max-w-[120px]">{f}</span>
                </div>
                <span className="text-[10px] font-mono opacity-60">
                  {mediaList.filter(m => m.folder === f).length}
                </span>
              </button>
              
              {!["Products", "Hero Images", "Gallery", "Logos", "PDFs", "Documents", "Videos"].includes(f) && canModify && (
                <button
                  onClick={() => handleDeleteFolder(f)}
                  className="p-1.5 opacity-0 group-hover/folder:opacity-100 text-slate-400 hover:text-rose-600 rounded transition-opacity"
                  title="Remove Folder"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* CREATE FOLDER OPTION */}
        {canModify && (
          <div className="pt-2 border-t border-slate-100">
            {!showFolderForm ? (
              <button
                onClick={() => setShowFolderForm(true)}
                className="w-full py-2 px-3 border border-dashed border-slate-300 text-slate-600 hover:text-brand-orange hover:border-brand-orange text-xs font-bold uppercase flex items-center justify-center gap-1.5 rounded cursor-pointer transition-all"
              >
                <FolderPlus className="w-4 h-4" /> Add Directory
              </button>
            ) : (
              <form onSubmit={handleCreateFolder} className="space-y-2 bg-slate-50 p-2.5 border border-slate-200 rounded">
                <label className="block text-[9px] font-bold uppercase text-slate-500">Directory Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Products/Inverters"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-brand-orange bg-white font-mono"
                />
                <div className="flex gap-1">
                  <button
                    type="submit"
                    className="flex-1 py-1.5 bg-brand-navy hover:bg-brand-navy-light text-white text-[10px] font-bold uppercase rounded cursor-pointer"
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFolderForm(false)}
                    className="py-1.5 px-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-bold uppercase rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* FILE UPLOAD TRIGGERS */}
        <div className="pt-4 border-t border-dashed border-slate-200 space-y-3">
          {canModify ? (
            <div className="space-y-2">
              <label className={`w-full py-3 px-4 text-white text-xs font-bold uppercase tracking-wider text-center flex items-center justify-center gap-2 cursor-pointer shadow-sm rounded transition-colors ${
                uploading ? "bg-slate-400 cursor-not-allowed" : "bg-brand-orange hover:bg-brand-orange/90"
              }`}>
                <Upload className={`w-4 h-4 ${uploading ? "animate-spin" : "animate-bounce"}`} />
                {uploading ? "Uploading..." : "Upload Assets"}
                <input
                  type="file"
                  multiple
                  ref={bulkFileInputRef}
                  onChange={(e) => handleBulkUpload(e.target.files)}
                  className="hidden"
                  accept="image/*,application/pdf"
                  disabled={uploading}
                />
              </label>

              {uploadProgress && (
                <div className="bg-orange-50 border border-orange-200 p-2 text-[10px] text-brand-orange font-mono rounded animate-pulse">
                  {uploadProgress}
                </div>
              )}
              
              <div className="p-3 bg-slate-50 border border-slate-200 text-[10px] text-slate-500 leading-relaxed rounded font-mono">
                <span className="font-bold text-brand-navy block uppercase mb-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-brand-orange" /> Drag & Drop Active
                </span>
                Drop files anywhere here to automatically optimize, compress, and store in <b>{selectedFolder === "All" ? "Products" : selectedFolder}</b>.
              </div>
            </div>
          ) : (
            <div className="p-3 bg-amber-50 border border-amber-200 text-xs text-amber-800 rounded flex gap-2">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold uppercase block text-[10px]">Read-Only Operators Mode</span>
                Your current account permissions limit access to browsing only. Uploads & modifications are locked.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. MEDIA DISPLAY PANEL */}
      <div className="lg:col-span-3 space-y-4 flex flex-col justify-between">
        
        <div className="space-y-3">
          {/* Top filter, search, and sort bars */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
                {pickerMode ? "Deploy Media Selection" : "Enterprise Media System"}
                {!canModify && <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-mono font-bold">🔒 READ ONLY</span>}
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                Store: <b>Supabase Storage S3</b> • Target Path: <code>/{selectedFolder}</code>
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search name, category, extension..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 text-xs focus:border-brand-orange focus:outline-none rounded font-mono"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
          </div>

          {/* Sorters and Quick Type Filters */}
          <div className="flex flex-wrap justify-between items-center gap-2 bg-slate-50 p-2.5 border border-slate-100 rounded-sm">
            {/* Quick Type Selection */}
            <div className="flex gap-1 text-[10px] font-bold uppercase">
              <button
                onClick={() => setFilterType("all")}
                className={`px-2.5 py-1.5 border rounded-sm cursor-pointer ${
                  filterType === "all" ? "bg-white border-brand-navy text-brand-navy shadow-xs" : "border-slate-200 text-slate-500 hover:bg-white"
                }`}
              >
                All Types
              </button>
              <button
                onClick={() => setFilterType("images")}
                className={`px-2.5 py-1.5 border rounded-sm cursor-pointer ${
                  filterType === "images" ? "bg-white border-brand-navy text-brand-navy shadow-xs" : "border-slate-200 text-slate-500 hover:bg-white"
                }`}
              >
                Images (WebP)
              </button>
              <button
                onClick={() => setFilterType("pdfs")}
                className={`px-2.5 py-1.5 border rounded-sm cursor-pointer ${
                  filterType === "pdfs" ? "bg-white border-brand-navy text-brand-navy shadow-xs" : "border-slate-200 text-slate-500 hover:bg-white"
                }`}
              >
                PDFs
              </button>
              <button
                onClick={() => setFilterType("docs")}
                className={`px-2.5 py-1.5 border rounded-sm cursor-pointer ${
                  filterType === "docs" ? "bg-white border-brand-navy text-brand-navy shadow-xs" : "border-slate-200 text-slate-500 hover:bg-white"
                }`}
              >
                CAD & Docs
              </button>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase font-mono flex items-center gap-1">
                <ArrowUpDown className="w-3 h-3" /> Sort by:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white border border-slate-200 text-[11px] font-mono p-1 rounded focus:outline-none focus:border-brand-orange"
              >
                <option value="newest">Upload Date: Newest First</option>
                <option value="oldest">Upload Date: Oldest First</option>
                <option value="name-az">Name: A to Z</option>
                <option value="name-za">Name: Z to A</option>
                <option value="size-desc">Size: Large to Small</option>
                <option value="size-asc">Size: Small to Large</option>
              </select>
            </div>
          </div>

          {/* Active selection bar / bulk actions */}
          {selectedIds.length > 0 && (
            <div className="bg-brand-navy text-white p-3 border border-brand-orange flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-fadeIn shadow rounded-sm">
              <div className="text-xs font-mono">
                <span className="font-bold text-brand-orange">{selectedIds.length}</span> asset(s) selected for bulk modifications
              </div>

              <div className="flex flex-wrap gap-1.5">
                {canModify && (
                  <>
                    <button
                      onClick={() => handleBulkFavorite(true)}
                      className="px-2.5 py-1 bg-white/10 hover:bg-amber-600 text-[10px] font-bold uppercase rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" /> Star
                    </button>
                    
                    <button
                      onClick={() => handleBulkFavorite(false)}
                      className="px-2.5 py-1 bg-white/10 hover:bg-slate-700 text-[10px] font-bold uppercase rounded flex items-center gap-1 cursor-pointer"
                    >
                      Unstar
                    </button>

                    <div className="relative">
                      <button
                        onClick={() => setShowBulkMoveMenu(!showBulkMoveMenu)}
                        className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-[10px] font-bold uppercase rounded flex items-center gap-1 cursor-pointer"
                      >
                        <Move className="w-3 h-3" /> Move To...
                      </button>
                      
                      {showBulkMoveMenu && (
                        <div className="absolute right-0 bottom-full mb-1 z-50 bg-white border-2 border-brand-navy p-2 text-slate-800 space-y-1.5 w-44 rounded-sm shadow-xl">
                          <span className="block text-[9px] font-bold text-slate-400 uppercase font-mono border-b pb-1">Move Selected:</span>
                          <div className="max-h-32 overflow-y-auto space-y-0.5">
                            {folders.map(f => (
                              <button
                                key={f}
                                onClick={() => handleBulkMove(f)}
                                className="w-full text-left p-1 hover:bg-brand-orange hover:text-white text-[10px] uppercase font-bold truncate rounded-xs"
                              >
                                {f}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleBulkDelete}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-[10px] font-bold uppercase rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Delete Batch
                    </button>
                  </>
                )}

                <button
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1 bg-white/20 hover:bg-white/30 text-[10px] font-bold uppercase rounded cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* 3. GRID OF MEDIA ASSETS */}
          {loading ? (
            <div className="p-16 text-center text-sm font-mono text-slate-400 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-brand-orange" />
              Scanning active directory storage blocks...
            </div>
          ) : sortedMedia.length === 0 ? (
            <div className="p-16 text-center text-slate-400 text-xs border-2 border-dashed border-slate-200 bg-slate-50 rounded">
              No media files found matching current parameters in folder <b>{selectedFolder}</b>.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {/* Select All Option Header */}
              <div className="col-span-full flex justify-between items-center bg-slate-50 p-2 border border-slate-200/60 rounded-sm">
                <label className="flex items-center gap-2 cursor-pointer text-[10px] font-bold uppercase text-slate-600">
                  <input
                    type="checkbox"
                    checked={sortedMedia.length > 0 && sortedMedia.every(m => selectedIds.includes(m.id))}
                    onChange={() => handleSelectAll(sortedMedia)}
                    className="accent-brand-navy cursor-pointer"
                  />
                  <span>Select / Deselect all {sortedMedia.length} assets</span>
                </label>
                <span className="text-[10px] font-mono text-slate-400">Filtered View</span>
              </div>

              {sortedMedia.map(file => {
                const isImage = file.type.startsWith("image/");
                const isPdf = file.type === "application/pdf";
                const usages = file.usage || [];
                const isUsed = usages.length > 0;
                const isReplacing = replacingId === file.id;
                const isSelected = selectedIds.includes(file.id);

                return (
                  <div 
                    key={file.id}
                    className={`border-2 bg-slate-50/50 hover:border-brand-navy hover:shadow-md transition-all p-3 space-y-2 relative flex flex-col justify-between rounded-sm ${
                      isSelected ? "border-brand-orange bg-orange-50/10" : isUsed ? "border-emerald-100" : "border-slate-100"
                    }`}
                  >
                    {/* Corner Selection Checkbox */}
                    <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleCheckboxToggle(file.id)}
                        className="w-3.5 h-3.5 accent-brand-navy rounded cursor-pointer"
                      />
                      
                      {file.favorite && (
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 stroke-1 shadow-sm" />
                      )}
                    </div>

                    {/* Usage Count Badge */}
                    {isUsed && (
                      <div className="absolute top-2 right-2 z-10 bg-emerald-600 text-white text-[8px] font-bold font-mono px-1.5 py-0.5 rounded-sm uppercase tracking-wider shadow">
                        {usages.length} Use{usages.length > 1 ? "s" : ""}
                      </div>
                    )}

                    {/* File Preview Container */}
                    <div className="h-32 bg-white border border-slate-100 flex items-center justify-center overflow-hidden relative group rounded-xs mt-4">
                      {isReplacing ? (
                        <div className="absolute inset-0 bg-slate-900/40 flex flex-col items-center justify-center text-white text-[11px] font-bold uppercase gap-2 font-mono">
                          <RefreshCw className="w-5 h-5 animate-spin text-brand-orange" />
                          Replacing...
                        </div>
                      ) : isImage ? (
                        <img 
                          src={file.url} 
                          alt={file.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                      ) : isPdf ? (
                        <div className="text-center p-3">
                          <FileText className="w-10 h-10 text-rose-500 mx-auto stroke-[1.5]" />
                          <span className="text-[8px] font-bold font-mono uppercase text-slate-400">PDF Document</span>
                        </div>
                      ) : (
                        <div className="text-center p-3">
                          <FileText className="w-10 h-10 text-brand-navy mx-auto stroke-[1.5]" />
                          <span className="text-[8px] font-bold font-mono uppercase text-slate-400">Specification File</span>
                        </div>
                      )}

                      {/* Overlays / Hover Commands */}
                      {!isReplacing && (
                        <div className="absolute inset-0 bg-brand-navy/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 z-20">
                          <button
                            onClick={() => setPreviewFile(file)}
                            className="px-3 py-1 bg-brand-orange text-white text-[10px] font-bold uppercase tracking-wider rounded-xs cursor-pointer hover:bg-brand-orange/90 flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" /> Inspect Asset
                          </button>
                          
                          {pickerMode && onSelect && (
                            <button
                              onClick={() => onSelect(file.url)}
                              className="px-3 py-1 bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider rounded-xs cursor-pointer hover:bg-emerald-700 flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" /> Select URL
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Metadata & Inline Names */}
                    <div className="space-y-1">
                      {renameId === file.id ? (
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            className="w-full border border-brand-orange text-[10px] px-1.5 py-1 text-slate-800 rounded font-mono"
                          />
                          <button
                            onClick={() => handleSaveRename(file)}
                            className="p-1 bg-brand-orange text-white text-[10px] uppercase font-bold rounded-xs"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-bold text-[11px] text-brand-navy block truncate max-w-[110px] uppercase leading-tight font-sans" title={file.name}>
                            {file.name}
                          </span>
                          {canModify && (
                            <button 
                              onClick={() => { setRenameId(file.id); setRenameValue(file.name); }}
                              className="text-slate-400 hover:text-brand-orange cursor-pointer"
                              title="Rename Asset"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono">
                        <span>{file.size}</span>
                        <span className="truncate max-w-[85px]">Dir: {file.folder}</span>
                      </div>

                      {/* Display Live embed location counts */}
                      <div className="pt-1 border-t border-slate-100">
                        {isUsed ? (
                          <div className="space-y-1">
                            <span className="text-[8px] font-black font-mono text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded-xs block text-center uppercase tracking-wider">
                              Embedded reference ({usages.length})
                            </span>
                            <div className="max-h-12 overflow-y-auto text-[8px] font-mono text-slate-500 space-y-0.5 leading-tight">
                              {usages.map((u, i) => (
                                <button 
                                  key={i} 
                                  onClick={() => triggerUsageNavigation(u)}
                                  className="w-full text-left truncate border-l-2 border-slate-200 pl-1 hover:border-brand-orange hover:text-brand-orange cursor-pointer block font-bold"
                                  title="Click to navigate directly to configuration page"
                                >
                                  • {u} →
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[8px] font-bold font-mono text-slate-400 bg-slate-100 px-1 py-0.5 rounded-xs block text-center uppercase tracking-wider">
                            Orphan / Unused file
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Individual File Actions Bar */}
                    <div className="flex gap-1 border-t border-slate-100 pt-2 text-[10px] font-bold">
                      <button
                        onClick={() => handleCopyUrl(file)}
                        className="flex-1 py-1 px-1.5 bg-slate-100 hover:bg-brand-navy hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-0.5 uppercase text-[9px] rounded-xs font-bold"
                      >
                        {copiedId === file.id ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-2.5 h-2.5 text-slate-400" /> Copy URL
                          </>
                        )}
                      </button>
                      
                      {canModify && (
                        <>
                          {/* Favorite toggle star */}
                          <button
                            onClick={() => handleToggleFavorite(file)}
                            className="p-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xs border border-amber-200 cursor-pointer"
                            title="Favorite Asset"
                          >
                            <Star className={`w-3 h-3 ${file.favorite ? "fill-amber-400 text-amber-500" : ""}`} />
                          </button>

                          {/* Inline Replace */}
                          <label className="p-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xs cursor-pointer border border-blue-200 transition-colors" title="Replace file payload conserving URL">
                            <RefreshCw className="w-3 h-3" />
                            <input
                              type="file"
                              onChange={(e) => handleReplaceImage(e, file)}
                              className="hidden"
                              accept={file.type}
                              disabled={uploading}
                            />
                          </label>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(file)}
                            className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xs cursor-pointer border border-rose-200"
                            title="Delete Asset"
                          >
                            <Trash className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3. GLOBAL DETAIL & PREVIEW MODAL */}
      {previewFile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-brand-navy/70 backdrop-blur-xs">
          <div className="bg-white w-full max-w-2xl p-5 shadow-2xl space-y-4 border-t-4 border-brand-orange rounded-sm animate-scaleIn">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="font-mono text-xs font-bold text-slate-400">Enterprise Asset Inspector</span>
              <button 
                onClick={() => setPreviewFile(null)}
                className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Close View
              </button>
            </div>

            <div className="h-96 bg-slate-900 flex items-center justify-center overflow-hidden rounded-xs relative">
              {previewFile.type.startsWith("image/") ? (
                <img 
                  src={previewFile.url} 
                  alt={previewFile.name} 
                  className="max-h-full max-w-full object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="text-center text-slate-400 space-y-3 font-mono p-4">
                  <FileText className="w-16 h-16 text-slate-500 mx-auto" />
                  <p className="text-sm font-bold text-white">Non-Image Document Payload</p>
                  <p className="text-xs text-slate-400">File MIME Type: {previewFile.type}</p>
                  <p className="text-xs text-slate-400">Size: {previewFile.size}</p>
                  
                  <div className="pt-4">
                    <a
                      href={previewFile.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-brand-orange hover:bg-brand-orange/95 text-white font-bold text-xs uppercase tracking-wider rounded-xs inline-flex items-center gap-1.5"
                    >
                      <FileDown className="w-4 h-4" /> Download / View In New Tab <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-slate-600 border-t pt-3">
              <div className="space-y-1 bg-slate-50 p-3 border border-slate-200/60 rounded-xs">
                <p className="font-bold text-brand-navy border-b pb-1 mb-1.5 uppercase">File Properties:</p>
                <p className="truncate"><b>Path Name:</b> {previewFile.name}</p>
                <p><b>Directory Folder:</b> {previewFile.folder}</p>
                <p><b>Weight/Size:</b> {previewFile.size}</p>
                <p><b>Mime Type:</b> {previewFile.type}</p>
                <p><b>Indexed On:</b> {new Date(previewFile.created_at).toLocaleString()}</p>
                
                {canModify && (
                  <div className="pt-2 flex gap-1.5">
                    <button
                      onClick={() => handleToggleFavorite(previewFile)}
                      className="flex-1 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-xs text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Star className={`w-3 h-3 ${previewFile.favorite ? "fill-amber-400 text-amber-500" : ""}`} />
                      {previewFile.favorite ? "Starred Favorite" : "Add Favorite"}
                    </button>
                    
                    <a
                      href={previewFile.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 bg-white border border-slate-300 hover:border-slate-400 text-slate-700 rounded-xs text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Raw URL <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                )}
              </div>
              
              <div className="space-y-1.5 bg-slate-50 p-3 border border-slate-200/60 rounded-xs">
                <p className="font-bold text-brand-navy border-b pb-1 uppercase">Active CMS & Inventory Linkages:</p>
                {previewFile.usage && previewFile.usage.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 font-bold uppercase rounded-xs">
                      Live Dependency Detected - Deletion Locked
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-[10px] text-slate-700 max-h-24 overflow-y-auto">
                      {previewFile.usage.map((u, i) => (
                        <li key={i}>
                          <button
                            onClick={() => triggerUsageNavigation(u)}
                            className="text-left font-bold text-brand-navy hover:text-brand-orange hover:underline cursor-pointer"
                          >
                            {u}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[8px] text-slate-400 leading-normal italic">
                      Clicking on a linkage above redirects your workspace immediately to edit the referencing entity.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 font-bold uppercase rounded-xs">
                      No live layout dependencies found
                    </p>
                    <p className="text-[10px] text-slate-400 leading-relaxed italic">
                      This file is safe to permanently purge from S3 storage blocks.
                    </p>
                    {canModify && (
                      <button
                        onClick={() => { const f = previewFile; setPreviewFile(null); handleDelete(f); }}
                        className="py-1 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[10px] font-bold uppercase rounded-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Trash className="w-3.5 h-3.5" /> Purge Asset
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. DUPLICATE DETECTION RESOLUTION DIALOG */}
      {duplicateQueue && duplicateQueue.files[duplicateQueue.currentIndex] && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md p-5 shadow-2xl space-y-4 border-2 border-brand-orange rounded-sm animate-scaleIn">
            
            <div className="flex items-center gap-2.5 text-brand-orange">
              <AlertCircle className="w-6 h-6 animate-pulse" />
              <h3 className="text-sm font-black uppercase tracking-tight text-brand-navy">
                Asset Duplicate Detected
              </h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              An asset named <code className="bg-slate-100 px-1 py-0.5 text-brand-orange font-bold text-[10px] break-all">{
                (() => {
                  const f = duplicateQueue.files[duplicateQueue.currentIndex];
                  return f.type.startsWith("image/") ? f.name.substring(0, f.name.lastIndexOf(".")) + ".webp" : f.name;
                })()
              }</code> already exists inside the folder directory <b className="uppercase">{duplicateQueue.existingMedia.folder}</b>.
            </p>

            <div className="bg-slate-50 p-3 border border-slate-200 text-[10px] font-mono text-slate-600 space-y-1.5 rounded-xs">
              <p className="font-bold text-brand-navy uppercase mb-1">Existing Asset Metadata:</p>
              <p><b>Public URL:</b> <a href={duplicateQueue.existingMedia.url} target="_blank" rel="noreferrer" className="text-brand-orange hover:underline truncate inline-block max-w-[200px]">{duplicateQueue.existingMedia.url}</a></p>
              <p><b>Payload Size:</b> {duplicateQueue.existingMedia.size}</p>
              <p><b>Indexed:</b> {new Date(duplicateQueue.existingMedia.created_at).toLocaleString()}</p>
            </div>

            <div className="space-y-2 pt-2 text-xs font-bold uppercase">
              <button
                onClick={() => resolveDuplicate("overwrite")}
                className="w-full py-2.5 bg-brand-navy hover:bg-brand-navy-light text-white rounded-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-brand-orange" /> Overwrite Existing Asset
              </button>

              <button
                onClick={() => resolveDuplicate("rename")}
                className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Star className="w-3.5 h-3.5" /> Keep Both (Auto-Rename New Asset)
              </button>

              <button
                onClick={() => resolveDuplicate("skip")}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xs cursor-pointer"
              >
                Skip / Skip Upload
              </button>
            </div>

            <div className="text-[10px] text-center font-mono text-slate-400">
              Queue Progress: {duplicateQueue.currentIndex + 1} of {duplicateQueue.files.length} uploads
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
