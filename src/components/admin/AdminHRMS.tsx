import React, { useState, useEffect } from "react";
import { 
  Users, UserCheck, Calendar, Briefcase, CreditCard, Award, 
  Trash2, Plus, Edit2, Search, Check, X, FileText, AlertTriangle, 
  MapPin, Clock, Shield, Database, Sparkles, Filter, ChevronRight, 
  BarChart2, Landmark, CheckSquare, Download, Upload, UserMinus, 
  ArrowUpRight, Heart, BookOpen
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

// Interfaces to match our global types
interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joinedDate: string;
  status: "Active" | "On Leave" | "Offboarded";
  salary: number;
  allowances: number;
  deductions: number;
  bonuses: number;
  bankName: string;
  bankAccount: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  skills: string[];
  certifications: string[];
  education: string;
  experience: string;
  documents?: { name: string; url: string; category: string }[];
  exitDate?: string;
  exitReason?: string;
}

interface Attendance {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn: string;
  checkOut?: string;
  status: "Present" | "Late" | "Absent" | "Half-Day";
  lateArrival: boolean;
  overtimeHours: number;
}

interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: "Annual" | "Sick" | "Maternity" | "Paternity" | "Unpaid" | "Casual";
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  approvedBy?: string;
  created_at: string;
}

interface Applicant {
  id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  stage: "Applied" | "Screening" | "Interview" | "Offered" | "Hired" | "Rejected";
  evaluationRating: number;
  resumeName: string;
  salaryExpectation: number;
  offerLetterSent: boolean;
  notes: string;
  created_at: string;
}

interface PayrollPeriod {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  bonuses: number;
  netSalary: number;
  status: "Draft" | "Approved" | "Paid";
  paidDate?: string;
}

interface PerformanceReview {
  id: string;
  employeeId: string;
  employeeName: string;
  reviewerId: string;
  reviewerName: string;
  period: string;
  goals: string[];
  kpis: { metric: string; target: string; achieved: string }[];
  rating: number; // 1-5
  managerComments: string;
  promotionRecommended: boolean;
  status: "Draft" | "Completed";
  created_at: string;
}

interface TrainingCourse {
  id: string;
  courseName: string;
  description: string;
  trainers: string;
  startDate: string;
  endDate: string;
  attendees: string[]; // employee ids
  status: "Upcoming" | "In Progress" | "Completed" | "Cancelled";
}

interface HRAsset {
  id: string;
  name: string;
  type: "Laptop" | "Phone" | "Vehicle" | "Engineering Kit" | "Access Card";
  serialNo: string;
  value: number;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  assignedDate?: string;
  returnedDate?: string;
  condition: "New" | "Good" | "Fair" | "Damaged";
  notes?: string;
}

interface Offboarding {
  id: string;
  employeeId: string;
  employeeName: string;
  exitDate: string;
  reason: string;
  clearanceStatus: boolean;
  clearanceDetails: string;
  experienceLetterIssued: boolean;
  relievingLetterIssued: boolean;
  status: "In Progress" | "Completed";
  created_at: string;
}

