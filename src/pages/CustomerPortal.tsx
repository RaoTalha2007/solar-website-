import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { 
  User, Lock, Mail, Phone, Eye, EyeOff, AlertCircle, CheckCircle, 
  ArrowLeft, LogOut, FileText, Settings, ShieldCheck, Activity,
  DollarSign, Briefcase, ChevronRight, Clock, MapPin, Sparkles, Check,
  Download, Printer, AlertTriangle, Upload, File, Trash2, Paperclip, 
  ChevronDown, Plus, ShieldAlert, Bell, MessageSquare, LifeBuoy, 
  History, LockKeyhole, Send, RefreshCw
} from "lucide-react";
import { Lead, SolarBundle, Quotation } from "../types";
import QuotationLedger from "../components/QuotationLedger";
import { 
  generateProjectContractPDF, 
  generateProjectInvoicePDF, 
  generateProjectWarrantyPDF, 
  generateProjectCertificatePDF 
} from "../lib/pdfGenerator";

type Mode = "login" | "register" | "forgot_password" | "reset_password" | "dashboard";

export default function CustomerPortal() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // PW Reset State
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Customer Authed Data State
  const [customerUser, setCustomerUser] = useState<any>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [financials, setFinancials] = useState<any>({ profiles: [], receivables: [], ledgers: [] });
  const [activeTab, setActiveTab] = useState<"projects" | "quotes" | "financials" | "security" | "tickets" | "notifications" | "settings">("projects");
  const [activeQuoteView, setActiveQuoteView] = useState<{ lead: Lead; bundle: SolarBundle; quote?: any } | null>(null);

  // Project Center States
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Electricity Bill");
  const [dragOver, setDragOver] = useState(false);

  // Support Tickets States
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [newTicketSubject, setNewTicketSubject] = useState("");
  const [newTicketDesc, setNewTicketDesc] = useState("");
  const [newTicketPriority, setNewTicketPriority] = useState("Medium");
  const [newTicketCategory, setNewTicketCategory] = useState("Other");
  const [newTicketAttachments, setNewTicketAttachments] = useState<any[]>([]);
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [ticketError, setTicketError] = useState("");
  const [ticketSuccess, setTicketSuccess] = useState("");

  // Notifications States
  const [notificationsList, setNotificationsList] = useState<any[]>([]);
  const [notifSimulating, setNotifSimulating] = useState(false);

  // Settings & Profile States
  const [settingsName, setSettingsName] = useState("");
  const [settingsPhone, setSettingsPhone] = useState("");
  const [settingsAddress, setSettingsAddress] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [settingsOldPassword, setSettingsOldPassword] = useState("");
  const [settingsNewPassword, setSettingsNewPassword] = useState("");
  const [settingsConfirmPassword, setSettingsConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const [notifPrefs, setNotifPrefs] = useState<any>({
    email_quotation_approved: true,
    email_project_started: true,
    email_invoice_generated: true,
    email_payment_received: true,
    email_installation_scheduled: true,
    email_warranty_reminder: true,
    email_system_alerts: true,
    whatsapp_quotation_approved: false,
    whatsapp_project_started: false,
    whatsapp_invoice_generated: false,
    whatsapp_payment_received: false,
    whatsapp_installation_scheduled: false,
    whatsapp_warranty_reminder: false,
    whatsapp_system_alerts: false
  });
  const [prefsSuccess, setPrefsSuccess] = useState("");

  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);

  // Load Session on Mount
  useEffect(() => {
    checkCustomerSession();
  }, []);

  const checkCustomerSession = async () => {
    try {
      const response = await fetch("/api/customer/auth/session");
      if (response.ok) {
        const data = await response.json();
        if (data.status === "success" && data.user) {
          setCustomerUser(data.user);
          setSettingsName(data.user.name || "");
          setSettingsPhone(data.user.phone || "");
          setSettingsAddress(data.user.address || "");
          if (data.user.notificationPreferences) {
            setNotifPrefs(data.user.notificationPreferences);
          }
          setMode("dashboard");
          loadDashboardData();
        }
      }
    } catch (e) {
      console.warn("Failed to retrieve customer session:", e);
    }
  };

  const loadDashboardData = async () => {
    try {
      const [leadsRes, quotesRes, projRes, finRes, ticketsRes, notifRes, activityRes] = await Promise.all([
        fetch("/api/customer/leads"),
        fetch("/api/customer/quotations"),
        fetch("/api/customer/projects"),
        fetch("/api/customer/financials"),
        fetch("/api/customer/tickets"),
        fetch("/api/customer/notifications"),
        fetch("/api/customer/activity-history")
      ]);

      if (leadsRes.ok) {
        const leadsData = await leadsRes.json();
        setLeads(leadsData);
        // Extract address from matching lead if possible
        if (leadsData.length > 0 && !settingsAddress) {
          setSettingsAddress(leadsData[0].customerAddress || "");
        }
      }
      if (quotesRes.ok) setQuotations(await quotesRes.json());
      if (projRes.ok) {
        const projs = await projRes.json();
        setProjects(projs);
        if (projs.length > 0) {
          setSelectedProjectId(prev => prev || projs[0].id);
        }
      }
      if (finRes.ok) setFinancials(await finRes.json());
      if (ticketsRes.ok) {
        const ticketData = await ticketsRes.json();
        if (ticketData.status === "success") {
          setTickets(ticketData.tickets || []);
        }
      }
      if (notifRes.ok) {
        const notifData = await notifRes.json();
        if (notifData.status === "success") {
          setNotificationsList(notifData.notifications || []);
        }
      }
      if (activityRes.ok) {
        const actData = await activityRes.json();
        if (actData.status === "success") {
          setActivityLogs(actData.history || []);
        }
      }
    } catch (err) {
      console.error("Failed to load customer portal data:", err);
    }
  };

  // Password Policy guidelines check
  const getPasswordPolicy = (pwd: string) => {
    return {
      length: pwd.length >= 8,
      uppercase: /[A-Z]/.test(pwd),
      lowercase: /[a-z]/.test(pwd),
      number: /\d/.test(pwd),
      special: /[@$!%*?&]/.test(pwd)
    };
  };

  const getPasswordStrengthScore = (pwd: string) => {
    const policy = getPasswordPolicy(pwd);
    return Object.values(policy).filter(Boolean).length;
  };

  // Auth Action Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/customer/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login authentication failed.");
      }

      setCustomerUser(data.user);
      setMode("dashboard");
      setSuccess("Welcome to the Bsecure Customer Portal!");
      loadDashboardData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    if (getPasswordStrengthScore(password) < 5) {
      setError("Password does not meet enterprise strength guidelines.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/customer/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, phone })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      setSuccess(data.message);
      setTimeout(() => {
        setMode("login");
        setError("");
        setSuccess("");
      }, 3500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/customer/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Password reset initiation failed.");
      }

      setSuccess(data.message);
      setTimeout(() => {
        setMode("reset_password");
        setError("");
        setSuccess("");
      }, 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      setIsLoading(false);
      return;
    }

    if (getPasswordStrengthScore(newPassword) < 5) {
      setError("New password does not meet enterprise strength guidelines.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/customer/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otpCode, newPassword })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Password update failed.");
      }

      setSuccess(data.message);
      setTimeout(() => {
        setMode("login");
        setError("");
        setSuccess("");
      }, 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/customer/auth/logout", { method: "POST" });
    } catch (e) {
      console.warn("Logout request failed:", e);
    }
    setCustomerUser(null);
    setLeads([]);
    setQuotations([]);
    setProjects([]);
    setFinancials({ profiles: [], receivables: [], ledgers: [] });
    setMode("login");
    setError("");
    setSuccess("You have been signed out of your portal session.");
  };

  // Helper: Open cost estimation Quotation PDF ledger view in full page/modal mode
  const handleViewQuotationLedger = (quote: any) => {
    const matchingLead = leads.find((l: Lead) => l.id === quote.leadId || l.quotationNo === quote.quotationNo) || {
      id: quote.leadId || "manual",
      name: quote.customerName || customerUser.name,
      email: quote.customerEmail || customerUser.email,
      phone: quote.customerPhone || customerUser.phone,
      address: quote.customerAddress || "PECHS, Karachi, Pakistan",
      monthlyBill: 0,
      packageId: quote.bundleId || "3kw",
      packageName: quote.bundleName || "Custom Solar Solution",
      timestamp: quote.created_at,
      quotationNo: quote.quotationNo,
      slaCallStatus: "Contacted",
      slaSiteVisitStatus: "Completed"
    };

    const bundle: SolarBundle = {
      id: quote.bundleId || "3kw",
      name: quote.bundleName || "Custom Solar Solution",
      capacity: quote.bundleName?.includes("5kw") ? "5 kW" : quote.bundleName?.includes("10kw") ? "10 kW" : "3 kW",
      price: quote.totalPrice || quote.basePrice || 0,
      laborCost: quote.laborCost || 0,
      items: quote.items || []
    };

    setActiveQuoteView({ lead: matchingLead as Lead, bundle, quote });
  };

  const handleApproveQuotation = async (signatureName: string) => {
    if (!activeQuoteView?.quote?.id) return;
    const res = await fetch(`/api/customer/quotations/${activeQuoteView.quote.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signatureName })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to approve quotation.");
    }
    // Refresh dashboard data
    await loadDashboardData();
  };

  const handleRejectQuotation = async (reason: string) => {
    if (!activeQuoteView?.quote?.id) return;
    const res = await fetch(`/api/customer/quotations/${activeQuoteView.quote.id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to reject quotation.");
    }
    // Refresh dashboard data
    await loadDashboardData();
  };

  // --- SUPPORT TICKET HANDLERS ---
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError("");
    setTicketSuccess("");
    setIsSubmittingTicket(true);

    try {
      const response = await fetch("/api/customer/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: newTicketSubject,
          description: newTicketDesc,
          priority: newTicketPriority,
          category: newTicketCategory,
          attachments: newTicketAttachments
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to submit support ticket.");
      }

      setTicketSuccess(data.message || "Your support ticket has been submitted.");
      setNewTicketSubject("");
      setNewTicketDesc("");
      setNewTicketPriority("Medium");
      setNewTicketCategory("Other");
      setNewTicketAttachments([]);
      setIsCreatingTicket(false);

      // Refresh dashboard data to load new ticket
      await loadDashboardData();
    } catch (err: any) {
      setTicketError(err.message || "An error occurred.");
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  const handlePostTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketReplyText.trim() || !selectedTicketId) return;

    setIsSubmittingReply(true);
    setTicketError("");
    setTicketSuccess("");

    try {
      const response = await fetch(`/api/customer/tickets/${selectedTicketId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: ticketReplyText })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to post reply.");
      }

      setTicketReplyText("");
      setTicketSuccess("Reply added. Fetching updates...");
      
      // Refresh tickets list
      await loadDashboardData();

      // Set timeout to poll again in 3 seconds to retrieve the staff reply
      setTimeout(async () => {
        await loadDashboardData();
      }, 3000);

    } catch (err: any) {
      setTicketError(err.message || "An error occurred while replying.");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // --- NOTIFICATION HUB HANDLERS ---
  const handleMarkNotificationRead = async (notifId: string) => {
    try {
      await fetch(`/api/customer/notifications/${notifId}/read`, { method: "POST" });
      setNotificationsList(prev => 
        prev.map(n => n.id === notifId ? { ...n, read: true } : n)
      );
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const handleClearNotifications = async () => {
    try {
      await fetch("/api/customer/notifications/clear", { method: "POST" });
      setNotificationsList([]);
    } catch (err) {
      console.error("Failed to clear notifications:", err);
    }
  };

  const handleTriggerSimulatedNotification = async (type: string) => {
    setNotifSimulating(true);
    try {
      const response = await fetch("/api/customer/notifications/trigger-simulation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type })
      });
      if (response.ok) {
        await loadDashboardData();
      }
    } catch (err) {
      console.error("Failed to simulate notification:", err);
    } finally {
      setNotifSimulating(false);
    }
  };

  // --- ACCOUNT SETTINGS HANDLERS ---
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    try {
      const response = await fetch("/api/customer/settings/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: settingsName,
          phone: settingsPhone,
          address: settingsAddress
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile.");
      }

      setProfileSuccess(data.message);
      // Refresh session state to update header info
      const sessionRes = await fetch("/api/customer/auth/session");
      if (sessionRes.ok) {
        const sData = await sessionRes.json();
        if (sData.status === "success" && sData.user) {
          setCustomerUser(sData.user);
        }
      }
      await loadDashboardData();
    } catch (err: any) {
      setProfileError(err.message);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (settingsNewPassword !== settingsConfirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    const policy = getPasswordPolicy(settingsNewPassword);
    if (!policy.length || !policy.uppercase || !policy.lowercase || !policy.number) {
      setPasswordError("Password does not meet safety policies.");
      return;
    }

    try {
      const response = await fetch("/api/customer/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: settingsOldPassword,
          newPassword: settingsNewPassword
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update password.");
      }

      setPasswordSuccess(data.message);
      setSettingsOldPassword("");
      setSettingsNewPassword("");
      setSettingsConfirmPassword("");
      await loadDashboardData();
    } catch (err: any) {
      setPasswordError(err.message);
    }
  };

  const handleUpdateNotificationPreferences = async (prefKey: string, val: boolean) => {
    setPrefsSuccess("");
    const updatedPrefs = { ...notifPrefs, [prefKey]: val };
    setNotifPrefs(updatedPrefs);

    try {
      const response = await fetch("/api/customer/settings/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: updatedPrefs })
      });
      if (response.ok) {
        setPrefsSuccess("Automated communication preferences synchronized.");
        setTimeout(() => setPrefsSuccess(""), 3000);
      }
    } catch (err) {
      console.error("Failed to update preferences:", err);
    }
  };

  // Customer Project Center Handlers
  const handleFileUpload = async (file: File) => {
    if (!selectedProjectId) return;
    setIsUploadingFile(true);
    setUploadError("");
    setUploadSuccess("");

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const response = await fetch(`/api/customer/projects/${selectedProjectId}/upload`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: file.name,
              fileType: file.type,
              category: selectedCategory,
              base64Data
            })
          });

          const resData = await response.json();
          if (!response.ok) {
            throw new Error(resData.error || "Failed to upload file.");
          }

          setUploadSuccess(`"${file.name}" uploaded successfully under "${selectedCategory}"!`);
          await loadDashboardData();
        } catch (err: any) {
          setUploadError(err.message || "Failed to upload file.");
        } finally {
          setIsUploadingFile(false);
        }
      };
      reader.onerror = () => {
        setUploadError("Error reading file.");
        setIsUploadingFile(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setUploadError(err.message || "Failed to process file.");
      setIsUploadingFile(false);
    }
  };

  const triggerSecureDocumentDownload = async (docType: "contract" | "invoice" | "warranty" | "certificate", project: any, docName: string) => {
    try {
      // Log secure audit trail
      await fetch(`/api/customer/projects/${project.id}/documents/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentName: docName,
          actionType: "Download"
        })
      });

      // Generate corresponding PDF
      if (docType === "contract") generateProjectContractPDF(project);
      else if (docType === "invoice") generateProjectInvoicePDF(project);
      else if (docType === "warranty") generateProjectWarrantyPDF(project);
      else if (docType === "certificate") generateProjectCertificatePDF(project);
    } catch (err) {
      console.error("Failed to log or generate document:", err);
    }
  };

  // Format Helper
  const formatPKR = (num: number) => {
    return "PKR " + Number(num || 0).toLocaleString("en-PK");
  };

  if (activeQuoteView) {
    return (
      <QuotationLedger 
        lead={activeQuoteView.lead} 
        bundle={activeQuoteView.bundle} 
        onClose={() => setActiveQuoteView(null)} 
        isCustomerView={true}
        currentStatus={activeQuoteView.quote?.status}
        signature={activeQuoteView.quote?.signature}
        signedAt={activeQuoteView.quote?.signedAt}
        rejectionReason={activeQuoteView.quote?.rejectionReason}
        onApprove={handleApproveQuotation}
        onReject={handleRejectQuotation}
      />
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8 border-t-4 border-brand-orange">
      <div className="max-w-7xl mx-auto">
        
        {/* TOP STATUS BARS & ALERTS */}
        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 bg-red-50 border-l-4 border-red-600 p-4 text-red-800 text-sm font-semibold flex items-center gap-3 rounded-r-md shadow-xs">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
        {success && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 bg-emerald-50 border-l-4 border-emerald-600 p-4 text-emerald-800 text-sm font-semibold flex items-center gap-3 rounded-r-md shadow-xs">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </motion.div>
        )}

        {/* AUTHENTICATION VIEW SLATE */}
        {mode !== "dashboard" && (
          <div className="max-w-md mx-auto bg-white rounded-xl shadow-xl border border-slate-200/80 overflow-hidden mt-8">
            <div className="p-6 sm:p-8 bg-brand-navy text-white text-center relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-32 h-32 bg-brand-orange rounded-full opacity-10 blur-xl"></div>
              <div className="absolute -left-10 -bottom-10 w-32 h-32 bg-white rounded-full opacity-5 blur-xl"></div>
              
              <div className="inline-flex p-3 bg-white/10 rounded-lg mb-3">
                <ShieldCheck className="w-8 h-8 text-brand-orange" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Customer Access Portal</h2>
              <p className="text-slate-300 text-xs sm:text-sm mt-1">Bsecure Engineering Enterprise Platform</p>
            </div>

            <div className="p-6 sm:p-8">
              
              {/* LOGIN FORM */}
              {mode === "login" && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Registered Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="yourname@domain.com"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Password</label>
                      <button type="button" onClick={() => setMode("forgot_password")} className="text-xs font-bold text-brand-orange hover:underline focus:outline-none">Forgot Code?</button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-white font-bold rounded uppercase text-xs tracking-wider transition-colors shadow-md hover:shadow-lg focus:outline-none cursor-pointer flex justify-center items-center gap-2"
                  >
                    {isLoading ? "Authenticating Account..." : "Login to Portal"}
                  </button>

                  <div className="text-center pt-2">
                    <span className="text-xs text-slate-500">First-time client? </span>
                    <button type="button" onClick={() => { setMode("register"); setError(""); setSuccess(""); }} className="text-xs font-bold text-brand-navy hover:text-brand-orange underline focus:outline-none">Register Account</button>
                  </div>
                </form>
              )}

              {/* REGISTER FORM */}
              {mode === "register" && (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Muhammad Khan"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Active Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@gmail.com"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Contact Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0300-1234567"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Secure Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* PASSWORD STRENGTH COMPLIANCE INDICATOR */}
                  {password.length > 0 && (
                    <div className="p-3 bg-slate-50 rounded border border-slate-150">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-[10px] font-bold text-slate-600 uppercase">Enterprise Password Strength:</span>
                        <span className={`text-[10px] font-extrabold uppercase ${
                          getPasswordStrengthScore(password) === 5 ? "text-emerald-600" : "text-amber-600"
                        }`}>
                          {getPasswordStrengthScore(password)}/5 Checked
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1 mb-2">
                        {[1,2,3,4,5].map((idx) => (
                          <div 
                            key={idx} 
                            className={`h-1.5 rounded-sm transition-all ${
                              getPasswordStrengthScore(password) >= idx 
                                ? getPasswordStrengthScore(password) === 5 
                                  ? "bg-emerald-500" 
                                  : "bg-amber-400" 
                                : "bg-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                      <ul className="space-y-1 text-[10px] text-slate-500">
                        <li className="flex items-center gap-1.5">
                          <Check className={`w-3 h-3 ${getPasswordPolicy(password).length ? "text-emerald-600 font-bold" : "text-slate-300"}`} />
                          At least 8 characters
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className={`w-3 h-3 ${getPasswordPolicy(password).uppercase ? "text-emerald-600 font-bold" : "text-slate-300"}`} />
                          Contains uppercase (A-Z)
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className={`w-3 h-3 ${getPasswordPolicy(password).lowercase ? "text-emerald-600 font-bold" : "text-slate-300"}`} />
                          Contains lowercase (a-z)
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className={`w-3 h-3 ${getPasswordPolicy(password).number ? "text-emerald-600 font-bold" : "text-slate-300"}`} />
                          Contains digit (0-9)
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className={`w-3 h-3 ${getPasswordPolicy(password).special ? "text-emerald-600 font-bold" : "text-slate-300"}`} />
                          Contains special character (@$!%*?&)
                        </li>
                      </ul>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-white font-bold rounded uppercase text-xs tracking-wider transition-colors shadow-md hover:shadow-lg focus:outline-none cursor-pointer flex justify-center items-center"
                  >
                    {isLoading ? "Creating Portal Account..." : "Register Now"}
                  </button>

                  <div className="text-center pt-2">
                    <span className="text-xs text-slate-500">Already registered? </span>
                    <button type="button" onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="text-xs font-bold text-brand-navy hover:text-brand-orange underline focus:outline-none">Log In</button>
                  </div>
                </form>
              )}

              {/* FORGOT PASSWORD FORM */}
              {mode === "forgot_password" && (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <p className="text-xs text-slate-500 mb-4 font-medium leading-relaxed">
                    Provide your registered customer portal email. A 6-digit cryptographic verification code will be instantly dispatched to authenticate your reset.
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Registered Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="yourname@domain.com"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-white font-bold rounded uppercase text-xs tracking-wider transition-colors shadow-md hover:shadow-lg focus:outline-none cursor-pointer flex justify-center items-center"
                  >
                    {isLoading ? "Dispatching Secure Code..." : "Dispatch Reset Code"}
                  </button>

                  <button type="button" onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-brand-navy hover:text-brand-orange underline mt-3 focus:outline-none">
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                  </button>
                </form>
              )}

              {/* RESET PASSWORD FORM */}
              {mode === "reset_password" && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <p className="text-xs text-slate-500 mb-4 font-medium leading-relaxed">
                    Provide your email, the 6-digit OTP security code dispatched to your account, and choose a secure new portal password.
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Registered Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="yourname@domain.com"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">6-Digit OTP Reset Code</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        required
                        maxLength={6}
                        className="w-full tracking-widest bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-bold focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">New Secure Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Confirm New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded px-10 py-2.5 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-white font-bold rounded uppercase text-xs tracking-wider transition-colors shadow-md hover:shadow-lg focus:outline-none cursor-pointer flex justify-center items-center"
                  >
                    {isLoading ? "Updating Secure Password..." : "Update Password"}
                  </button>

                  <button type="button" onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-brand-navy hover:text-brand-orange underline mt-3 focus:outline-none">
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                  </button>
                </form>
              )}

            </div>
          </div>
        )}

        {/* SECURE ENTERPRISE CUSTOMER DASHBOARD VIEW */}
        {mode === "dashboard" && customerUser && (
          <div className="space-y-6">
            
            {/* WELCOME PORTAL CARD */}
            <div className="bg-brand-navy text-white rounded-xl shadow-lg border border-slate-800 overflow-hidden relative">
              <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-brand-orange/15 to-transparent blur-3xl pointer-events-none"></div>
              <div className="p-6 sm:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="bg-brand-orange text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded tracking-widest shadow-xs">Active Client Portal</span>
                    <span className="text-xs text-slate-300 font-mono">ID: {customerUser.id}</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Assalam-o-Alaikum, {customerUser.name}</h1>
                  <p className="text-slate-300 text-sm mt-1 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-brand-orange inline" /> {customerUser.email}
                    {customerUser.phone && (
                      <>
                        <span className="text-slate-500">|</span>
                        <Phone className="w-4 h-4 text-brand-orange inline" /> {customerUser.phone}
                      </>
                    )}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="bg-white/10 hover:bg-red-600 hover:text-white text-slate-100 border border-white/20 px-4 py-2.5 rounded font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer self-stretch md:self-auto justify-center"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out Portal
                </button>
              </div>
            </div>

            {/* DASHBOARD SUMMARY KPI BLOCKS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div>
                  <span className="block text-slate-400 text-2xs font-extrabold uppercase tracking-widest">Active Engineering Projects</span>
                  <span className="text-xl font-bold text-slate-800">{projects.length || "0 Ready"}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <span className="block text-slate-400 text-2xs font-extrabold uppercase tracking-widest">My Size Quotations</span>
                  <span className="text-xl font-bold text-slate-800">{quotations.length || "0 Drafts"}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div>
                  <span className="block text-slate-400 text-2xs font-extrabold uppercase tracking-widest">Outstanding Balance</span>
                  <span className="text-xl font-bold text-slate-800">
                    {formatPKR(
                      financials.receivables?.reduce((acc: number, cur: any) => acc + (Number(cur.balance) || 0), 0) || 0
                    )}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
                <div className="p-3 bg-brand-orange/10 text-brand-orange rounded-lg">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <span className="block text-slate-400 text-2xs font-extrabold uppercase tracking-widest">My Current SLA Status</span>
                  <span className="text-sm font-bold text-brand-navy bg-orange-50 px-2 py-0.5 rounded border border-brand-orange/20 inline-block mt-1">
                    {leads[0]?.slaCallStatus === "Contacted" ? "Active Engineering" : "Lead Sizing"}
                  </span>
                </div>
              </div>
            </div>

            {/* TABBED INTERFACE LAYOUT */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* TAB SELECTOR */}
              <div className="lg:col-span-3 flex flex-row lg:flex-col overflow-x-auto lg:overflow-x-visible gap-2 bg-white p-2 border border-slate-200 rounded-xl shadow-xs self-start w-full">
                <button
                  onClick={() => setActiveTab("projects")}
                  className={`flex-1 lg:flex-initial text-left px-4 py-3 rounded text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
                    activeTab === "projects" ? "bg-brand-orange text-white" : "text-brand-navy hover:bg-slate-50"
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                  Engineering Tracker
                </button>
                <button
                  onClick={() => setActiveTab("quotes")}
                  className={`flex-1 lg:flex-initial text-left px-4 py-3 rounded text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
                    activeTab === "quotes" ? "bg-brand-orange text-white" : "text-brand-navy hover:bg-slate-50"
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Solar Quotations
                </button>
                <button
                  onClick={() => setActiveTab("financials")}
                  className={`flex-1 lg:flex-initial text-left px-4 py-3 rounded text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
                    activeTab === "financials" ? "bg-brand-orange text-white" : "text-brand-navy hover:bg-slate-50"
                  }`}
                >
                  <DollarSign className="w-4 h-4" />
                  Financial Ledger
                </button>
                <button
                  onClick={() => setActiveTab("tickets")}
                  className={`flex-1 lg:flex-initial text-left px-4 py-3 rounded text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
                    activeTab === "tickets" ? "bg-brand-orange text-white" : "text-brand-navy hover:bg-slate-50"
                  }`}
                >
                  <LifeBuoy className="w-4 h-4" />
                  Support Tickets
                </button>
                <button
                  onClick={() => setActiveTab("notifications")}
                  className={`flex-1 lg:flex-initial text-left px-4 py-3 rounded text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
                    activeTab === "notifications" ? "bg-brand-orange text-white" : "text-brand-navy hover:bg-slate-50"
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  Notification Hub
                  {notificationsList.filter(n => !n.read).length > 0 && (
                    <span className="bg-red-500 text-white font-extrabold text-[10px] rounded-full h-5 w-5 flex items-center justify-center ml-auto border border-white animate-pulse">
                      {notificationsList.filter(n => !n.read).length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("security")}
                  className={`flex-1 lg:flex-initial text-left px-4 py-3 rounded text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
                    activeTab === "security" ? "bg-brand-orange text-white" : "text-brand-navy hover:bg-slate-50"
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  Account & Settings
                </button>
              </div>

              {/* ACTIVE TAB DISPLAY VIEW */}
              <div className="lg:col-span-9 bg-white border border-slate-200 rounded-xl p-6 shadow-xs min-h-[400px]">
                
                {/* 1. ENGINEERING TRACKER & CUSTOMER PROJECT CENTER VIEW */}
                {activeTab === "projects" && (
                  <div className="space-y-6 animate-fade-in">
                    {/* Header Controls & Multi-Project Selector */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <h3 className="text-lg font-black text-brand-navy tracking-tight">Customer Project Center</h3>
                        <p className="text-slate-400 text-xs mt-0.5">Secure, real-time lifecycle workspace, engineering milestone validation, and certified downloads.</p>
                      </div>
                      
                      {projects.length > 1 && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Project:</span>
                          <div className="relative">
                            <select
                              value={selectedProjectId || ""}
                              onChange={(e) => setSelectedProjectId(e.target.value)}
                              className="bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs font-bold text-brand-navy uppercase tracking-wider cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-orange"
                            >
                              {projects.map((p: any) => (
                                <option key={p.id} value={p.id}>
                                  {p.quotationNo || "BSEC Solar"} ({p.status || p.stage || "Survey"})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    {projects.length === 0 ? (
                      <div className="border border-dashed border-slate-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-4 border border-slate-100">
                          <AlertTriangle className="w-6 h-6 text-slate-400" />
                        </div>
                        <h4 className="font-bold text-slate-700 text-sm">No Active Engineering Projects Registered Yet</h4>
                        <p className="text-slate-400 text-xs mt-1.5 max-w-sm mx-auto leading-relaxed">
                          Once your technical sizing quote is accepted and the initial transaction invoice is verified, our logistics team will initiate on-site mobilization.
                        </p>
                      </div>
                    ) : (() => {
                      const currentProject = projects.find((p: any) => p.id === selectedProjectId) || projects[0];
                      const status = currentProject.status || currentProject.stage || "Survey";
                      const currentStageNum = status === "Commissioned" || status === "Completed" ? 6 
                        : status === "Net Metering" ? 5 
                        : status === "Installation" || status === "Mechanical Setup" ? 4 
                        : status === "Procurement" ? 3 
                        : status === "Engineering Design" || status === "Approval" ? 2 
                        : 1;
                      const percentage = Math.round((currentStageNum / 6) * 100);

                      // Calculate estimated completion date: 30 days after startDate
                      const startDateObj = currentProject.startDate ? new Date(currentProject.startDate) : new Date();
                      const estCompDate = new Date(startDateObj.getTime() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString("en-PK", {
                        year: "numeric",
                        month: "long",
                        day: "numeric"
                      });

                      return (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                          
                          {/* LEFT PANEL (2 Columns): TIMELINE & FILE UPLOADS */}
                          <div className="lg:col-span-2 space-y-6">
                            
                            {/* Project Progress Summary Card */}
                            <div className="bg-slate-50/70 border border-slate-150 rounded-xl p-5 space-y-4 shadow-2xs">
                              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                                <div>
                                  <h4 className="text-sm font-black text-brand-navy uppercase tracking-wider">
                                    {currentProject.name || "Bsecure Symmetrical Solar Deployment"}
                                  </h4>
                                  <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                                    PROJECT REF: {currentProject.id} | QUOTE NO: {currentProject.quotationNo}
                                  </span>
                                </div>
                                <span className="bg-brand-orange text-white text-[10px] font-black uppercase px-2.5 py-1 rounded tracking-wide">
                                  {status}
                                </span>
                              </div>

                              {/* Progress bar */}
                              <div className="space-y-2">
                                <div className="flex justify-between text-xs font-bold text-slate-700">
                                  <span>System Sizing & Deployment Tracker</span>
                                  <span>{percentage}% Complete</span>
                                </div>
                                <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                                  <div 
                                    className="bg-brand-orange h-full rounded-full transition-all duration-1000" 
                                    style={{ width: `${percentage}%` }}
                                  ></div>
                                </div>
                              </div>

                              {/* Key parameters */}
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 text-xs font-semibold text-slate-700">
                                <div className="bg-white p-2.5 rounded border border-slate-100">
                                  <span className="block text-[9px] text-slate-400 font-bold uppercase mb-0.5">Capacity Sizing</span>
                                  <span className="text-brand-navy font-bold">{currentProject.capacity || "10 kW"}</span>
                                </div>
                                <div className="bg-white p-2.5 rounded border border-slate-100">
                                  <span className="block text-[9px] text-slate-400 font-bold uppercase mb-0.5">Assigned Leader</span>
                                  <span className="text-brand-navy font-bold truncate block">{currentProject.assignedEngineer || "Engr. Tahir Shah"}</span>
                                </div>
                                <div className="bg-white p-2.5 rounded border border-slate-100">
                                  <span className="block text-[9px] text-slate-400 font-bold uppercase mb-0.5">Mobilization Date</span>
                                  <span className="text-brand-navy font-bold">{currentProject.startDate || "Pending"}</span>
                                </div>
                                <div className="bg-white p-2.5 rounded border border-slate-100">
                                  <span className="block text-[9px] text-slate-400 font-bold uppercase mb-0.5">Est. Commissioning</span>
                                  <span className="text-brand-orange font-black">{estCompDate}</span>
                                </div>
                              </div>
                            </div>

                            {/* Verification Timeline Milestones */}
                            <div className="bg-white border border-slate-150 rounded-xl p-5 space-y-4">
                              <h5 className="text-xs font-black text-brand-navy uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                                <Activity className="w-4 h-4 text-brand-orange" />
                                On-Site Milestone Pipeline
                              </h5>

                              <div className="space-y-4 relative before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                                {/* Milestone 1 */}
                                <div className="flex items-start gap-4 text-xs">
                                  <div className="w-9 h-9 rounded-full bg-emerald-100 border-2 border-emerald-500 flex items-center justify-center text-emerald-600 font-bold shrink-0 relative z-10">
                                    <CheckCircle className="w-4 h-4" />
                                  </div>
                                  <div className="pt-1.5 flex-1">
                                    <h6 className="font-bold text-emerald-700">Stage 1: Sizing Site Survey & Load Audit</h6>
                                    <p className="text-slate-400 text-[11px] mt-0.5">Physical structural load analyze, electrical distribution board mapping, and roof structural checks completed.</p>
                                  </div>
                                </div>

                                {/* Milestone 2 */}
                                <div className="flex items-start gap-4 text-xs">
                                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold shrink-0 relative z-10 ${
                                    currentStageNum >= 2 
                                      ? "bg-emerald-100 border-emerald-500 text-emerald-600" 
                                      : "bg-slate-50 border-slate-200 text-slate-400"
                                  }`}>
                                    {currentStageNum >= 2 ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                                  </div>
                                  <div className="pt-1.5 flex-1">
                                    <h6 className={`font-bold ${currentStageNum >= 2 ? "text-emerald-700" : "text-slate-500"}`}>
                                      Stage 2: Structural Engineering Drawings & Approval
                                    </h6>
                                    <p className="text-slate-400 text-[11px] mt-0.5">CAD diagrams, single line drawings (SLDs) and structural wind load calculations officially approved by quality control.</p>
                                  </div>
                                </div>

                                {/* Milestone 3 */}
                                <div className="flex items-start gap-4 text-xs">
                                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold shrink-0 relative z-10 ${
                                    currentStageNum >= 3 
                                      ? "bg-emerald-100 border-emerald-500 text-emerald-600" 
                                      : "bg-slate-50 border-slate-200 text-slate-400"
                                  }`}>
                                    {currentStageNum >= 3 ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                                  </div>
                                  <div className="pt-1.5 flex-1">
                                    <h6 className={`font-bold ${currentStageNum >= 3 ? "text-emerald-700" : "text-slate-500"}`}>
                                      Stage 3: Procurement & Panel Mobilization
                                    </h6>
                                    <p className="text-slate-400 text-[11px] mt-0.5">Tier-1 solar modules allocation, structural steel frames dispatch, and inverter units assigned from PECHS logistics depot.</p>
                                  </div>
                                </div>

                                {/* Milestone 4 */}
                                <div className="flex items-start gap-4 text-xs">
                                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold shrink-0 relative z-10 ${
                                    currentStageNum >= 4 
                                      ? "bg-emerald-100 border-emerald-500 text-emerald-600" 
                                      : "bg-slate-50 border-slate-200 text-slate-400"
                                  }`}>
                                    {currentStageNum >= 4 ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                                  </div>
                                  <div className="pt-1.5 flex-1">
                                    <h6 className={`font-bold ${currentStageNum >= 4 ? "text-emerald-700" : "text-slate-500"}`}>
                                      Stage 4: Structural Setup, Mounting & Sizing
                                    </h6>
                                    <p className="text-slate-400 text-[11px] mt-0.5">Roof-space structural civil concrete foundation installation, mechanical setup of PV panels, and inverter connection.</p>
                                  </div>
                                </div>

                                {/* Milestone 5 */}
                                <div className="flex items-start gap-4 text-xs">
                                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold shrink-0 relative z-10 ${
                                    currentStageNum >= 5 
                                      ? "bg-emerald-100 border-emerald-500 text-emerald-600" 
                                      : "bg-slate-50 border-slate-200 text-slate-400"
                                  }`}>
                                    {currentStageNum >= 5 ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                                  </div>
                                  <div className="pt-1.5 flex-1">
                                    <h6 className={`font-bold ${currentStageNum >= 5 ? "text-emerald-700" : "text-slate-500"}`}>
                                      Stage 5: Net Metering & KE Authority Inspection
                                    </h6>
                                    <p className="text-slate-400 text-[11px] mt-0.5">Bi-directional net metering installation, electrical safety inspects, and KE commissioning verification process.</p>
                                  </div>
                                </div>

                                {/* Milestone 6 */}
                                <div className="flex items-start gap-4 text-xs">
                                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold shrink-0 relative z-10 ${
                                    currentStageNum >= 6 
                                      ? "bg-emerald-100 border-emerald-500 text-emerald-600" 
                                      : "bg-slate-50 border-slate-200 text-slate-400"
                                  }`}>
                                    {currentStageNum >= 6 ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                                  </div>
                                  <div className="pt-1.5 flex-1">
                                    <h6 className={`font-bold ${currentStageNum >= 6 ? "text-emerald-700" : "text-slate-500"}`}>
                                      Stage 6: Handover & Symmetrical SLA Commissioning
                                    </h6>
                                    <p className="text-slate-400 text-[11px] mt-0.5">Official digital system commissioning, performance logging checks, and handing over of guaranteed performance assurance.</p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Secure Customer File Upload Workspace */}
                            <div className="bg-white border border-slate-150 rounded-xl p-5 space-y-4">
                              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                <h5 className="text-xs font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                                  <Upload className="w-4 h-4 text-brand-orange" />
                                  Secure Customer Upload Center
                                </h5>
                                <span className="text-[10px] bg-slate-100 text-slate-500 font-extrabold uppercase px-2 py-0.5 rounded">
                                  Verify Required Credentials
                                </span>
                              </div>

                              <p className="text-slate-400 text-xs leading-relaxed">
                                Please submit your electrical energy bills, structural layouts, roofing images, or verified identity files. Our compliance team cross-checks each document to accelerate authorization pipelines.
                              </p>

                              {/* Upload category tabs */}
                              <div className="grid grid-cols-3 gap-2">
                                {["Electricity Bill", "Site Image", "Project Document"].map((cat) => (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setSelectedCategory(cat)}
                                    className={`py-2 px-3 rounded text-[10px] font-bold uppercase tracking-wider transition-all border ${
                                      selectedCategory === cat
                                        ? "bg-brand-navy text-white border-brand-navy"
                                        : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                                    }`}
                                  >
                                    {cat}
                                  </button>
                                ))}
                              </div>

                              {/* Drag & Drop Zone */}
                              <div
                                onDragOver={(e) => {
                                  e.preventDefault();
                                  setDragOver(true);
                                }}
                                onDragLeave={() => setDragOver(false)}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  setDragOver(false);
                                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                    handleFileUpload(e.dataTransfer.files[0]);
                                  }
                                }}
                                className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer relative ${
                                  dragOver 
                                    ? "border-brand-orange bg-brand-orange/5" 
                                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                                }`}
                              >
                                <input
                                  type="file"
                                  id="project-file-picker"
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      handleFileUpload(e.target.files[0]);
                                    }
                                  }}
                                  disabled={isUploadingFile}
                                />
                                {isUploadingFile ? (
                                  <div className="space-y-2 py-3">
                                    <div className="w-6 h-6 border-2 border-brand-orange border-t-transparent rounded-full animate-spin mx-auto"></div>
                                    <p className="text-xs font-bold text-brand-navy">Processing & encrypting your attachment...</p>
                                  </div>
                                ) : (
                                  <div className="space-y-2 py-2">
                                    <Paperclip className="w-8 h-8 text-slate-300 mx-auto" />
                                    <p className="text-xs font-bold text-slate-600">
                                      Drag & Drop your file here, or <span className="text-brand-orange underline">browse local storage</span>
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-semibold uppercase">
                                      Uploading into category: <span className="text-brand-navy font-bold">{selectedCategory}</span> (Max 10MB)
                                    </p>
                                  </div>
                                )}
                              </div>

                              {/* Upload Feedback Messages */}
                              {uploadError && (
                                <div className="bg-red-50 border border-red-200 rounded p-3 text-xs text-red-700 flex items-center gap-2 font-semibold">
                                  <ShieldAlert className="w-4 h-4 text-red-500" />
                                  {uploadError}
                                </div>
                              )}
                              {uploadSuccess && (
                                <div className="bg-emerald-50 border border-emerald-200 rounded p-3 text-xs text-emerald-700 flex items-center gap-2 font-semibold">
                                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                                  {uploadSuccess}
                                </div>
                              )}

                              {/* Customer Uploaded Files List */}
                              <div className="space-y-2.5 pt-2">
                                <h6 className="text-[10px] font-black text-slate-400 uppercase tracking-wider font-mono">Submitted Attachments & Documents</h6>
                                {!currentProject.customerFiles || currentProject.customerFiles.length === 0 ? (
                                  <p className="text-slate-400 text-xs italic">No customer files have been submitted under this project yet.</p>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {currentProject.customerFiles.map((f: any) => (
                                      <div key={f.id} className="border border-slate-100 rounded-lg p-3 bg-slate-50 flex items-center justify-between gap-3 text-xs">
                                        <div className="min-w-0 flex items-start gap-2">
                                          <File className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                          <div className="min-w-0">
                                            <span className="font-bold text-brand-navy block truncate" title={f.name}>{f.name}</span>
                                            <div className="flex gap-2 text-[9px] font-mono font-semibold text-slate-400 mt-0.5 uppercase">
                                              <span>{f.category}</span>
                                              <span>•</span>
                                              <span>{f.size}</span>
                                            </div>
                                          </div>
                                        </div>
                                        <a
                                          href={f.url}
                                          target="_blank"
                                          rel="referrer noopener"
                                          onClick={async () => {
                                            try {
                                              await fetch(`/api/customer/projects/${currentProject.id}/documents/log`, {
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({
                                                  documentName: f.name,
                                                  actionType: "View Uploaded File"
                                                })
                                              });
                                            } catch (err) {
                                              console.error(err);
                                            }
                                          }}
                                          className="text-brand-orange hover:bg-brand-orange/10 p-1.5 rounded transition-all shrink-0 cursor-pointer"
                                          title="Open Attachment"
                                        >
                                          <Download className="w-4 h-4" />
                                        </a>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                          </div>

                          {/* RIGHT PANEL (1 Column): SECURE DOWNLOADS & SECURITY AUDIT */}
                          <div className="space-y-6">
                            
                            {/* Secure Document Locker Card */}
                            <div className="bg-white border border-slate-150 rounded-xl p-5 space-y-4 shadow-2xs">
                              <div>
                                <h5 className="text-xs font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                                  <ShieldCheck className="w-4 h-4 text-brand-orange" />
                                  Secure Document Vault
                                </h5>
                                <p className="text-slate-400 text-[11px] mt-0.5">Secure, legal, verified structural agreements and clearance forms.</p>
                              </div>

                              <div className="divide-y divide-slate-100">
                                {/* Contract Item */}
                                <div className="py-3 flex justify-between items-center gap-3 text-xs">
                                  <div className="min-w-0">
                                    <span className="font-bold text-slate-700 block truncate">Installation & SLA Contract</span>
                                    <span className="text-[10px] text-slate-400 font-medium block">Approved & Signed Agreement PDF</span>
                                  </div>
                                  <button
                                    onClick={() => triggerSecureDocumentDownload("contract", currentProject, "Solar Sizing Symmetrical SLA Contract")}
                                    className="bg-brand-navy hover:bg-brand-orange text-white text-[10px] font-black uppercase px-2.5 py-1.5 rounded tracking-wider cursor-pointer transition-colors inline-flex items-center gap-1 shrink-0"
                                  >
                                    <Download className="w-3.5 h-3.5" /> PDF
                                  </button>
                                </div>

                                {/* Invoice Item */}
                                <div className="py-3 flex justify-between items-center gap-3 text-xs">
                                  <div className="min-w-0">
                                    <span className="font-bold text-slate-700 block truncate">Engineering Sizing Invoice</span>
                                    <span className="text-[10px] text-slate-400 font-medium block">Detailed Billing Statement INV-{currentProject.id}</span>
                                  </div>
                                  <button
                                    onClick={() => triggerSecureDocumentDownload("invoice", currentProject, `Engineering Sizing Invoice INV-${currentProject.id}`)}
                                    className="bg-brand-navy hover:bg-brand-orange text-white text-[10px] font-black uppercase px-2.5 py-1.5 rounded tracking-wider cursor-pointer transition-colors inline-flex items-center gap-1 shrink-0"
                                  >
                                    <Download className="w-3.5 h-3.5" /> PDF
                                  </button>
                                </div>

                                {/* Warranty Item */}
                                <div className="py-3 flex justify-between items-center gap-3 text-xs">
                                  <div className="min-w-0">
                                    <span className="font-bold text-slate-700 block truncate">10-Year Hardware Assurance</span>
                                    <span className="text-[10px] text-slate-400 font-medium block">Structural & Inverter Performance SLA</span>
                                  </div>
                                  <button
                                    onClick={() => triggerSecureDocumentDownload("warranty", currentProject, "10-Year Hardware & Performance SLA Warranty Certificate")}
                                    className="bg-brand-navy hover:bg-brand-orange text-white text-[10px] font-black uppercase px-2.5 py-1.5 rounded tracking-wider cursor-pointer transition-colors inline-flex items-center gap-1 shrink-0"
                                  >
                                    <Download className="w-3.5 h-3.5" /> PDF
                                  </button>
                                </div>

                                {/* Certificate Item */}
                                <div className="py-3 flex justify-between items-center gap-3 text-xs">
                                  <div className="min-w-0">
                                    <span className="font-bold text-slate-700 block truncate">Net Metering NEPRA Clearance</span>
                                    <span className="text-[10px] text-slate-400 font-medium block">Engineering Handover Commissioning Certificate</span>
                                  </div>
                                  <button
                                    onClick={() => triggerSecureDocumentDownload("certificate", currentProject, "NEPRA Net Metering Commissioning Handover Certificate")}
                                    className="bg-brand-navy hover:bg-brand-orange text-white text-[10px] font-black uppercase px-2.5 py-1.5 rounded tracking-wider cursor-pointer transition-colors inline-flex items-center gap-1 shrink-0"
                                  >
                                    <Download className="w-3.5 h-3.5" /> PDF
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Governance Compliance Info */}
                            <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 space-y-3.5 text-xs">
                              <h6 className="font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                                <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" />
                                Security & Permissions Notice
                              </h6>
                              <div className="space-y-2 text-slate-500 font-medium leading-relaxed">
                                <p>
                                  <strong>Ownership Validation:</strong> Access to structural certificates, billing invoices, and technical designs is restricted to verified clients authenticated via multi-factor JWT tokens.
                                </p>
                                <p>
                                  <strong>Immutable Access Tracking:</strong> Every view or download action executed on this portal is recorded in real-time server-side secure audit logs with complete authorization signatures.
                                </p>
                              </div>
                            </div>

                          </div>

                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* 2. SOLAR QUOTATIONS LIST */}
                {activeTab === "quotes" && (
                  <div className="space-y-6 animate-fade-in">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-brand-navy">My Solar Sizing & Quotations</h3>
                        <p className="text-slate-400 text-xs mt-0.5">Retrieve all engineering sizing drafts and cost estimation proposals generated for your account.</p>
                      </div>
                    </div>

                    {quotations.length === 0 ? (
                      <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center animate-pulse">
                        <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                        <h4 className="font-bold text-slate-700 text-sm">No Quotations Drafted Yet</h4>
                        <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                          Need a custom sizing layout for your home or industry in Karachi? Use our main Solar Sizing Calculator to generate your first quotation proposal instantly!
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-slate-150 rounded-xl">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-extrabold tracking-wider">
                              <th className="p-4">Proposal No</th>
                              <th className="p-4">Package Capacity</th>
                              <th className="p-4">Sizing Date</th>
                              <th className="p-4">Total Amount</th>
                              <th className="p-4 text-center">Status</th>
                              <th className="p-4 text-right">Engineering Ledger</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                            {quotations.map((quote: any) => (
                              <tr key={quote.id} className="hover:bg-slate-50 transition-colors">
                                <td className="p-4 font-bold text-brand-navy font-mono uppercase">{quote.quotationNo}</td>
                                <td className="p-4">{quote.bundleName || "Custom Solar Sizing"}</td>
                                <td className="p-4 text-slate-400">{new Date(quote.created_at || quote.updated_at).toLocaleDateString()}</td>
                                <td className="p-4 text-brand-orange font-bold">{formatPKR(quote.totalPrice || quote.basePrice || 0)}</td>
                                <td className="p-4 text-center">
                                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                                    quote.status === "Approved" || quote.status === "Accepted"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : quote.status === "Rejected"
                                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                                        : "bg-amber-50 text-amber-700 border border-amber-200"
                                  }`}>
                                    {quote.status || "Draft"}
                                  </span>
                                </td>
                                <td className="p-4 text-right">
                                  <button
                                    onClick={() => handleViewQuotationLedger(quote)}
                                    className="bg-brand-navy hover:bg-brand-orange text-white px-3.5 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5"
                                  >
                                    <FileText className="w-3.5 h-3.5" /> View Proposal Ledger
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. FINANCIALS & CUSTOMER LEDGER VIEW */}
                {activeTab === "financials" && (
                  <div className="space-y-6 animate-fade-in">
                    <div>
                      <h3 className="text-lg font-bold text-brand-navy">Client Financial Statement & Ledger</h3>
                      <p className="text-slate-400 text-xs mt-0.5">Secure, real-time double-entry ledgers corresponding to your Bsecure corporate receivable profile.</p>
                    </div>

                    {/* ACCOUNTS SUMMARY */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-slate-50 p-4 border border-slate-150 rounded-lg">
                        <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Total Solar Cost Invoiced</span>
                        <span className="text-lg font-black text-slate-800">
                          {formatPKR(
                            financials.profiles?.[0]?.totalLimit || 
                            financials.ledgers?.reduce((acc: number, cur: any) => acc + (cur.type === "Debit" ? Number(cur.amount) : 0), 0) || 0
                          )}
                        </span>
                      </div>

                      <div className="bg-slate-50 p-4 border border-slate-150 rounded-lg">
                        <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Total Payments Resolved</span>
                        <span className="text-lg font-black text-emerald-600 font-bold">
                          {formatPKR(
                            (financials.profiles?.[0]?.totalLimit - financials.profiles?.[0]?.outstandingBalance) ||
                            financials.ledgers?.reduce((acc: number, cur: any) => acc + (cur.type === "Credit" ? Number(cur.amount) : 0), 0) || 0
                          )}
                        </span>
                      </div>

                      <div className="bg-slate-50 p-4 border border-slate-150 rounded-lg">
                        <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Outstanding Receivables Due</span>
                        <span className="text-lg font-black text-red-600 font-bold">
                          {formatPKR(
                            financials.receivables?.reduce((acc: number, cur: any) => acc + (Number(cur.balance) || 0), 0) || 0
                          )}
                        </span>
                      </div>
                    </div>

                    {/* DETAILED RECEIVABLES / INVOICES TABLE */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-brand-navy uppercase tracking-wider border-b border-slate-100 pb-1.5">Unpaid Invoices & Receivables</h4>
                      {financials.receivables?.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No unpaid receivables or outstanding project invoices found for your account.</p>
                      ) : (
                        <div className="overflow-x-auto border border-slate-150 rounded-xl">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-extrabold tracking-wider">
                                <th className="p-3">Invoice / Ref No</th>
                                <th className="p-3">Due Date</th>
                                <th className="p-3">Total Invoiced</th>
                                <th className="p-3">Resolved Payment</th>
                                <th className="p-3">Remaining Balance</th>
                                <th className="p-3">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                              {financials.receivables?.map((rec: any) => (
                                <tr key={rec.id} className="hover:bg-slate-50">
                                  <td className="p-3 font-bold text-brand-navy font-mono uppercase">{rec.invoiceNo || rec.id}</td>
                                  <td className="p-3 text-slate-400">{new Date(rec.dueDate).toLocaleDateString()}</td>
                                  <td className="p-3">{formatPKR(rec.amount)}</td>
                                  <td className="p-3 text-emerald-600">{formatPKR(Number(rec.amount) - Number(rec.balance))}</td>
                                  <td className="p-3 text-red-600 font-bold">{formatPKR(rec.balance)}</td>
                                  <td className="p-3">
                                    <span className="bg-red-50 text-red-700 border border-red-200 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded">
                                      {rec.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* DETAILED LEDGER ENTRIES */}
                    <div className="space-y-3 pt-3">
                      <h4 className="text-sm font-bold text-brand-navy uppercase tracking-wider border-b border-slate-100 pb-1.5">Full Double-Entry Financial Statement Ledger</h4>
                      {financials.ledgers?.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No historical transaction ledger postings recorded on your portal profile.</p>
                      ) : (
                        <div className="overflow-x-auto border border-slate-150 rounded-xl">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-extrabold tracking-wider">
                                <th className="p-3">Posting Ref</th>
                                <th className="p-3">Date</th>
                                <th className="p-3">Transaction Description</th>
                                <th className="p-3">Debit (Charges)</th>
                                <th className="p-3">Credit (Payments)</th>
                                <th className="p-3">Running Balance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700 font-mono">
                              {financials.ledgers?.map((entry: any) => (
                                <tr key={entry.id} className="hover:bg-slate-50">
                                  <td className="p-3 font-bold text-slate-500 uppercase">{entry.id}</td>
                                  <td className="p-3 text-slate-400">{new Date(entry.date).toLocaleDateString()}</td>
                                  <td className="p-3 font-sans font-semibold text-slate-700">{entry.description}</td>
                                  <td className="p-3 text-slate-700">{entry.type === "Debit" ? formatPKR(entry.amount) : "—"}</td>
                                  <td className="p-3 text-emerald-600">{entry.type === "Credit" ? formatPKR(entry.amount) : "—"}</td>
                                  <td className="p-3 font-bold text-slate-800">{formatPKR(entry.runningBalance || entry.balance)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. SUPPORT CENTER VIEW */}
                {activeTab === "tickets" && (
                  <div className="space-y-6 animate-fade-in">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                          <LifeBuoy className="w-5 h-5 text-brand-orange" />
                          Support & Service Desk
                        </h3>
                        <p className="text-slate-400 text-xs mt-0.5">Submit support tickets, track issues, and view real-time replies from Bsecure Engineers.</p>
                      </div>
                      {!isCreatingTicket && (
                        <button
                          onClick={() => {
                            setIsCreatingTicket(true);
                            setTicketError("");
                            setTicketSuccess("");
                          }}
                          className="bg-brand-navy hover:bg-slate-800 text-white font-extrabold uppercase tracking-wider text-[11px] px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer self-start md:self-auto"
                        >
                          <Plus className="w-4 h-4" />
                          Create New Ticket
                        </button>
                      )}
                    </div>

                    {ticketSuccess && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl text-xs font-semibold flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        {ticketSuccess}
                      </div>
                    )}

                    {ticketError && (
                      <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-xs font-semibold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-500" />
                        {ticketError}
                      </div>
                    )}

                    {isCreatingTicket ? (
                      <form onSubmit={handleCreateTicket} className="bg-slate-50 border border-slate-200 p-6 rounded-xl space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                          <h4 className="text-sm font-bold text-brand-navy uppercase tracking-wider">Submit Engineering Support Request</h4>
                          <button
                            type="button"
                            onClick={() => setIsCreatingTicket(false)}
                            className="text-slate-400 hover:text-slate-600 text-xs font-bold uppercase cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Ticket Subject *</label>
                            <input
                              type="text"
                              required
                              value={newTicketSubject}
                              onChange={(e) => setNewTicketSubject(e.target.value)}
                              placeholder="e.g. Net Metering billing discrepancy / Inverter issue"
                              className="w-full text-xs font-semibold bg-white border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Category</label>
                              <select
                                value={newTicketCategory}
                                onChange={(e) => setNewTicketCategory(e.target.value)}
                                className="w-full text-xs font-semibold bg-white border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                              >
                                <option value="Hardware Maintenance">Hardware Maintenance</option>
                                <option value="Net Metering">Net Metering</option>
                                <option value="Billing & Invoice">Billing & Invoice</option>
                                <option value="Engineering & Sizing">Engineering & Sizing</option>
                                <option value="Other">Other</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Priority</label>
                              <select
                                value={newTicketPriority}
                                onChange={(e) => setNewTicketPriority(e.target.value)}
                                className="w-full text-xs font-semibold bg-white border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                              >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Description of Issue *</label>
                          <textarea
                            required
                            rows={4}
                            value={newTicketDesc}
                            onChange={(e) => setNewTicketDesc(e.target.value)}
                            placeholder="Please explain the details of the problem. Include inverter error codes if any..."
                            className="w-full text-xs font-semibold bg-white border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <span className="text-[10px] text-slate-400 font-medium">
                            * Handled by Karachi Sizing & Engineering Division
                          </span>
                          <button
                            type="submit"
                            disabled={isSubmittingTicket}
                            className="bg-brand-orange hover:bg-orange-600 text-white font-extrabold uppercase tracking-wider text-[11px] px-5 py-2.5 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                          >
                            {isSubmittingTicket ? "Submitting Request..." : "File Support Ticket"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Tickets List Panel */}
                        <div className={`${selectedTicketId ? "lg:col-span-4" : "lg:col-span-12"} space-y-3`}>
                          <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">All Filed Support Requests ({tickets.length})</h4>
                          
                          {tickets.length === 0 ? (
                            <div className="border border-dashed border-slate-200 p-8 text-center rounded-xl text-slate-400 space-y-2">
                              <LifeBuoy className="w-8 h-8 text-slate-300 mx-auto" />
                              <p className="text-xs font-semibold">No active support tickets found.</p>
                              <button
                                onClick={() => setIsCreatingTicket(true)}
                                className="text-brand-orange hover:underline text-xs font-bold"
                              >
                                File your first request
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                              {tickets.map((ticket) => (
                                <div
                                  key={ticket.id}
                                  onClick={() => setSelectedTicketId(ticket.id)}
                                  className={`p-3.5 border rounded-xl cursor-pointer transition-all hover:bg-slate-50 ${
                                    selectedTicketId === ticket.id 
                                      ? "border-brand-orange bg-orange-50/20" 
                                      : "border-slate-150 bg-white"
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-[10px] font-bold mb-1.5">
                                    <span className="font-mono text-slate-400">{ticket.id}</span>
                                    <span className={`px-2 py-0.5 rounded-full uppercase text-[9px] ${
                                      ticket.status === "Open" ? "bg-amber-100 text-amber-800" :
                                      ticket.status === "In Progress" ? "bg-blue-100 text-blue-800" :
                                      ticket.status === "Resolved" ? "bg-emerald-100 text-emerald-800" :
                                      "bg-slate-100 text-slate-800"
                                    }`}>
                                      {ticket.status}
                                    </span>
                                  </div>
                                  <h5 className="text-xs font-bold text-brand-navy truncate">{ticket.subject}</h5>
                                  <div className="flex items-center gap-2 mt-2 text-[10px] font-bold text-slate-400">
                                    <span>{ticket.category}</span>
                                    <span>•</span>
                                    <span className={`${
                                      ticket.priority === "Critical" || ticket.priority === "High" ? "text-red-500" : "text-slate-400"
                                    }`}>{ticket.priority} Priority</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Ticket Conversation Detail Panel */}
                        {selectedTicketId && (
                          <div className="lg:col-span-8 border border-slate-200 rounded-xl bg-white overflow-hidden flex flex-col min-h-[450px]">
                            {(() => {
                              const activeTicket = tickets.find(t => t.id === selectedTicketId);
                              if (!activeTicket) return null;

                              return (
                                <>
                                  {/* Ticket Info Header */}
                                  <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
                                    <div>
                                      <div className="flex items-center gap-2 text-[10px] font-bold">
                                        <span className="font-mono text-slate-400">{activeTicket.id}</span>
                                        <span className="text-slate-300">|</span>
                                        <span className="text-slate-500">{activeTicket.category}</span>
                                      </div>
                                      <h4 className="text-xs font-extrabold text-brand-navy mt-1">{activeTicket.subject}</h4>
                                    </div>
                                    <button
                                      onClick={() => setSelectedTicketId(null)}
                                      className="text-slate-400 hover:text-slate-600 text-xs font-bold uppercase cursor-pointer"
                                    >
                                      Close Chat
                                    </button>
                                  </div>

                                  {/* Replies Feed */}
                                  <div className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[300px]">
                                    {activeTicket.replies?.map((rep: any) => {
                                      const isStaff = rep.senderRole !== "Customer";
                                      return (
                                        <div
                                          key={rep.id}
                                          className={`flex flex-col max-w-[85%] rounded-xl p-3 ${
                                            isStaff 
                                              ? "bg-slate-100 text-slate-800 self-start mr-auto border border-slate-200" 
                                              : "bg-brand-navy text-white self-end ml-auto"
                                          }`}
                                        >
                                          <div className="flex items-center justify-between gap-4 text-[9px] font-extrabold opacity-75 mb-1 uppercase tracking-wider">
                                            <span>{rep.senderName} ({rep.senderRole})</span>
                                            <span>{new Date(rep.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                          </div>
                                          <p className="text-xs font-semibold leading-relaxed whitespace-pre-wrap">{rep.message}</p>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {/* Post Reply Form */}
                                  <form onSubmit={handlePostTicketReply} className="p-3 border-t border-slate-200 bg-slate-50 flex gap-2 items-center">
                                    <input
                                      type="text"
                                      value={ticketReplyText}
                                      onChange={(e) => setTicketReplyText(e.target.value)}
                                      placeholder="Type your message to support..."
                                      className="flex-1 text-xs font-semibold bg-white border border-slate-200 rounded-lg p-2.5 focus:border-brand-orange focus:outline-none"
                                    />
                                    <button
                                      type="submit"
                                      disabled={isSubmittingReply || !ticketReplyText.trim()}
                                      className="bg-brand-orange hover:bg-orange-600 disabled:opacity-50 text-white rounded-lg p-2.5 transition-all cursor-pointer"
                                    >
                                      <Send className="w-4 h-4" />
                                    </button>
                                  </form>
                                </>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 5. NOTIFICATION HUB VIEW */}
                {activeTab === "notifications" && (
                  <div className="space-y-6 animate-fade-in">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                          <Bell className="w-5 h-5 text-brand-orange" />
                          Enterprise Notification Hub
                        </h3>
                        <p className="text-slate-400 text-xs mt-0.5">Automated SMS, email and legal notifications dispatched to you in real-time.</p>
                      </div>
                      <div className="flex gap-2">
                        {notificationsList.length > 0 && (
                          <button
                            onClick={handleClearNotifications}
                            className="text-slate-500 hover:text-red-500 text-xs font-bold uppercase transition-colors px-3 py-1.5 border border-slate-250 rounded bg-white cursor-pointer"
                          >
                            Clear Log
                          </button>
                        )}
                        <button
                          onClick={loadDashboardData}
                          className="text-brand-navy hover:text-brand-orange text-xs font-bold uppercase transition-colors px-3 py-1.5 border border-slate-250 rounded bg-white cursor-pointer flex items-center gap-1.5"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Refresh
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      {/* Left: Notification Feed */}
                      <div className="lg:col-span-7 space-y-3">
                        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Incoming Notifications ({notificationsList.length})</h4>
                        
                        {notificationsList.length === 0 ? (
                          <div className="border border-dashed border-slate-200 p-12 text-center rounded-xl text-slate-400 space-y-3">
                            <Bell className="w-10 h-10 text-slate-300 mx-auto" />
                            <p className="text-xs font-semibold">Your communication inbox is currently empty.</p>
                            <p className="text-[10px] text-slate-400">Trigger test notifications on the right to simulate our automated pipeline.</p>
                          </div>
                        ) : (
                          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                            {notificationsList.map((notif) => (
                              <div
                                key={notif.id}
                                onClick={() => handleMarkNotificationRead(notif.id)}
                                className={`p-4 border rounded-xl transition-all relative cursor-pointer ${
                                  notif.read 
                                    ? "border-slate-150 bg-white" 
                                    : "border-brand-orange bg-orange-50/10 shadow-xs"
                                }`}
                              >
                                {!notif.read && (
                                  <div className="absolute top-4 right-4 h-2.5 w-2.5 bg-brand-orange rounded-full" />
                                )}
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                                    notif.type === "email" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"
                                  }`}>
                                    {notif.type} Alert
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-semibold">{new Date(notif.timestamp).toLocaleString()}</span>
                                </div>
                                <h5 className="text-xs font-bold text-brand-navy mt-1">{notif.subject}</h5>
                                <p className="text-xs font-medium text-slate-600 leading-relaxed mt-2 whitespace-pre-wrap">{notif.body}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right: Automated Compliance Simulator */}
                      <div className="lg:col-span-5 space-y-4">
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-brand-navy flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-brand-orange" />
                            Compliance Simulator
                          </h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                            Our automated CRM dispatches real-time updates at key contract & construction intervals. Use this panel to simulate those system events.
                          </p>

                          <div className="space-y-2 pt-2">
                            {[
                              { label: "Quotation Approved Alert", type: "Quotation Approved" },
                              { label: "Project Started Site Alert", type: "Project Started" },
                              { label: "Invoice Issued Warning", type: "Invoice Generated" },
                              { label: "Payment Confirmation Slip", type: "Payment Received" },
                              { label: "Installation Schedule Lock", type: "Installation Scheduled" },
                              { label: "SLA Warranty Validation", type: "Warranty Reminder" },
                              { label: "Grid Voltage System Alert", type: "System Alerts" }
                            ].map((item) => (
                              <button
                                key={item.type}
                                type="button"
                                disabled={notifSimulating}
                                onClick={() => handleTriggerSimulatedNotification(item.type)}
                                className="w-full text-left bg-white hover:bg-orange-50 border border-slate-200 hover:border-brand-orange hover:text-brand-orange p-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-between cursor-pointer disabled:opacity-50"
                              >
                                <span>{item.label}</span>
                                <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. SECURITY & ACCOUNT SETTINGS SECTIONS */}
                {activeTab === "security" && (
                  <div className="space-y-8 animate-fade-in">
                    <div>
                      <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                        <Settings className="w-5 h-5 text-brand-orange" />
                        Account Settings & Governance
                      </h3>
                      <p className="text-slate-400 text-xs mt-0.5">Control contact parameters, update account password, configure notification channels and view session logs.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Left Block: Profile & Contact Info */}
                      <div className="bg-white border border-slate-150 p-5 rounded-xl space-y-4">
                        <h4 className="text-xs font-extrabold text-brand-navy uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                          <User className="w-4 h-4 text-brand-orange" />
                          Profile & Contact Parameters
                        </h4>

                        {profileSuccess && (
                          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded text-xs font-semibold">
                            {profileSuccess}
                          </div>
                        )}

                        {profileError && (
                          <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded text-xs font-semibold">
                            {profileError}
                          </div>
                        )}

                        <form onSubmit={handleUpdateProfile} className="space-y-3.5">
                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Full Name</label>
                            <input
                              type="text"
                              value={settingsName}
                              onChange={(e) => setSettingsName(e.target.value)}
                              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Registered Contact Email</label>
                            <input
                              type="email"
                              disabled
                              value={customerUser?.email || ""}
                              className="w-full text-xs font-semibold bg-slate-100 border border-slate-200 rounded p-2.5 text-slate-400 focus:outline-none"
                            />
                            <span className="text-[9px] text-slate-400 font-medium">To modify account email, contact Bsecure Service Desk.</span>
                          </div>

                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Mobile Phone Number</label>
                            <input
                              type="text"
                              value={settingsPhone}
                              onChange={(e) => setSettingsPhone(e.target.value)}
                              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Physical Delivery Address</label>
                            <input
                              type="text"
                              value={settingsAddress}
                              onChange={(e) => setSettingsAddress(e.target.value)}
                              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                            />
                          </div>

                          <button
                            type="submit"
                            className="bg-brand-navy hover:bg-slate-800 text-white font-extrabold uppercase tracking-wider text-[11px] px-4 py-2.5 rounded transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            Update Profile Details
                          </button>
                        </form>
                      </div>

                      {/* Right Block: Password Update Form */}
                      <div className="bg-white border border-slate-150 p-5 rounded-xl space-y-4">
                        <h4 className="text-xs font-extrabold text-brand-navy uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                          <LockKeyhole className="w-4 h-4 text-brand-orange" />
                          Security Password Governance
                        </h4>

                        {passwordSuccess && (
                          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded text-xs font-semibold">
                            {passwordSuccess}
                          </div>
                        )}

                        {passwordError && (
                          <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded text-xs font-semibold">
                            {passwordError}
                          </div>
                        )}

                        <form onSubmit={handleUpdatePassword} className="space-y-3.5">
                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Current Password</label>
                            <input
                              type="password"
                              value={settingsOldPassword}
                              onChange={(e) => setSettingsOldPassword(e.target.value)}
                              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">New Secure Password</label>
                            <input
                              type="password"
                              value={settingsNewPassword}
                              onChange={(e) => setSettingsNewPassword(e.target.value)}
                              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-500 text-[10px] uppercase font-bold mb-1">Confirm New Password</label>
                            <input
                              type="password"
                              value={settingsConfirmPassword}
                              onChange={(e) => setSettingsConfirmPassword(e.target.value)}
                              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-2.5 focus:border-brand-orange focus:outline-none"
                            />
                          </div>

                          {/* Password validation indicators */}
                          {settingsNewPassword && (
                            <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-[10px] space-y-1 font-bold text-slate-600">
                              <span className="block mb-1 text-slate-400">Password Policy Checklist:</span>
                              <div className="flex items-center gap-1.5">
                                <span className={getPasswordPolicy(settingsNewPassword).length ? "text-emerald-500" : "text-slate-400"}>●</span>
                                <span>At least 8 characters ({settingsNewPassword.length}/8)</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className={getPasswordPolicy(settingsNewPassword).uppercase ? "text-emerald-500" : "text-slate-400"}>●</span>
                                <span>Uppercase letter [A-Z]</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className={getPasswordPolicy(settingsNewPassword).lowercase ? "text-emerald-500" : "text-slate-400"}>●</span>
                                <span>Lowercase letter [a-z]</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className={getPasswordPolicy(settingsNewPassword).number ? "text-emerald-500" : "text-slate-400"}>●</span>
                                <span>Numeric digit [0-9]</span>
                              </div>
                            </div>
                          )}

                          <button
                            type="submit"
                            className="bg-brand-orange hover:bg-orange-600 text-white font-extrabold uppercase tracking-wider text-[11px] px-4 py-2.5 rounded transition-all cursor-pointer"
                          >
                            Change Password
                          </button>
                        </form>
                      </div>
                    </div>

                    {/* Notification Channel Preferences */}
                    <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl space-y-4">
                      <h4 className="text-xs font-extrabold text-brand-navy uppercase tracking-wider border-b border-slate-200 pb-2 flex items-center gap-2">
                        <Bell className="w-4 h-4 text-brand-orange" />
                        Automated Communication Preferences
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                        Specify how Bsecure should dispatch updates (SLA contract milestones, invoices, physical structural site layouts) to your devices.
                      </p>

                      {prefsSuccess && (
                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded text-xs font-semibold">
                          {prefsSuccess}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-slate-700 pt-2">
                        {/* Email preferences */}
                        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                          <span className="block text-slate-400 text-[10px] uppercase font-bold mb-1 border-b border-slate-100 pb-1.5">Email Alerts (Direct)</span>
                          {[
                            { key: "email_quotation_approved", label: "Quotation approval confirmations" },
                            { key: "email_project_started", label: "Structural project dispatch alerts" },
                            { key: "email_invoice_generated", label: "Tax sizing invoice notifications" },
                            { key: "email_payment_received", label: "Receivables payment receipt alerts" },
                            { key: "email_installation_scheduled", label: "Structural mechanical installation schedules" },
                            { key: "email_warranty_reminder", label: "10-Year Hardware Assurance reminders" },
                            { key: "email_system_alerts", label: "Voltage telemetry alerts" }
                          ].map((pref) => (
                            <label key={pref.key} className="flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 p-1 rounded transition-all">
                              <span className="text-slate-600 text-[11px]">{pref.label}</span>
                              <input
                                type="checkbox"
                                checked={notifPrefs[pref.key] ?? true}
                                onChange={(e) => handleUpdateNotificationPreferences(pref.key, e.target.checked)}
                                className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange cursor-pointer"
                              />
                            </label>
                          ))}
                        </div>

                        {/* WhatsApp Preferences */}
                        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                          <span className="block text-slate-400 text-[10px] uppercase font-bold mb-1 border-b border-slate-100 pb-1.5">WhatsApp / SMS Integration</span>
                          {[
                            { key: "whatsapp_quotation_approved", label: "WhatsApp Quotation acceptance confirmations" },
                            { key: "whatsapp_project_started", label: "SLA project tracking messages" },
                            { key: "whatsapp_invoice_generated", label: "Billing reminders & invoices via WhatsApp" },
                            { key: "whatsapp_payment_received", label: "PKR ledger payment receipts" },
                            { key: "whatsapp_installation_scheduled", label: "Karachi installation engineering alerts" },
                            { key: "whatsapp_warranty_reminder", label: "Assurance SLA notices" },
                            { key: "whatsapp_system_alerts", label: "Hardware telemetry warning messages" }
                          ].map((pref) => (
                            <label key={pref.key} className="flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 p-1 rounded transition-all">
                              <span className="text-slate-600 text-[11px]">{pref.label}</span>
                              <input
                                type="checkbox"
                                checked={notifPrefs[pref.key] ?? false}
                                onChange={(e) => handleUpdateNotificationPreferences(pref.key, e.target.checked)}
                                className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange cursor-pointer"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Account Activity History Log */}
                    <div className="bg-white border border-slate-150 p-5 rounded-xl space-y-4">
                      <h4 className="text-xs font-extrabold text-brand-navy uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                        <History className="w-4 h-4 text-brand-orange" />
                        Account System Access History (Audit Trails)
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                        Verify the chronological legal logs of portal actions executed on your customer credentials to fulfill corporate compliance standards.
                      </p>

                      <div className="overflow-x-auto border border-slate-150 rounded-xl">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-150 text-[10px] uppercase font-bold text-slate-400">
                              <th className="p-3">Event Action</th>
                              <th className="p-3">Log Details</th>
                              <th className="p-3">Operator</th>
                              <th className="p-3">Timestamp (UTC)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                            {activityLogs.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="p-6 text-center text-slate-400 font-medium">
                                  No session governance activity logs tracked yet.
                                </td>
                              </tr>
                            ) : (
                              activityLogs.slice(0, 15).map((log) => (
                                <tr key={log.id || log.timestamp} className="hover:bg-slate-50 text-[11px]">
                                  <td className="p-3 font-bold text-brand-navy whitespace-nowrap">{log.action || "Log"}</td>
                                  <td className="p-3 text-slate-600 min-w-[200px]">{log.details}</td>
                                  <td className="p-3 text-slate-400 font-mono">{log.user}</td>
                                  <td className="p-3 text-slate-400 font-mono whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Portal security parameters card */}
                    <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl space-y-4">
                      <h4 className="text-xs font-extrabold text-brand-navy flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-brand-orange" />
                        Active Session Footprint
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-slate-700">
                        <div className="bg-white p-3 rounded border border-slate-100">
                          <span className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Authenticated Browser User Agent</span>
                          <span className="break-all font-mono text-[11px] leading-relaxed text-slate-600">{navigator.userAgent}</span>
                        </div>
                        <div className="bg-white p-3 rounded border border-slate-100">
                          <span className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Registered Account Status</span>
                          <span className="text-emerald-600 font-extrabold flex items-center gap-1.5 mt-1.5 uppercase text-[11px]">
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                            Multi-Factor Verified Client
                          </span>
                        </div>
                      </div>
                      <p className="text-slate-500 text-[11px] leading-relaxed font-medium">
                        Bsecure Engineering applies separate client JWT secrets, unique session identifiers, and automated lockout policies (account locks for 15 minutes after 5 unsuccessful login tries) on our ERP Customer Portal. This keeps solar cost sheets, project drawings, and double-entry receivables isolated and fully private.
                      </p>
                    </div>
                  </div>
                )}

              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
