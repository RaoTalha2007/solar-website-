import React, { useState } from "react";
import MediaPicker from "./MediaPicker";
import { 
  Briefcase, CheckCircle2, Clipboard, ShieldCheck, MapPin, 
  User, Link2, Calendar, AlertCircle, Eye, Trash, Save, HardDrive 
} from "lucide-react";
import { Project as BaseProject, Lead } from "../../types";

export interface Project extends BaseProject {
  surveyCoordinates?: string;
  blueprintLink?: string;
  netMeteringCertificate?: string;
  qualityCertificate?: string;
  targetCompletionDate?: string;
  engineeringNotes?: string;
  capacity?: string;
}

interface AdminProjectsProps {
  projects: Project[];
  leads: Lead[];
  onUpdateProjectStage: (id: string, stage: "Pending" | "Survey" | "Installation" | "Testing" | "Completed") => void;
  onUpdateFullProject?: (proj: Project) => void;
  onDeleteProject?: (id: string) => void;
}

export default function AdminProjects({
  projects = [],
  leads = [],
  onUpdateProjectStage,
  onUpdateFullProject,
  onDeleteProject
}: AdminProjectsProps) {
  
  const [editingProj, setEditingProj] = useState<Project | null>(null);

  // Editable Form states
  const [assignedEngineer, setAssignedEngineer] = useState("");
  const [surveyCoordinates, setSurveyCoordinates] = useState("");
  const [blueprintLink, setBlueprintLink] = useState("");
  const [netMeteringCertificate, setNetMeteringCertificate] = useState("");
  const [qualityCertificate, setQualityCertificate] = useState("");
  const [targetCompletionDate, setTargetCompletionDate] = useState("");
  const [engineeringNotes, setEngineeringNotes] = useState("");

  const engineers = [
    "Engr. Tahir Shah (Senior Field Supervisor)",
    "Engr. Hamza Alvi (Mounting Technician)",
    "Engr. Zainab Raza (Grid Testing Specialist)",
    "Engr. Bilawal Ahmed (Structural Assessor)"
  ];

  const handleEditClick = (proj: Project) => {
    setEditingProj(proj);
    setAssignedEngineer(proj.assignedEngineer || "");
    setSurveyCoordinates(proj.surveyCoordinates || "24.8607, 67.0011");
    setBlueprintLink(proj.blueprintLink || "");
    setNetMeteringCertificate(proj.netMeteringCertificate || "");
    setQualityCertificate(proj.qualityCertificate || "");
    setTargetCompletionDate(proj.targetCompletionDate || "");
    setEngineeringNotes(proj.engineeringNotes || "");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProj) return;

    const updated: Project = {
      ...editingProj,
      assignedEngineer,
      surveyCoordinates,
      blueprintLink,
      netMeteringCertificate,
      qualityCertificate,
      targetCompletionDate,
      engineeringNotes
    };

    if (onUpdateFullProject) {
      onUpdateFullProject(updated);
    } else {
      // Direct write fallback
      const list = JSON.parse(localStorage.getItem("bsec_projects") || "[]") as Project[];
      const idx = list.findIndex(p => p.id === editingProj.id);
      if (idx >= 0) {
        list[idx] = updated;
        localStorage.setItem("bsec_projects", JSON.stringify(list));
      }
    }

    setEditingProj(null);
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-brand-orange" />
            Field Engineering Deployments Dashboard
          </h2>
          <p className="text-xs text-slate-500">
            Track structure layouts, supervise physical panel mountings, schedule Net Metering testing, and dispatch engineers.
          </p>
        </div>
      </div>

      {editingProj && (
        <form onSubmit={handleFormSubmit} className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2 font-mono">
            <h3 className="text-xs font-bold uppercase text-brand-navy">
              Configure Deployment Specs: {editingProj.customerName}
            </h3>
            <button
              type="button"
              onClick={() => setEditingProj(null)}
              className="text-xs font-bold text-slate-400 hover:text-rose-500 uppercase cursor-pointer"
            >
              Cancel Edit
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Assigned Lead Solar Field Engineer</label>
              <select
                value={assignedEngineer}
                onChange={(e) => setAssignedEngineer(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-bold text-slate-700"
              >
                <option value="">Select On-Site Lead</option>
                {engineers.map(eng => (
                  <option key={eng} value={eng}>{eng}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Structural Assessment Deadline</label>
              <input
                type="date"
                value={targetCompletionDate}
                onChange={(e) => setTargetCompletionDate(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Structural Geo GPS coordinates</label>
              <input
                type="text"
                placeholder="Latitude, Longitude (e.g. 24.8607, 67.0011)"
                value={surveyCoordinates}
                onChange={(e) => setSurveyCoordinates(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded font-mono"
              />
            </div>

            <div className="space-y-1">
              <MediaPicker
                value={blueprintLink}
                onChange={(url) => setBlueprintLink(url)}
                label="Uploaded Engineering Drawing / CAD blueprint (PDF / Image)"
                allowedTypes={["application/pdf", "image/"]}
                placeholder="No CAD blueprint selected"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <MediaPicker
                value={netMeteringCertificate}
                onChange={(url) => setNetMeteringCertificate(url)}
                label="Net Metering Compliance Certificate (PDF)"
                allowedTypes={["application/pdf", "image/"]}
                placeholder="No compliance document uploaded"
              />
            </div>

            <div className="space-y-1">
              <MediaPicker
                value={qualityCertificate}
                onChange={(url) => setQualityCertificate(url)}
                label="Quality Assurance & Inspection Certificate (PDF)"
                allowedTypes={["application/pdf", "image/"]}
                placeholder="No QA inspection sheet selected"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[9px] font-bold uppercase text-slate-500">On-Site Obstruction Notes / Shadow Assessments</label>
            <textarea
              rows={3}
              placeholder="e.g. Roof space is clear of water-tank shadow castings. Recommended 15-degree tilt mounting stand."
              value={engineeringNotes}
              onChange={(e) => setEngineeringNotes(e.target.value)}
              className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Save className="w-4 h-4 text-brand-orange" /> Commit Engineering Specifications
          </button>
        </form>
      )}

      {/* Grid view of projects stages */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map((proj) => (
          <div key={proj.id} className="border-2 border-brand-navy p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">Sizing: {proj.capacity}</span>
                  <h3 className="font-black text-brand-navy text-sm uppercase block truncate max-w-[160px] mt-0.5">{proj.customerName}</h3>
                </div>
                
                {/* Stage dropdown */}
                <select
                  value={proj.stage}
                  onChange={(e) => onUpdateProjectStage(proj.id, e.target.value as any)}
                  className={`p-1 border text-[10px] font-bold uppercase rounded cursor-pointer ${
                    proj.stage === "Completed" 
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200" 
                      : proj.stage === "Testing" 
                      ? "bg-cyan-50 text-cyan-800 border-cyan-200" 
                      : proj.stage === "Installation" 
                      ? "bg-orange-50 text-brand-orange border-orange-200" 
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  <option value="Pending">Pending</option>
                  <option value="Survey">Survey</option>
                  <option value="Installation">Installation</option>
                  <option value="Testing">Testing</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              {/* Progress indicator bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[9px] font-mono font-bold text-slate-400">
                  <span>DEPLOYMENT STAGE STATUS</span>
                  <span>
                    {proj.stage === "Pending" ? "10%" : proj.stage === "Survey" ? "30%" : proj.stage === "Installation" ? "60%" : proj.stage === "Testing" ? "85%" : "100%"}
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-brand-orange transition-all duration-500"
                    style={{ 
                      width: proj.stage === "Pending" ? "10%" : proj.stage === "Survey" ? "30%" : proj.stage === "Installation" ? "60%" : proj.stage === "Testing" ? "85%" : "100%" 
                    }}
                  />
                </div>
              </div>

              {/* Coordinates specs summary */}
              <div className="bg-slate-50 p-3 text-[11px] space-y-2 border border-slate-200 font-mono">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate"><b>Lead:</b> {proj.assignedEngineer || "Unassigned"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span><b>GPS:</b> {proj.surveyCoordinates || "24.8607, 67.0011"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span><b>Target:</b> {proj.targetCompletionDate || "2026-07-25"}</span>
                </div>

                {proj.blueprintLink && (
                  <a
                    href={proj.blueprintLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 py-1 px-2 bg-white border border-slate-200 text-[10px] text-brand-orange uppercase font-bold flex items-center justify-center gap-1 hover:border-brand-orange rounded"
                  >
                    <Link2 className="w-3 h-3" /> Structural CAD blueprint
                  </a>
                )}

                {proj.netMeteringCertificate && (
                  <a
                    href={proj.netMeteringCertificate}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 py-1 px-2 bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-700 uppercase font-bold flex items-center justify-center gap-1 hover:border-emerald-500 rounded"
                  >
                    <Link2 className="w-3 h-3" /> Net Metering compliance Doc
                  </a>
                )}

                {proj.qualityCertificate && (
                  <a
                    href={proj.qualityCertificate}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 py-1 px-2 bg-blue-50 border border-blue-200 text-[10px] text-blue-700 uppercase font-bold flex items-center justify-center gap-1 hover:border-blue-500 rounded"
                  >
                    <Link2 className="w-3 h-3" /> QA inspection sheet
                  </a>
                )}
              </div>

              {proj.engineeringNotes && (
                <div className="p-2.5 bg-yellow-50 text-[10px] text-slate-600 italic leading-relaxed border-l-2 border-yellow-400">
                  "{proj.engineeringNotes}"
                </div>
              )}
            </div>

            <div className="flex gap-2 border-t border-slate-100 pt-3">
              <button
                onClick={() => handleEditClick(proj)}
                className="flex-1 py-1.5 bg-brand-navy hover:bg-brand-navy/90 text-white text-[10px] font-bold uppercase tracking-wider rounded cursor-pointer text-center"
              >
                Deploy Parameters
              </button>
              {onDeleteProject && (
                <button
                  onClick={() => onDeleteProject(proj.id)}
                  className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded cursor-pointer"
                  title="Delete project"
                >
                  <Trash className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