export default function AdminHRMS() {
  const [subTab, setSubTab] = useState<"dashboard" | "employees" | "attendance" | "leaves" | "recruitment" | "payroll" | "performance" | "assets">("dashboard");
  
  // Data States
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [recruitment, setRecruitment] = useState<Applicant[]>([]);
  const [payroll, setPayroll] = useState<PayrollPeriod[]>([]);
  const [performance, setPerformance] = useState<PerformanceReview[]>([]);
  const [trainings, setTrainings] = useState<TrainingCourse[]>([]);
  const [assets, setAssets] = useState<HRAsset[]>([]);
  const [offboarding, setOffboarding] = useState<Offboarding[]>([]);

  // State flags
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Filters
  const [empSearch, setEmpSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");

  // Selection & Forms Modals
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showCandidateModal, setShowCandidateModal] = useState(false);
  const [showLeaveActionModal, setShowLeaveActionModal] = useState<LeaveRequest | null>(null);
  const [showOffboardModal, setShowOffboardModal] = useState(false);

  // New Employee Form
  const [newEmpName, setNewEmpName] = useState("");
  const [newEmpEmail, setNewEmpEmail] = useState("");
  const [newEmpPhone, setNewEmpPhone] = useState("");
  const [newEmpDept, setNewEmpDept] = useState("Operations");
  const [newEmpDesig, setNewEmpDesig] = useState("Engineer");
  const [newEmpSalary, setNewEmpSalary] = useState(85000);
  const [newEmpJoined, setNewEmpJoined] = useState(new Date().toISOString().split("T")[0]);
  const [newEmpBankName, setNewEmpBankName] = useState("HBL");
  const [newEmpBankAccount, setNewEmpBankAccount] = useState("");

  // New Asset Form
  const [newAssetName, setNewAssetName] = useState("");
  const [newAssetType, setNewAssetType] = useState<HRAsset["type"]>("Laptop");
  const [newAssetSerial, setNewAssetSerial] = useState("");
  const [newAssetVal, setNewAssetVal] = useState(120000);
  const [newAssetAssignee, setNewAssetAssignee] = useState("");

  // New Training Form
  const [newTrainCourse, setNewTrainCourse] = useState("");
  const [newTrainDesc, setNewTrainDesc] = useState("");
  const [newTrainers, setNewTrainers] = useState("");
  const [newTrainStart, setNewTrainStart] = useState("");
  const [newTrainEnd, setNewTrainEnd] = useState("");

  // New Performance Form
  const [newPerfEmpId, setNewPerfEmpId] = useState("");
  const [newPerfPeriod, setNewPerfPeriod] = useState("Q3 2026");
  const [newPerfRating, setNewPerfRating] = useState(4);
  const [newPerfComments, setNewPerfComments] = useState("");
  const [newPerfGoals, setNewPerfGoals] = useState("");

  // New Applicant Form
  const [newCandName, setNewCandName] = useState("");
  const [newCandEmail, setNewCandEmail] = useState("");
  const [newCandPhone, setNewCandPhone] = useState("");
  const [newCandPos, setNewCandPos] = useState("Solar Installer");
  const [newCandSal, setNewCandSal] = useState(70000);

  // Offboarding state
  const [exitEmpId, setExitEmpId] = useState("");
  const [exitDate, setExitDate] = useState("");
  const [exitReason, setExitReason] = useState("");

  // Payroll target month
  const [payrollMonth, setPayrollMonth] = useState("2026-07");

  // Load datasets on mount
  useEffect(() => {
    fetchData();
  }, []);

  const token = typeof window !== "undefined" ? localStorage.getItem("bsec_token") : "";
  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
  };

  const fetchData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const endpoints = [
        "employees", "attendance", "leaves", "recruitment", 
        "payroll", "performance", "trainings", "assets", "offboarding"
      ];
      
      const responses = await Promise.all(
        endpoints.map(ep => fetch(`/api/hrms/${ep}`, { headers }).then(r => r.ok ? r.json() : []))
      );

      setEmployees(responses[0]);
      setAttendance(responses[1]);
      setLeaves(responses[2]);
      setRecruitment(responses[3]);
      setPayroll(responses[4]);
      setPerformance(responses[5]);
      setTrainings(responses[6]);
      setAssets(responses[7]);
      setOffboarding(responses[8]);
    } catch (err) {
      console.error(err);
      setError("An unexpected network anomaly blocked data recovery from the Federal HRMS controller.");
    } finally {
      setIsLoading(false);
    }
  };

  // 1. Employee Directory Submission
  const handleHireEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName || !newEmpEmail || !newEmpJoined || !newEmpSalary) {
      setError("Complete all mandatory fields to initiate core workforce credentials.");
      return;
    }
    try {
      const res = await fetch("/api/hrms/employees", {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: newEmpName,
          email: newEmpEmail,
          phone: newEmpPhone,
          department: newEmpDept,
          designation: newEmpDesig,
          joinedDate: newEmpJoined,
          salary: Number(newEmpSalary),
          bankName: newEmpBankName,
          bankAccount: newEmpBankAccount
        })
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to commit employee creation.");
      }

      setSuccess("Workforce profile activated. Automated email credentials dispatched to candidates.");
      setShowEmpModal(false);
      
      // Reset
      setNewEmpName("");
      setNewEmpEmail("");
      setNewEmpPhone("");
      setNewEmpBankAccount("");
      
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 2. Attendance Simulators
  const triggerCheckInSim = async (id: string) => {
    try {
      const res = await fetch("/api/hrms/attendance/check-in", {
        method: "POST",
        headers,
        body: JSON.stringify({ employeeId: id })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Check-In failed.");
      }
      setSuccess("Biometric Check-In simulated successfully.");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const triggerCheckOutSim = async (id: string) => {
    try {
      const res = await fetch("/api/hrms/attendance/check-out", {
        method: "POST",
        headers,
        body: JSON.stringify({ employeeId: id })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Check-Out failed.");
      }
      setSuccess("Biometric Check-Out simulated successfully with overtime calculation.");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 3. Leave approvals
  const handleLeaveAction = async (id: string, status: "Approved" | "Rejected", reason = "") => {
    try {
      const res = await fetch(`/api/hrms/leaves/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ status, rejectionReason: reason })
      });
      if (!res.ok) throw new Error("Leave state update crashed.");
      setSuccess(`Leave application successfully ${status}. Employee scheduled appropriately.`);
      setShowLeaveActionModal(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 4. Recruitment Desk stage update
  const handleCandidateStage = async (id: string, stage: Applicant["stage"]) => {
    try {
      const res = await fetch(`/api/hrms/recruitment/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ stage })
      });
      if (!res.ok) throw new Error("Recruitment pipeline state mutation crashed.");
      setSuccess(`Candidate promoted to stage: ${stage}.`);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Form Candidate Submission
  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/hrms/recruitment", {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: newCandName,
          email: newCandEmail,
          phone: newCandPhone,
          position: newCandPos,
          salaryExpectation: Number(newCandSal)
        })
      });
      if (!res.ok) throw new Error("Failed to enroll applicant.");
      setSuccess("Candidate enrolled to active recruitment pipeline desk.");
      setShowCandidateModal(false);
      setNewCandName("");
      setNewCandEmail("");
      setNewCandPhone("");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 5. Payroll Management actions
  const handleGeneratePayroll = async () => {
    try {
      const res = await fetch("/api/hrms/payroll/generate", {
        method: "POST",
        headers,
        body: JSON.stringify({ month: payrollMonth })
      });
      if (!res.ok) throw new Error("Payroll generation script returned bad status.");
      setSuccess(`Payroll drafts compiled for all active personnel for month [${payrollMonth}]`);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDisbursePayroll = async (id: string) => {
    try {
      const res = await fetch(`/api/hrms/payroll/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ status: "Paid" })
      });
      if (!res.ok) throw new Error("Finance payout API endpoint reported ledger failure.");
      setSuccess("Salary credited. Outflow journal entries posted, bank accounts debited, general ledger synchronized.");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 6. HR Assets Log
  const handleLogAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/hrms/assets", {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: newAssetName,
          type: newAssetType,
          serialNo: newAssetSerial,
          value: Number(newAssetVal),
          assignedEmployeeId: newAssetAssignee || undefined
        })
      });
      if (!res.ok) throw new Error("Asset creation database error.");
      setSuccess("Capital equipment registered in hardware inventory.");
      setShowAssetModal(false);
      setNewAssetName("");
      setNewAssetSerial("");
      setNewAssetAssignee("");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReleaseAsset = async (assetId: string) => {
    try {
      const res = await fetch(`/api/hrms/assets/${assetId}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ assignedEmployeeId: null })
      });
      if (!res.ok) throw new Error("Asset release mutation error.");
      setSuccess("Hardware asset successfully returned, logged to warehouse store.");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 7. Offboarding action
  const handleOffboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exitEmpId || !exitDate || !exitReason) {
      setError("Please complete all offboarding parameters.");
      return;
    }
    try {
      const res = await fetch("/api/hrms/offboarding/initiate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          employeeId: exitEmpId,
          exitDate,
          reason: exitReason
        })
      });
      if (!res.ok) throw new Error("Offboarding process initiation failed.");
      setSuccess("Employee exit process active. Clearance checklists initialized.");
      setShowOffboardModal(false);
      setExitEmpId("");
      setExitReason("");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateClearance = async (id: string, clearanceStatus: boolean, experience: boolean, relieving: boolean) => {
    try {
      const res = await fetch(`/api/hrms/offboarding/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          clearanceStatus,
          experienceLetterIssued: experience,
          relievingLetterIssued: relieving
        })
      });
      if (!res.ok) throw new Error("Clearance status update error.");
      setSuccess("Offboarding checklist successfully updated.");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Performance Submission
  const handleLogPerformance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/hrms/performance", {
        method: "POST",
        headers,
        body: JSON.stringify({
          employeeId: newPerfEmpId,
          period: newPerfPeriod,
          rating: newPerfRating,
          managerComments: newPerfComments,
          goals: newPerfGoals ? newPerfGoals.split(",").map(g => g.trim()) : []
        })
      });
      if (!res.ok) throw new Error("Performance logger endpoint failed.");
      setSuccess("Employee annual KPI evaluation permanently logged.");
      setShowReviewModal(false);
      setNewPerfComments("");
      setNewPerfGoals("");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Trainings Submission
  const handleScheduleTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/hrms/trainings", {
        method: "POST",
        headers,
        body: JSON.stringify({
          courseName: newTrainCourse,
          description: newTrainDesc,
          trainers: newTrainers,
          startDate: newTrainStart,
          endDate: newTrainEnd
        })
      });
      if (!res.ok) throw new Error("Training creation database error.");
      setSuccess("New professional development workshop scheduled.");
      setShowTrainingModal(false);
      setNewTrainCourse("");
      setNewTrainDesc("");
      setNewTrainers("");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Calculations for Dash
  const totalEmpCount = employees.length;
  const activeEmpCount = employees.filter(e => e.status === "Active").length;
  const onLeaveCount = employees.filter(e => e.status === "On Leave").length;
  const totalPayrollMonthVal = payroll
    .filter(p => p.month === payrollMonth)
    .reduce((sum, p) => sum + p.netSalary, 0);

  const pendingLeavesCount = leaves.filter(l => l.status === "Pending").length;
  const recruitmentCandidatesCount = recruitment.filter(a => a.stage !== "Rejected" && a.stage !== "Hired").length;

  // Filtered employees
  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(empSearch.toLowerCase()) || 
                          emp.designation.toLowerCase().includes(empSearch.toLowerCase()) || 
                          emp.email.toLowerCase().includes(empSearch.toLowerCase());
    const matchesDept = deptFilter === "All" || emp.department === deptFilter;
    return matchesSearch && matchesDept;
  });

  // Departments List
  const departmentsList = ["Operations", "Engineering", "Sales", "HR & Admin", "Accounts", "Logistics", "Executive Office"];

  // Recharts Attendance Trend Data
  const attendanceTrendData = [
    { day: "Mon", Present: 18, Late: 2, Absent: 0 },
    { day: "Tue", Present: 19, Late: 1, Absent: 0 },
    { day: "Wed", Present: 17, Late: 3, Absent: 0 },
    { day: "Thu", Present: 20, Late: 0, Absent: 0 },
    { day: "Fri", Present: 16, Late: 4, Absent: 0 }
  ];

  // Recharts Department Distribution Data
  const deptDistData = departmentsList.map(dept => ({
    name: dept,
    count: employees.filter(e => e.department === dept).length
  })).filter(d => d.count > 0);

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d", "#ffc658"];

  return (
    <div className="space-y-6">
      
      {/* Dynamic Error & Success Alerts */}
      {error && (
        <div className="bg-red-50 border-2 border-red-500 text-red-800 p-4 rounded text-xs font-mono flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <span className="font-bold uppercase text-[10px] block">SECURITY CONTROLLER ERROR</span>
              {error}
            </div>
          </div>
          <button onClick={() => setError("")} className="cursor-pointer font-bold text-red-500 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 border-2 border-emerald-500 text-emerald-800 p-4 rounded text-xs font-mono flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <Check className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold uppercase text-[10px] block">TRANSACTION CONCLUDED</span>
              {success}
            </div>
          </div>
          <button onClick={() => setSuccess("")} className="cursor-pointer font-bold text-emerald-500 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUB-TABS NAVIGATION BAR */}
      <div className="bg-white border-2 border-brand-navy p-2 flex flex-wrap gap-1.5 shadow-sm">
        {[
          { id: "dashboard", label: "Dashboard", icon: BarChart2 },
          { id: "employees", label: "Directory", icon: Users },
          { id: "attendance", label: "Biometric Shift", icon: Clock },
          { id: "leaves", label: "Leaves Desk", icon: Calendar },
          { id: "recruitment", label: "Talent Acquisition", icon: Briefcase },
          { id: "payroll", label: "Compensation", icon: CreditCard },
          { id: "performance", label: "Performance & Training", icon: Award },
          { id: "assets", label: "Assets & Exit", icon: Landmark }
        ].map(t => {
          const Icon = t.icon;
          const isActive = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setSubTab(t.id as any);
                setError("");
                setSuccess("");
              }}
              className={`px-4 py-2 text-[10px] uppercase font-black tracking-wider flex items-center gap-1.5 cursor-pointer rounded-sm border transition-all ${
                isActive 
                  ? "bg-brand-orange text-white border-brand-orange shadow" 
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-brand-navy"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ========================================== */}
      {/* SUB-TAB: EXECUTIVE DASHBOARD */}
      {/* ========================================== */}
      {subTab === "dashboard" && (
        <div className="space-y-6">
          
          {/* Executive Stats Block */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-2 relative overflow-hidden">
              <div className="absolute right-3 top-3 opacity-10">
                <Users className="w-16 h-16 text-brand-navy" />
              </div>
              <span className="text-[10px] text-slate-400 font-mono block uppercase">Total Headcount</span>
              <h2 className="text-3xl font-black text-brand-navy">{totalEmpCount} Employees</h2>
              <div className="text-[10px] text-emerald-600 font-mono flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3" />
                <span>{activeEmpCount} Active | {onLeaveCount} On Leave</span>
              </div>
            </div>

            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-2 relative overflow-hidden">
              <div className="absolute right-3 top-3 opacity-10">
                <Calendar className="w-16 h-16 text-brand-navy" />
              </div>
              <span className="text-[10px] text-slate-400 font-mono block uppercase">Leave Applications</span>
              <h2 className="text-3xl font-black text-brand-navy">{pendingLeavesCount} Pending</h2>
              <span className="text-[10px] text-slate-500 font-mono block">Action required in Leaves Desk.</span>
            </div>

            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-2 relative overflow-hidden">
              <div className="absolute right-3 top-3 opacity-10">
                <Briefcase className="w-16 h-16 text-brand-navy" />
              </div>
              <span className="text-[10px] text-slate-400 font-mono block uppercase">Talent Pipeline</span>
              <h2 className="text-3xl font-black text-brand-navy">{recruitmentCandidatesCount} Candidates</h2>
              <span className="text-[10px] text-emerald-600 font-mono block">Active interviews scheduled.</span>
            </div>

            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-2 relative overflow-hidden">
              <div className="absolute right-3 top-3 opacity-10">
                <CreditCard className="w-16 h-16 text-brand-navy" />
              </div>
              <span className="text-[10px] text-slate-400 font-mono block uppercase">Est. Monthly Payroll</span>
              <h2 className="text-2xl font-black text-brand-navy">PKR {totalPayrollMonthVal.toLocaleString()}</h2>
              <span className="text-[10px] text-rose-500 font-mono block uppercase">Next cycle: {payrollMonth}</span>
            </div>

          </div>

          {/* Interactive Graphs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-brand-orange" /> Weekly Biometric Attendance Logs
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fontFamily: "monospace" }} />
                    <YAxis tick={{ fontSize: 10, fontFamily: "monospace" }} />
                    <Tooltip contentStyle={{ fontSize: 10, fontFamily: "sans-serif" }} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="Present" fill="#1e293b" stackId="a" />
                    <Bar dataKey="Late" fill="#f97316" stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
                <Users className="w-4 h-4 text-brand-orange" /> Workforce distribution by department
              </h3>
              <div className="h-64 flex flex-col sm:flex-row items-center justify-center gap-6">
                {deptDistData.length > 0 ? (
                  <>
                    <div className="w-full sm:w-1/2 h-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={deptDistData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={5}
                            dataKey="count"
                          >
                            {deptDistData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="w-full sm:w-1/2 space-y-2 text-xs">
                      {deptDistData.map((d, index) => (
                        <div key={d.name} className="flex items-center justify-between font-mono text-[10px]">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                            <span className="text-slate-600">{d.name}</span>
                          </div>
                          <span className="font-bold text-brand-navy">{d.count} ({Math.round(d.count / totalEmpCount * 100)}%)</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-400 font-mono">No active headcount registers recorded.</div>
                )}
              </div>
            </div>

          </div>

          {/* Quick Operations panel */}
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Core Executive HR Operations</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <button onClick={() => setShowEmpModal(true)} className="py-2.5 px-4 bg-[#0f172a] text-white hover:bg-[#1e293b] text-[10px] font-bold uppercase border-b-4 border-slate-700 flex items-center justify-center gap-2 cursor-pointer transition-all rounded">
                <Plus className="w-4 h-4" /> Add Profile Card
              </button>
              <button onClick={() => { setSubTab("payroll"); }} className="py-2.5 px-4 bg-[#0f172a] text-white hover:bg-[#1e293b] text-[10px] font-bold uppercase border-b-4 border-slate-700 flex items-center justify-center gap-2 cursor-pointer transition-all rounded">
                <CreditCard className="w-4 h-4" /> Disburse Salaries
              </button>
              <button onClick={() => setShowTrainingModal(true)} className="py-2.5 px-4 bg-[#0f172a] text-white hover:bg-[#1e293b] text-[10px] font-bold uppercase border-b-4 border-slate-700 flex items-center justify-center gap-2 cursor-pointer transition-all rounded">
                <BookOpen className="w-4 h-4" /> Schedule Workshop
              </button>
              <button onClick={() => setShowOffboardModal(true)} className="py-2.5 px-4 bg-rose-950 text-rose-100 hover:bg-rose-900 text-[10px] font-bold uppercase border-b-4 border-rose-850 flex items-center justify-center gap-2 cursor-pointer transition-all rounded">
                <UserMinus className="w-4 h-4" /> Initiate Offboarding
              </button>
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* SUB-TAB: EMPLOYEE DIRECTORY & ORG */}
      {/* ========================================== */}
      {subTab === "employees" && (
        <div className="space-y-6">
          
          {/* Filters Ribbon */}
          <div className="bg-white border-2 border-brand-navy p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search by name, position or email..."
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 rounded text-xs focus:border-brand-navy outline-none"
                />
              </div>
              
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-2 border-2 border-slate-200 rounded text-xs outline-none"
              >
                <option value="All">All Departments</option>
                {departmentsList.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setShowEmpModal(true)}
              className="w-full md:w-auto px-4 py-2 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Employee Profile
            </button>
          </div>

          {/* Cards & Directory */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEmployees.map(emp => {
              const checkedInToday = attendance.some(a => a.employeeId === emp.id && a.date === new Date().toISOString().split("T")[0]);
              return (
                <div key={emp.id} className="bg-white border-2 border-brand-navy shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                  
                  {/* Card Header */}
                  <div className="p-5 border-b border-slate-100 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-slate-900 text-white rounded-full flex items-center justify-center font-black text-lg shadow">
                          {emp.name.split(" ").map(n => n[0]).join("")}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm tracking-tight text-brand-navy uppercase">{emp.name}</h4>
                          <span className="text-[10px] text-brand-orange font-bold uppercase tracking-wider">{emp.designation}</span>
                        </div>
                      </div>
                      
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                        emp.status === "Active" ? "bg-emerald-100 text-emerald-800" :
                        emp.status === "On Leave" ? "bg-amber-100 text-amber-800" :
                        "bg-red-100 text-red-800"
                      }`}>
                        {emp.status}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 font-mono text-[10px]">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{emp.department}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>{emp.email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Hired: {emp.joinedDate}</span>
                      </div>
                    </div>
                  </div>

                  {/* Skills Tag block */}
                  {emp.skills && emp.skills.length > 0 && (
                    <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap gap-1">
                      {emp.skills.map(s => (
                        <span key={s} className="bg-slate-200 text-slate-700 text-[8px] font-semibold px-1.5 py-0.5 rounded">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Bank detail preview */}
                  <div className="px-5 py-3 text-[10px] font-mono bg-slate-100/50 border-b border-slate-100 text-slate-500 flex justify-between items-center">
                    <span>BANK: {emp.bankName || "N/A"}</span>
                    <span>A/C: {emp.bankAccount || "Not Provided"}</span>
                  </div>

                  {/* Simulated Bio-Logs buttons */}
                  <div className="p-3 bg-slate-50 flex gap-2 items-center justify-between">
                    <span className="text-[9px] text-slate-400 font-mono">
                      {checkedInToday ? "● CLOCKED FOR TODAY" : "○ NOT CLOCKED YET"}
                    </span>
                    <div className="flex gap-1">
                      <button 
                        disabled={checkedInToday || emp.status !== "Active"}
                        onClick={() => triggerCheckInSim(emp.id)}
                        className={`px-2 py-1 text-[9px] font-mono uppercase font-black tracking-wider rounded border ${
                          checkedInToday || emp.status !== "Active"
                            ? "bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed" 
                            : "bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700 cursor-pointer"
                        }`}
                      >
                        In Sim
                      </button>
                      <button 
                        disabled={!checkedInToday}
                        onClick={() => triggerCheckOutSim(emp.id)}
                        className={`px-2 py-1 text-[9px] font-mono uppercase font-black tracking-wider rounded border ${
                          !checkedInToday 
                            ? "bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed" 
                            : "bg-orange-600 border-orange-700 text-white hover:bg-orange-700 cursor-pointer"
                        }`}
                      >
                        Out Sim
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* SUB-TAB: BIOMETRIC ATTENDANCE SHIFTS */}
      {/* ========================================== */}
      {subTab === "attendance" && (
        <div className="space-y-6">
          
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Biometric Shift Logs Registry</h3>
                <p className="text-[10px] text-slate-500 font-mono mt-1">Real-time attendance streams integrated via biometric sensors at Karachi corporate office & assembly shop.</p>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono bg-amber-100 border text-amber-800 px-3 py-1.5 rounded">
                  TODAY: {new Date().toISOString().split("T")[0]}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[10px] font-mono">
                    <th className="p-3">Staff Member</th>
                    <th className="p-3">Inquiry Date</th>
                    <th className="p-3">Clock-In</th>
                    <th className="p-3">Clock-Out</th>
                    <th className="p-3">Status Tag</th>
                    <th className="p-3 text-right">Overtime Hrs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {attendance.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-brand-navy uppercase">{log.employeeName}</td>
                      <td className="p-3 text-slate-500">{log.date}</td>
                      <td className="p-3 text-emerald-600 font-bold">{log.checkIn}</td>
                      <td className="p-3 text-rose-600 font-bold">{log.checkOut || "Active Shift"}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          log.status === "Present" ? "bg-emerald-100 text-emerald-800" :
                          log.status === "Late" ? "bg-amber-100 text-amber-800" :
                          "bg-red-100 text-red-800"
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3 text-right font-black text-slate-700">{log.overtimeHours || "0.0"} hrs</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* SUB-TAB: LEAVES DESK & CALENDAR */}
      {/* ========================================== */}
      {subTab === "leaves" && (
        <div className="space-y-6">
          
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-brand-orange" /> Leave Approval Board
            </h3>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[10px] font-mono">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Days</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaves.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50 text-[11px]">
                      <td className="p-3 font-bold text-brand-navy uppercase font-mono">{req.employeeName}</td>
                      <td className="p-3 font-bold text-brand-orange font-mono">{req.type}</td>
                      <td className="p-3 font-mono text-slate-500">{req.startDate} to {req.endDate}</td>
                      <td className="p-3 font-mono font-bold text-slate-700">{req.totalDays} Days</td>
                      <td className="p-3 text-slate-600 max-w-xs truncate" title={req.reason}>{req.reason}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-black uppercase ${
                          req.status === "Approved" ? "bg-emerald-100 text-emerald-800" :
                          req.status === "Pending" ? "bg-amber-100 text-amber-800" :
                          "bg-red-100 text-red-800"
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {req.status === "Pending" ? (
                          <div className="flex gap-1 justify-end">
                            <button
                              onClick={() => handleLeaveAction(req.id, "Approved")}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold uppercase rounded cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setShowLeaveActionModal(req)}
                              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-[9px] font-bold uppercase rounded cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[9px] font-mono text-slate-400">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Holiday Calendar */}
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-3">
            <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Corporate Holiday Calendar (2026)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs font-mono">
              {[
                { date: "2026-02-05", name: "Kashmir Day" },
                { date: "2026-03-23", name: "Pakistan Day" },
                { date: "2026-03-21", name: "Eid-ul-Fitr (Est)" },
                { date: "2026-05-01", name: "Labour Day" },
                { date: "2026-05-28", name: "Eid-ul-Adha (Est)" },
                { date: "2026-08-14", name: "Independence Day" },
                { date: "2026-11-09", name: "Iqbal Day" },
                { date: "2026-12-25", name: "Quaid-e-Azam Birthday" }
              ].map(h => (
                <div key={h.name} className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <span className="text-brand-orange font-bold text-[10px] block">{h.date}</span>
                  <span className="text-slate-800 font-bold text-[11px] block">{h.name}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* SUB-TAB: TALENT ACQUISITION */}
      {/* ========================================== */}
      {subTab === "recruitment" && (
        <div className="space-y-6">
          
          <div className="bg-white border-2 border-brand-navy p-4 shadow-sm flex justify-between items-center flex-wrap gap-4">
            <div>
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Recruitment Pipelines Desk</h3>
              <p className="text-[10px] text-slate-500 font-mono mt-1">Manage active candidate streams, schedule review stages, and auto-issue offer letter templates.</p>
            </div>
            <button
              onClick={() => setShowCandidateModal(true)}
              className="px-4 py-2 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Enroll Applicant
            </button>
          </div>

          {/* Kanban / Table Pipeline view */}
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[10px] font-mono">
                    <th className="p-3">Candidate</th>
                    <th className="p-3">Designation</th>
                    <th className="p-3">Evaluation Score</th>
                    <th className="p-3">Salary Demand</th>
                    <th className="p-3">Current Pipeline Stage</th>
                    <th className="p-3 text-right font-black">Move Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recruitment.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50 font-mono text-[11px]">
                      <td className="p-3">
                        <span className="font-black block text-brand-navy uppercase">{app.name}</span>
                        <span className="text-[9px] text-slate-400 block">{app.email} • {app.phone}</span>
                      </td>
                      <td className="p-3 font-bold text-slate-700 uppercase">{app.position}</td>
                      <td className="p-3 text-brand-orange font-black">
                        {app.evaluationRating ? `${app.evaluationRating} / 5` : "Unrated"}
                      </td>
                      <td className="p-3 text-slate-600 font-black">PKR {app.salaryExpectation?.toLocaleString() || "N/A"}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          app.stage === "Applied" ? "bg-blue-100 text-blue-800" :
                          app.stage === "Screening" ? "bg-purple-100 text-purple-800" :
                          app.stage === "Interview" ? "bg-amber-100 text-amber-800" :
                          app.stage === "Offered" ? "bg-teal-100 text-teal-800" :
                          app.stage === "Hired" ? "bg-emerald-100 text-emerald-800" :
                          "bg-red-100 text-red-800"
                        }`}>
                          {app.stage}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex gap-1 justify-end flex-wrap">
                          {app.stage === "Applied" && (
                            <button onClick={() => handleCandidateStage(app.id, "Screening")} className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-white text-[9px] font-bold uppercase rounded cursor-pointer">
                              Screen
                            </button>
                          )}
                          {app.stage === "Screening" && (
                            <button onClick={() => handleCandidateStage(app.id, "Interview")} className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-white text-[9px] font-bold uppercase rounded cursor-pointer">
                              Interview
                            </button>
                          )}
                          {app.stage === "Interview" && (
                            <button onClick={() => handleCandidateStage(app.id, "Offered")} className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold uppercase rounded cursor-pointer">
                              Offer
                            </button>
                          )}
                          {app.stage === "Offered" && (
                            <button onClick={() => handleCandidateStage(app.id, "Hired")} className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold uppercase rounded cursor-pointer">
                              Hire & Promote
                            </button>
                          )}
                          {app.stage !== "Hired" && app.stage !== "Rejected" && (
                            <button onClick={() => handleCandidateStage(app.id, "Rejected")} className="px-2 py-0.5 bg-rose-650 hover:bg-rose-700 text-white text-[9px] font-bold uppercase rounded cursor-pointer">
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* SUB-TAB: PAYROLL CENTER & DOUBLE ENTRY */}
      {/* ========================================== */}
      {subTab === "payroll" && (
        <div className="space-y-6">
          
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Payroll Processing Desk</h3>
                <p className="text-[10px] text-slate-500 font-mono mt-1">Generate payroll drafts, verify allowances and deductions, and issue disbursements with automated Ledger mappings.</p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <input 
                  type="month" 
                  value={payrollMonth}
                  onChange={(e) => setPayrollMonth(e.target.value)}
                  className="px-3 py-1.5 border-2 border-slate-200 rounded text-xs font-mono outline-none"
                />
                <button
                  onClick={handleGeneratePayroll}
                  className="px-4 py-2 bg-brand-navy text-white hover:bg-slate-900 text-xs font-bold uppercase rounded flex items-center gap-1.5 cursor-pointer"
                >
                  Compile Monthly Drafts
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[10px] font-mono">
                    <th className="p-3">Staff Name</th>
                    <th className="p-3">Month</th>
                    <th className="p-3">Basic Salary</th>
                    <th className="p-3">Allowances</th>
                    <th className="p-3">Deductions</th>
                    <th className="p-3 font-bold text-brand-orange">Net Disbursed</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Ledger Dispatch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {payroll.filter(p => p.month === payrollMonth).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 text-[11px]">
                      <td className="p-3 font-bold text-brand-navy uppercase">{p.employeeName}</td>
                      <td className="p-3 text-slate-500">{p.month}</td>
                      <td className="p-3">PKR {p.basicSalary.toLocaleString()}</td>
                      <td className="p-3 text-emerald-600">+PKR {p.allowances?.toLocaleString() || "0"}</td>
                      <td className="p-3 text-rose-600">-PKR {p.deductions?.toLocaleString() || "0"}</td>
                      <td className="p-3 font-black text-slate-800">PKR {p.netSalary.toLocaleString()}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          p.status === "Paid" ? "bg-emerald-100 text-emerald-800" :
                          p.status === "Approved" ? "bg-amber-100 text-amber-800" :
                          "bg-slate-100 text-slate-800"
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {p.status !== "Paid" ? (
                          <button
                            onClick={() => handleDisbursePayroll(p.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-black uppercase rounded cursor-pointer"
                          >
                            Simulate Bank Payout
                          </button>
                        ) : (
                          <span className="text-[9px] text-emerald-600 font-black uppercase">Cleared / Posted</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {payroll.filter(p => p.month === payrollMonth).length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No draft payroll registers found for {payrollMonth}. Please compile monthly drafts above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Double Entry ledger visualization box */}
          <div className="bg-[#0f172a] text-slate-300 border-2 border-slate-800 p-5 shadow-lg space-y-3 font-mono rounded">
            <h4 className="text-white text-xs font-black uppercase tracking-wider flex items-center gap-2">
              <Database className="w-4 h-4 text-brand-orange" /> Core Double-Entry General Ledger Mapping Logic
            </h4>
            <p className="text-[10px] leading-relaxed">
              When processing any salary payout transaction, the Bsecure financial backend automatically executes the following double-entry transaction voucher:
            </p>
            <div className="bg-slate-900 border border-slate-800 p-3 text-[10px] space-y-1.5 rounded">
              <div className="flex justify-between font-bold text-white uppercase border-b border-slate-800 pb-1">
                <span>Account Code & Name</span>
                <span>Type</span>
                <span className="text-right">Debit / Credit Value</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>5200 - Administrative & General Expenses (Salaries)</span>
                <span>Debit</span>
                <span className="text-right">+PKR [Net Disbursed Amount]</span>
              </div>
              <div className="flex justify-between text-rose-400">
                <span>1200 - HBL Operating Bank Account</span>
                <span>Credit</span>
                <span className="text-right">-PKR [Net Disbursed Amount]</span>
              </div>
            </div>
            <p className="text-[9px] text-slate-500">
              * Note: Transactions are immediately committed, audit trails added to system logs, and automated notifications sent to staff.
            </p>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* SUB-TAB: PERFORMANCE & TRAINING */}
      {/* ========================================== */}
      {subTab === "performance" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Performance Reviews */}
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Performance Evaluations Registry</h3>
              <button onClick={() => setShowReviewModal(true)} className="px-3 py-1 bg-brand-navy text-white text-[10px] font-black uppercase rounded cursor-pointer">
                Log Review
              </button>
            </div>

            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {performance.map(rev => (
                <div key={rev.id} className="p-4 bg-slate-50 border border-slate-200 rounded space-y-2 text-xs">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-black text-brand-navy uppercase">{rev.employeeName}</h4>
                      <span className="text-[10px] text-slate-400 font-mono">Period: {rev.period} | Reviewer: {rev.reviewerName}</span>
                    </div>
                    <span className="bg-brand-orange text-white font-black px-2 py-0.5 rounded text-[10px] font-mono">
                      SCORE: {rev.rating} / 5
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed italic">"{rev.managerComments}"</p>
                  
                  {rev.goals && rev.goals.length > 0 && (
                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-[9px] font-mono text-slate-400 block uppercase font-bold">Logged Career Goals</span>
                      <ul className="list-disc list-inside text-[10px] text-slate-600 mt-1 space-y-0.5">
                        {rev.goals.map((g, i) => <li key={i}>{g}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Trainings Workshops */}
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Professional Training Programs</h3>
              <button onClick={() => setShowTrainingModal(true)} className="px-3 py-1 bg-brand-navy text-white text-[10px] font-black uppercase rounded cursor-pointer">
                Publish Course
              </button>
            </div>

            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {trainings.map(t => (
                <div key={t.id} className="p-4 bg-slate-50 border border-slate-200 rounded space-y-2 text-xs font-mono">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-slate-800 text-xs uppercase">{t.courseName}</h4>
                    <span className="bg-teal-100 text-teal-800 px-2 py-0.5 rounded text-[9px] font-black uppercase">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px]">{t.description}</p>
                  <div className="text-[10px] text-slate-400 space-y-0.5 pt-2 border-t border-slate-200">
                    <div>Trainer: {t.trainers}</div>
                    <div>Schedule: {t.startDate} to {t.endDate}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* SUB-TAB: ASSETS & OFFBOARDING */}
      {/* ========================================== */}
      {subTab === "assets" && (
        <div className="space-y-6">
          
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Capital Hardware Asset Assignment</h3>
                <p className="text-[10px] text-slate-500 font-mono mt-1">Audit, register and allocate field laptops, mobile devices, and solar test-kits assigned to engineering staff.</p>
              </div>
              <button onClick={() => setShowAssetModal(true)} className="px-4 py-2 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Log Asset
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[10px] font-mono">
                    <th className="p-3">Asset Item</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Serial No</th>
                    <th className="p-3">Condition</th>
                    <th className="p-3">Assigned Custodian</th>
                    <th className="p-3 text-right">Custodian Release</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {assets.map((ast) => (
                    <tr key={ast.id} className="hover:bg-slate-50 text-[11px]">
                      <td className="p-3 font-bold text-brand-navy uppercase">{ast.name}</td>
                      <td className="p-3 text-slate-500 font-bold">{ast.type}</td>
                      <td className="p-3 text-slate-600">{ast.serialNo}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          ast.condition === "New" ? "bg-emerald-100 text-emerald-800" :
                          ast.condition === "Good" ? "bg-blue-100 text-blue-800" :
                          "bg-amber-100 text-amber-800"
                        }`}>
                          {ast.condition}
                        </span>
                      </td>
                      <td className="p-3 font-black text-slate-800 uppercase">
                        {ast.assignedEmployeeName ? ast.assignedEmployeeName : <span className="text-slate-400 italic">Unassigned (In Warehouse)</span>}
                      </td>
                      <td className="p-3 text-right">
                        {ast.assignedEmployeeId ? (
                          <button
                            onClick={() => handleReleaseAsset(ast.id)}
                            className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[9px] font-bold uppercase rounded cursor-pointer"
                          >
                            Return Store
                          </button>
                        ) : (
                          <span className="text-[9px] text-slate-400">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Offboarding Exit Desk */}
          <div className="bg-white border-2 border-brand-navy p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy text-rose-800">Workforce OffboardingExit Clearance</h3>
                <p className="text-[10px] text-slate-500 font-mono">Manage exit interviews, clearance checklists across other departments, and issue professional Experience certificates.</p>
              </div>
              <button onClick={() => setShowOffboardModal(true)} className="px-4 py-2 bg-rose-900 text-white hover:bg-rose-950 text-xs font-bold uppercase rounded cursor-pointer">
                Initiate Exit Procedures
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[10px] font-mono">
                    <th className="p-3">Discharged Employee</th>
                    <th className="p-3">Exit Date</th>
                    <th className="p-3">Exit Reason</th>
                    <th className="p-3">Clearance status</th>
                    <th className="p-3">Letters Issued</th>
                    <th className="p-3 text-right">Update Checklist</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {offboarding.map(exit => (
                    <tr key={exit.id} className="hover:bg-slate-50 text-[11px]">
                      <td className="p-3 font-bold text-brand-navy uppercase">{exit.employeeName}</td>
                      <td className="p-3 text-slate-500">{exit.exitDate}</td>
                      <td className="p-3 text-slate-600 max-w-xs truncate" title={exit.reason}>{exit.reason}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          exit.clearanceStatus ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}>
                          {exit.clearanceStatus ? "CLEARED" : "PENDING AUDIT"}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-col gap-0.5 text-[9px]">
                          <span>EXP LETTER: {exit.experienceLetterIssued ? "✓ ISSUED" : "✗ NO"}</span>
                          <span>RELIEVING: {exit.relievingLetterIssued ? "✓ ISSUED" : "✗ NO"}</span>
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex gap-1 justify-end flex-wrap">
                          <button
                            onClick={() => handleUpdateClearance(exit.id, true, exit.experienceLetterIssued, exit.relievingLetterIssued)}
                            className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-white text-[9px] font-bold uppercase rounded cursor-pointer"
                          >
                            Clear
                          </button>
                          <button
                            onClick={() => handleUpdateClearance(exit.id, exit.clearanceStatus, true, true)}
                            className="px-2 py-0.5 bg-brand-navy hover:bg-slate-900 text-white text-[9px] font-bold uppercase rounded cursor-pointer"
                          >
                            Issue Letters
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {offboarding.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        No exit procedures currently active in registry.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* MODALS OVERLAYS */}
      {/* ========================================== */}
      
      {/* 1. Hire Employee Modal */}
      {showEmpModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white border-2 border-brand-navy p-6 w-full max-w-lg shadow-2xl rounded space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Create Workforce Employee Profile</h3>
              <button onClick={() => setShowEmpModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleHireEmployee} className="space-y-4 text-xs font-mono">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Full Name</label>
                  <input 
                    type="text" 
                    required
                    value={newEmpName}
                    onChange={(e) => setNewEmpName(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                    placeholder="e.g. Adeel Razzaq"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Work Email</label>
                  <input 
                    type="email" 
                    required
                    value={newEmpEmail}
                    onChange={(e) => setNewEmpEmail(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                    placeholder="e.g. adeel@bsecure.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Phone Number</label>
                  <input 
                    type="text" 
                    value={newEmpPhone}
                    onChange={(e) => setNewEmpPhone(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                    placeholder="e.g. +92 300 1234567"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Joined Date</label>
                  <input 
                    type="date" 
                    required
                    value={newEmpJoined}
                    onChange={(e) => setNewEmpJoined(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Corporate Department</label>
                  <select
                    value={newEmpDept}
                    onChange={(e) => setNewEmpDept(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                  >
                    {departmentsList.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Designation Role</label>
                  <input 
                    type="text" 
                    required
                    value={newEmpDesig}
                    onChange={(e) => setNewEmpDesig(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                    placeholder="e.g. Senior Solar Engineer"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-slate-500 uppercase text-[9px] font-bold">Basic Monthly Salary (PKR)</label>
                <input 
                  type="number" 
                  required
                  value={newEmpSalary}
                  onChange={(e) => setNewEmpSalary(Number(e.target.value))}
                  className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Bank Name</label>
                  <input 
                    type="text" 
                    value={newEmpBankName}
                    onChange={(e) => setNewEmpBankName(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-slate-500 uppercase text-[9px] font-bold">Bank Account / IBAN</label>
                  <input 
                    type="text" 
                    value={newEmpBankAccount}
                    onChange={(e) => setNewEmpBankAccount(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded focus:border-brand-navy outline-none"
                    placeholder="PK80HABB..."
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded cursor-pointer mt-3"
              >
                Hire Employee Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Asset Allocation Modal */}
      {showAssetModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-mono">
          <div className="bg-white border-2 border-brand-navy p-6 w-full max-w-md shadow-2xl rounded space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Log Hardware Equipment Asset</h3>
              <button onClick={() => setShowAssetModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogAsset} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Item Name / Model</label>
                <input 
                  type="text" 
                  required
                  value={newAssetName}
                  onChange={(e) => setNewAssetName(e.target.value)}
                  className="w-full p-2 border rounded focus:border-brand-navy outline-none"
                  placeholder="e.g. ThinkPad L14 Gen 4"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Category</label>
                  <select
                    value={newAssetType}
                    onChange={(e) => setNewAssetType(e.target.value as any)}
                    className="w-full p-2 border rounded outline-none"
                  >
                    <option value="Laptop">Laptop</option>
                    <option value="Phone">Phone</option>
                    <option value="Vehicle">Vehicle</option>
                    <option value="Engineering Kit">Engineering Kit</option>
                    <option value="Access Card">Access Card</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Serial Number</label>
                  <input 
                    type="text" 
                    required
                    value={newAssetSerial}
                    onChange={(e) => setNewAssetSerial(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                    placeholder="e.g. SN-802492-HBL"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Estimated Value (PKR)</label>
                  <input 
                    type="number" 
                    required
                    value={newAssetVal}
                    onChange={(e) => setNewAssetVal(Number(e.target.value))}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Assign to Staff</label>
                  <select
                    value={newAssetAssignee}
                    onChange={(e) => setNewAssetAssignee(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  >
                    <option value="">Keep in Warehouse</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>{e.name} ({e.designation})</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded cursor-pointer mt-2"
              >
                Log Hardware Asset
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3. Leave Rejection Reason Modal */}
      {showLeaveActionModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-mono">
          <div className="bg-white border-2 border-brand-navy p-6 w-full max-w-sm shadow-2xl rounded space-y-4">
            <h4 className="font-bold text-xs uppercase text-rose-800">Reject Leave Request: {showLeaveActionModal.employeeName}</h4>
            <div className="space-y-1.5 text-xs">
              <label className="block text-[9px] text-slate-400 uppercase font-bold">Specify Rejection Reason</label>
              <textarea
                id="rejectionComment"
                className="w-full p-2 border-2 border-slate-200 rounded h-20 outline-none focus:border-brand-navy text-[11px]"
                placeholder="e.g. Project critical timeline overlap with field installations."
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowLeaveActionModal(null)} className="px-3 py-1.5 bg-slate-100 border text-slate-600 text-[10px] font-bold uppercase rounded cursor-pointer">
                Cancel
              </button>
              <button 
                onClick={() => {
                  const comment = (document.getElementById("rejectionComment") as HTMLTextAreaElement)?.value || "Not specified";
                  handleLeaveAction(showLeaveActionModal.id, "Rejected", comment);
                }}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold uppercase rounded cursor-pointer"
              >
                Reject Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Initiate Offboarding Exit Modal */}
      {showOffboardModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-mono">
          <div className="bg-white border-2 border-brand-navy p-6 w-full max-w-md shadow-2xl rounded space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-xs uppercase tracking-wider text-rose-900">Initiate Staff Offboarding Clearance</h3>
              <button onClick={() => setShowOffboardModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOffboardSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Select Discharged Staff Member</label>
                <select
                  required
                  value={exitEmpId}
                  onChange={(e) => setExitEmpId(e.target.value)}
                  className="w-full p-2 border rounded outline-none"
                >
                  <option value="">Choose Employee...</option>
                  {employees.filter(e => e.status !== "Offboarded").map(e => (
                    <option key={e.id} value={e.id}>{e.name} ({e.designation})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Official Exit / Last Date</label>
                <input 
                  type="date" 
                  required
                  value={exitDate}
                  onChange={(e) => setExitDate(e.target.value)}
                  className="w-full p-2 border rounded outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Exit Reason / Exit Interview Summary</label>
                <textarea 
                  required
                  value={exitReason}
                  onChange={(e) => setExitReason(e.target.value)}
                  className="w-full p-2 border rounded h-20 outline-none text-[11px]"
                  placeholder="e.g. Resigned to pursue higher education abroad, clearance checklist initiated."
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-rose-900 text-white hover:bg-rose-950 text-xs font-bold uppercase rounded cursor-pointer mt-2"
              >
                Initiate Exit Audit
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 5. Schedule Training Workshop Modal */}
      {showTrainingModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-mono">
          <div className="bg-white border-2 border-brand-navy p-6 w-full max-w-md shadow-2xl rounded space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Schedule Professional Development Workshop</h3>
              <button onClick={() => setShowTrainingModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleTraining} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Course Name / Topic</label>
                <input 
                  type="text" 
                  required
                  value={newTrainCourse}
                  onChange={(e) => setNewTrainCourse(e.target.value)}
                  className="w-full p-2 border rounded outline-none"
                  placeholder="e.g. Advanced Solar Inverter Programming"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Description / Objectives</label>
                <textarea 
                  value={newTrainDesc}
                  onChange={(e) => setNewTrainDesc(e.target.value)}
                  className="w-full p-2 border rounded h-16 outline-none text-[11px]"
                  placeholder="Comprehensive technical deep-dive into Huawei string-inverter configuration."
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Trainers / Facilitators</label>
                <input 
                  type="text" 
                  required
                  value={newTrainers}
                  onChange={(e) => setNewTrainers(e.target.value)}
                  className="w-full p-2 border rounded outline-none"
                  placeholder="e.g. Huawei Technical Engineering Lead"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Start Date</label>
                  <input 
                    type="date" 
                    required
                    value={newTrainStart}
                    onChange={(e) => setNewTrainStart(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">End Date</label>
                  <input 
                    type="date" 
                    required
                    value={newTrainEnd}
                    onChange={(e) => setNewTrainEnd(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded cursor-pointer mt-2"
              >
                Schedule & Publish
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 6. Enroll Candidate Modal */}
      {showCandidateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-mono">
          <div className="bg-white border-2 border-brand-navy p-6 w-full max-w-md shadow-2xl rounded space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Enroll Candidate to Recruitment Desk</h3>
              <button onClick={() => setShowCandidateModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCandidate} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Candidate Name</label>
                <input 
                  type="text" 
                  required
                  value={newCandName}
                  onChange={(e) => setNewCandName(e.target.value)}
                  className="w-full p-2 border rounded outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Email</label>
                  <input 
                    type="email" 
                    required
                    value={newCandEmail}
                    onChange={(e) => setNewCandEmail(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Phone</label>
                  <input 
                    type="text" 
                    value={newCandPhone}
                    onChange={(e) => setNewCandPhone(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Target Designation</label>
                  <input 
                    type="text" 
                    required
                    value={newCandPos}
                    onChange={(e) => setNewCandPos(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Salary Demand (PKR)</label>
                  <input 
                    type="number" 
                    required
                    value={newCandSal}
                    onChange={(e) => setNewCandSal(Number(e.target.value))}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded cursor-pointer mt-2"
              >
                Enroll Candidate
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 7. Log Performance Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-mono">
          <div className="bg-white border-2 border-brand-navy p-6 w-full max-w-md shadow-2xl rounded space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-xs uppercase tracking-wider text-brand-navy">Create Employee Performance Log</h3>
              <button onClick={() => setShowReviewModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogPerformance} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Select Employee</label>
                  <select
                    required
                    value={newPerfEmpId}
                    onChange={(e) => setNewPerfEmpId(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  >
                    <option value="">Select Employee...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Evaluation Period</label>
                  <input 
                    type="text" 
                    required
                    value={newPerfPeriod}
                    onChange={(e) => setNewPerfPeriod(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Rating Score (1-5)</label>
                  <input 
                    type="number" 
                    min={1} max={5}
                    required
                    value={newPerfRating}
                    onChange={(e) => setNewPerfRating(Number(e.target.value))}
                    className="w-full p-2 border rounded outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase">Career Goals (Comma Sep.)</label>
                  <input 
                    type="text" 
                    value={newPerfGoals}
                    onChange={(e) => setNewPerfGoals(e.target.value)}
                    className="w-full p-2 border rounded outline-none"
                    placeholder="e.g. Master AutoCAD, Lead 3 Projects"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase">Manager Comments</label>
                <textarea 
                  required
                  value={newPerfComments}
                  onChange={(e) => setNewPerfComments(e.target.value)}
                  className="w-full p-2 border rounded h-16 outline-none text-[11px]"
                  placeholder="Demonstrated exceptional technical execution under complex field parameters."
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-brand-orange text-white hover:bg-orange-600 text-xs font-bold uppercase rounded cursor-pointer mt-2"
              >
                Log Performance Card
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
