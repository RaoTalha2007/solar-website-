import React, { useState, useEffect } from "react";
import { 
  ShieldCheck, Trash, UserX, UserCheck, UserPlus, Check, 
  Users, Clock, Laptop, Eye, Smartphone, RefreshCw, Trash2, 
  ShieldAlert, Mail, MessageSquare, AlertCircle, CheckCircle, Info
} from "lucide-react";

interface Operator {
  id: string;
  username: string;
  email: string;
  role: string;
  suspended: boolean;
  emailVerified: boolean;
  created_at: string;
}

interface AccessRequest {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  role: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected" | "More Info Required";
  adminNotes: string;
  setupToken: string | null;
  setupExpires: string | null;
  created_at: string;
}

interface UserSession {
  id: string;
  userId: string;
  username: string;
  role: string;
  device: string;
  ip: string;
  created_at: string;
  last_active: string;
}

interface SimulatedNotif {
  id: string;
  type: "email" | "whatsapp";
  recipient: string;
  subject: string;
  body: string;
  timestamp: string;
  read: boolean;
}

export default function AdminUsers() {
  const [subTab, setSubTab] = useState<"operators" | "requests" | "sessions" | "notifications" | "settings">("operators");
  const [operators, setOperators] = useState<Operator[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [notifications, setNotifications] = useState<SimulatedNotif[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Settings States
  const [settingsOldPassword, setSettingsOldPassword] = useState("");
  const [settingsNewPassword, setSettingsNewPassword] = useState("");
  const [settingsConfirmPassword, setSettingsConfirmPassword] = useState("");
  const [settingsEmail, setSettingsEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    const cached = localStorage.getItem("bsec_current_user");
    return cached ? JSON.parse(cached).email : "";
  });
  const [settings2FA, setSettings2FA] = useState(() => {
    if (typeof window === "undefined") return false;
    const cached = localStorage.getItem("bsec_current_user");
    return cached ? !!JSON.parse(cached).twoFactorEnabled : false;
  });

  // Operator Creation Form
  const [isAddingOperator, setIsAddingOperator] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("Sales Executive");

  // Approval Form state
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);
  const [approvalRole, setApprovalRole] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  const roles = [
    "Owner",
    "Administrator",
    "Manager",
    "Sales Executive",
    "Content Editor",
    "Support Staff",
    "Warehouse",
    "Accounts"
  ];

  // Helper to fetch authorization header
  const getAuthHeaders = () => {
    return {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${localStorage.getItem("bsec_token")}`
    };
  };

  // Synchronize states
  const fetchAllData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const headers = getAuthHeaders();
      
      // Fetch operators
      const opsRes = await fetch("/api/admin/users", { headers });
      if (opsRes.ok) {
        const opsData = await opsRes.json();
        setOperators(opsData);
      } else {
        throw new Error("Unable to retrieve operator list.");
      }

      // Fetch requests
      const reqsRes = await fetch("/api/auth/access-requests", { headers });
      if (reqsRes.ok) {
        const reqsData = await reqsRes.json();
        setRequests(reqsData);
      }

      // Fetch active sessions
      const sessRes = await fetch("/api/auth/sessions", { headers });
      if (sessRes.ok) {
        const sessData = await sessRes.json();
        setSessions(sessData);
      }

      // Fetch simulated notifications
      const notifsRes = await fetch("/api/auth/notifications", { headers });
      if (notifsRes.ok) {
        const notifsData = await notifsRes.json();
        setNotifications(notifsData);
      }
    } catch (err: any) {
      setError(err.message || "Failed to synchronize operational registries with the security backend.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [subTab]);

  // Operator CRUD Handlers
  const handleCreateOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          username: newUsername,
          email: newEmail,
          role: newRole,
          password: newPassword
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to deploy operator.");

      setSuccess(`Operator '${newUsername}' deployed successfully.`);
      setIsAddingOperator(false);
      setNewUsername("");
      setNewEmail("");
      setNewPassword("");
      fetchAllData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = async (id: string, targetRole: string) => {
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/admin/users/${id}/role`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ role: targetRole })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSuccess("Operator hierarchy role updated successfully.");
      fetchAllData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleSuspend = async (id: string, currentlySuspended: boolean) => {
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/admin/users/${id}/suspend`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ suspended: !currentlySuspended })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSuccess(`Operator console access ${!currentlySuspended ? "suspended" : "reactivated"} successfully.`);
      fetchAllData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteOperator = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this operator account?")) return;
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSuccess("Operator account purged successfully.");
      fetchAllData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Request Access Review Handlers
  const handleProcessRequest = async (reqId: string, action: "Approve" | "Reject" | "RequestInfo") => {
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/auth/access-requests/${reqId}/action`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          action,
          assignedRole: approvalRole,
          adminNotes
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSuccess(`Access request successfully processed as: ${action}`);
      setSelectedReqId(null);
      setAdminNotes("");
      fetchAllData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Remote Session Destruction Handler
  const handleTerminateSession = async (sessId: string) => {
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/auth/sessions/${sessId}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSuccess("Session terminated remotely. User token has been invalidated.");
      fetchAllData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Settings Handlers
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (settingsNewPassword !== settingsConfirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          oldPassword: settingsOldPassword,
          newPassword: settingsNewPassword
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to change password.");
      setSuccess("Password successfully changed.");
      setSettingsOldPassword("");
      setSettingsNewPassword("");
      setSettingsConfirmPassword("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateEmailSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      setIsLoading(true);
      const res = await fetch("/api/auth/update-email", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ email: settingsEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update email.");
      
      // Update local storage current user
      const cached = localStorage.getItem("bsec_current_user");
      if (cached) {
        const parsed = JSON.parse(cached);
        parsed.email = settingsEmail;
        localStorage.setItem("bsec_current_user", JSON.stringify(parsed));
      }
      setSuccess("Corporate email successfully updated.");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle2FASetting = async (enabled: boolean) => {
    setError("");
    setSuccess("");
    try {
      setIsLoading(true);
      const res = await fetch("/api/auth/toggle-2fa", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ enabled })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to toggle 2FA.");
      
      setSettings2FA(enabled);
      // Update local storage current user
      const cached = localStorage.getItem("bsec_current_user");
      if (cached) {
        const parsed = JSON.parse(cached);
        parsed.twoFactorEnabled = enabled;
        localStorage.setItem("bsec_current_user", JSON.stringify(parsed));
      }
      setSuccess(`Two-factor authentication successfully ${enabled ? "enabled" : "disabled"}.`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogoutOtherDevices = async () => {
    setError("");
    setSuccess("");
    try {
      setIsLoading(true);
      const res = await fetch("/api/auth/logout-other-devices", {
        method: "POST",
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to clear other sessions.");
      setSuccess(`Successfully terminated ${data.terminatedCount} other active operator sessions.`);
      fetchAllData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogoutAllDevicesSetting = async () => {
    if (!confirm("Are you sure you want to log out of all sessions across all devices? You will be signed out immediately.")) return;
    setError("");
    setSuccess("");
    try {
      setIsLoading(true);
      const res = await fetch("/api/auth/logout-all-devices", {
        method: "POST",
        headers: getAuthHeaders()
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to revoke all sessions.");
      }
      localStorage.removeItem("bsec_token");
      localStorage.removeItem("bsec_current_user");
      window.dispatchEvent(new Event("bsec_auth_expired"));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Notifications Clearing Handler
  const handleClearNotifications = async () => {
    try {
      await fetch("/api/auth/notifications/clear", {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      setNotifications([]);
      setSuccess("Simulated notification registries cleared.");
    } catch (err: any) {
      setError("Failed to clear notifications.");
    }
  };

  // Device type parsing helper
  const getDeviceIcon = (ua: string) => {
    const low = ua.toLowerCase();
    if (low.includes("mobi") || low.includes("android") || low.includes("iphone")) {
      return <Smartphone className="w-4 h-4 text-emerald-500" />;
    }
    return <Laptop className="w-4 h-4 text-brand-orange" />;
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-orange" />
            Zero-Trust Operator SecOps & Access Console
          </h2>
          <p className="text-xs text-slate-500">
            Enforce role-based access controls, review credentials requests, audit active sessions, and check simulated verification dispatches.
          </p>
        </div>

        <button 
          onClick={fetchAllData}
          className="p-2 border border-slate-200 hover:bg-slate-50 rounded text-slate-500 hover:text-slate-900 transition-all flex items-center gap-1.5 text-xs font-bold"
          title="Force Sync Databases"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} /> Sync Registry
        </button>
      </div>

      {/* Sub tabs navigation */}
      <div className="flex border-b border-slate-200 text-xs font-bold uppercase tracking-wider overflow-x-auto gap-2">
        <button
          onClick={() => { setSubTab("operators"); setError(""); setSuccess(""); }}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${
            subTab === "operators" 
              ? "border-brand-orange text-brand-orange font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="w-4 h-4" /> Active Operators ({operators.length})
        </button>

        <button
          onClick={() => { setSubTab("requests"); setError(""); setSuccess(""); }}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${
            subTab === "requests" 
              ? "border-brand-orange text-brand-orange font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Clock className="w-4 h-4" /> 
          Access Requests
          {requests.filter(r => r.status === "Pending").length > 0 && (
            <span className="bg-rose-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black animate-pulse">
              {requests.filter(r => r.status === "Pending").length}
            </span>
          )}
        </button>

        <button
          onClick={() => { setSubTab("sessions"); setError(""); setSuccess(""); }}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${
            subTab === "sessions" 
              ? "border-brand-orange text-brand-orange font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Laptop className="w-4 h-4" /> Active Sessions ({sessions.length})
        </button>

        <button
          onClick={() => { setSubTab("notifications"); setError(""); setSuccess(""); }}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${
            subTab === "notifications" 
              ? "border-brand-orange text-brand-orange font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Mail className="w-4 h-4" /> 
          Notifications Simulator Hub
          {notifications.length > 0 && (
            <span className="bg-brand-orange text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">
              {notifications.length}
            </span>
          )}
        </button>

        <button
          onClick={() => { setSubTab("settings"); setError(""); setSuccess(""); }}
          className={`py-3 px-4 border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${
            subTab === "settings" 
              ? "border-brand-orange text-brand-orange font-black" 
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> My Profile & Security
        </button>
      </div>

      {/* Operation responses feedback */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded flex items-start gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded flex items-start gap-2 font-medium">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* TAB: OPERATORS LIST */}
      {subTab === "operators" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2">
            <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">SECURE AUTHORIZED OPERATOR REGISTRY</span>
            {!isAddingOperator && (
              <button
                onClick={() => setIsAddingOperator(true)}
                className="px-3 py-1.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase rounded flex items-center gap-1 shadow"
              >
                <UserPlus className="w-3.5 h-3.5 text-brand-orange" /> Provision Operator
              </button>
            )}
          </div>

          {isAddingOperator && (
            <form onSubmit={handleCreateOperator} className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <h3 className="text-xs font-bold uppercase text-brand-navy font-mono">Provision New Operator</h3>
                <button
                  type="button"
                  onClick={() => setIsAddingOperator(false)}
                  className="text-xs font-bold text-slate-400 hover:text-rose-500 uppercase font-mono"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. areeba_admin"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full bg-white px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Corporate Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="areeba@bsecure.com.pk"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full bg-white px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Privilege Role *</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full bg-white px-3 py-2 border border-slate-300 rounded"
                  >
                    {roles.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-bold uppercase text-slate-500 mb-1">Initial Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-white px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded flex items-center gap-1.5 shadow"
              >
                <Check className="w-4 h-4" /> Deploy Operator Privilege
              </button>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[9px] font-mono font-bold uppercase text-slate-500 border-b border-slate-200">
                  <th className="p-3.5">Operator</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Assigned Role</th>
                  <th className="p-3.5">Terminal Status</th>
                  <th className="p-3.5">Compliance Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {operators.map((op) => (
                  <tr key={op.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3.5">
                      <div className="font-bold text-brand-navy uppercase">{op.username}</div>
                      <div className="text-[9px] text-slate-400 font-mono">ID: {op.id}</div>
                    </td>
                    <td className="p-3.5 font-mono">{op.email}</td>
                    <td className="p-3.5">
                      <select
                        value={op.role}
                        disabled={op.role === "Owner"}
                        onChange={(e) => handleRoleChange(op.id, e.target.value)}
                        className="p-1 border border-slate-200 bg-white rounded text-[10px] text-slate-600 disabled:opacity-50"
                      >
                        {roles.map(r => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                        op.suspended 
                          ? "bg-rose-100 text-rose-800" 
                          : "bg-emerald-100 text-emerald-800"
                      }`}>
                        {op.suspended ? "Access Suspended" : "Access Active"}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleSuspend(op.id, op.suspended)}
                          disabled={op.role === "Owner"}
                          className={`px-2 py-1 text-[9px] font-bold uppercase rounded transition-colors disabled:opacity-30 ${
                            op.suspended 
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100" 
                              : "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100"
                          }`}
                          title={op.suspended ? "Unsuspend" : "Suspend Operator"}
                        >
                          {op.suspended ? "Unsuspend" : "Suspend"}
                        </button>

                        <button
                          onClick={() => handleDeleteOperator(op.id)}
                          disabled={op.role === "Owner"}
                          className="p-1 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 rounded hover:bg-rose-50 disabled:opacity-30"
                          title="Purge Account"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: ACCESS REQUESTS */}
      {subTab === "requests" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2">
            <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">EMPLOYEE ACCESS REQUEST WORKFLOW</span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[9px] font-mono font-bold uppercase text-slate-500 border-b border-slate-200">
                  <th className="p-3.5">Applicant details</th>
                  <th className="p-3.5">Desired Role</th>
                  <th className="p-3.5">Justification Statement</th>
                  <th className="p-3.5">Workflow Status</th>
                  <th className="p-3.5 text-right font-mono">SecOps Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 font-medium">
                      No operator access requests are currently registered on this console.
                    </td>
                  </tr>
                ) : (
                  requests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3.5 space-y-0.5">
                        <div className="font-bold text-brand-navy uppercase">{req.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">@{req.username} • {req.phone}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{req.email}</div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-700 uppercase tracking-wide bg-slate-100 px-2 py-1 rounded text-[10px]">
                          {req.role}
                        </span>
                      </td>
                      <td className="p-3.5 max-w-xs">
                        <p className="text-slate-600 line-clamp-3 leading-relaxed italic">"{req.reason}"</p>
                        {req.adminNotes && (
                          <div className="text-[10px] bg-slate-50 border border-slate-100 p-1.5 rounded mt-2.5">
                            <span className="font-bold uppercase text-slate-500 block text-[9px]">SecOps Notes:</span>
                            <span className="text-slate-600 italic">"{req.adminNotes}"</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                          req.status === "Pending" 
                            ? "bg-amber-100 text-amber-800 animate-pulse" 
                            : req.status === "Approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : req.status === "Rejected"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-sky-100 text-sky-800"
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {req.status === "Pending" || req.status === "More Info Required" ? (
                          <div className="space-y-2 inline-block">
                            {selectedReqId === req.id ? (
                              <div className="bg-slate-50 border p-3 rounded text-left space-y-3 w-64 shadow-lg animate-fadeIn">
                                <span className="font-bold text-[10px] uppercase text-brand-navy block">Process Approval Details</span>
                                
                                <div>
                                  <label className="block text-[8px] font-bold text-slate-500 uppercase mb-1">Confirm Privilege Role</label>
                                  <select
                                    value={approvalRole}
                                    onChange={(e) => setApprovalRole(e.target.value)}
                                    className="w-full p-1 bg-white border rounded text-[11px]"
                                  >
                                    {roles.map(r => (
                                      <option key={r} value={r}>{r}</option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[8px] font-bold text-slate-500 uppercase mb-1">Administrator Notes / Feedback</label>
                                  <textarea
                                    value={adminNotes}
                                    onChange={(e) => setAdminNotes(e.target.value)}
                                    placeholder="Enter authorization notes or requested details"
                                    className="w-full p-1 border rounded text-[11px] resize-none h-12"
                                  />
                                </div>

                                <div className="flex justify-between items-center pt-2 gap-1.5">
                                  <button
                                    onClick={() => handleProcessRequest(req.id, "Approve")}
                                    className="flex-1 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] uppercase rounded"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleProcessRequest(req.id, "Reject")}
                                    className="flex-1 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[9px] uppercase rounded"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    onClick={() => handleProcessRequest(req.id, "RequestInfo")}
                                    className="flex-1 py-1 bg-sky-600 hover:bg-sky-700 text-white font-bold text-[9px] uppercase rounded"
                                  >
                                    Req Info
                                  </button>
                                </div>
                                <button
                                  onClick={() => setSelectedReqId(null)}
                                  className="text-[9px] text-center text-slate-400 hover:text-slate-800 block w-full mt-2 uppercase font-bold"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedReqId(req.id);
                                  setApprovalRole(req.role);
                                }}
                                className="px-3 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase rounded shadow"
                              >
                                Review Request
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: ACTIVE SESSIONS */}
      {subTab === "sessions" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2">
            <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">ACTIVE CONSOLE SESSION TRACKER</span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[9px] font-mono font-bold uppercase text-slate-500 border-b border-slate-200">
                  <th className="p-3.5">Authenticated Operator</th>
                  <th className="p-3.5">Device Agent</th>
                  <th className="p-3.5">Client IP address</th>
                  <th className="p-3.5">Established timestamp</th>
                  <th className="p-3.5 text-right font-mono">SecOps action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 font-medium">
                      No active sessions detected on the security gateway.
                    </td>
                  </tr>
                ) : (
                  sessions.map((sess) => (
                    <tr key={sess.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3.5 space-y-0.5">
                        <div className="font-bold text-brand-navy uppercase flex items-center gap-1.5">
                          {sess.username}
                          {sess.username === "owner" && (
                            <span className="bg-brand-orange text-white text-[8px] px-1 font-bold rounded">YOU</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">ROLE: {sess.role}</div>
                        <div className="text-[9px] text-slate-300 font-mono">ID: {sess.id}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          {getDeviceIcon(sess.device)}
                          <span className="text-slate-600 line-clamp-1 max-w-[200px]" title={sess.device}>
                            {sess.device}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-slate-500">{sess.ip}</td>
                      <td className="p-3.5 text-slate-500">
                        <div className="font-mono">{new Date(sess.created_at).toLocaleTimeString("en-PK")}</div>
                        <div className="text-[9px] text-slate-400 font-mono">{new Date(sess.created_at).toLocaleDateString("en-PK")}</div>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => handleTerminateSession(sess.id)}
                          className="px-2.5 py-1.5 border border-rose-200 hover:bg-rose-50 text-rose-600 hover:text-rose-700 text-[10px] font-bold uppercase rounded transition-colors"
                        >
                          Terminate Remotely
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: NOTIFICATIONS HUB */}
      {subTab === "notifications" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b pb-2">
            <div>
              <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">SIMULATED COMMUNICATIONS OUTBOX (TESTING HUB)</span>
              <p className="text-[10px] text-slate-400 mt-1">
                Copy password creation tokens, OTP codes, and check dispatched administrative dispatches from here for convenient sandboxed verification.
              </p>
            </div>
            {notifications.length > 0 && (
              <button
                onClick={handleClearNotifications}
                className="px-2.5 py-1.5 bg-rose-50 border border-rose-200 text-rose-600 hover:text-rose-700 hover:bg-rose-100 text-[10px] font-bold uppercase rounded transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Outbox
              </button>
            )}
          </div>

          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <div className="p-12 border-2 border-dashed border-slate-200 rounded-lg text-center text-slate-400 font-medium">
                No outbound communication logs have been generated yet in this session.
              </div>
            ) : (
              notifications.map((notif) => (
                <div key={notif.id} className="border border-slate-200 rounded-lg overflow-hidden shadow-sm flex flex-col md:flex-row">
                  {/* Left Metadata Bar */}
                  <div className={`md:w-48 p-4 shrink-0 flex flex-col justify-between gap-3 text-xs ${
                    notif.type === "email" ? "bg-slate-100 border-r" : "bg-emerald-50 border-r border-emerald-100"
                  }`}>
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        {notif.type === "email" ? (
                          <Mail className="w-4 h-4 text-slate-600" />
                        ) : (
                          <MessageSquare className="w-4 h-4 text-emerald-600" />
                        )}
                        <span className="font-black uppercase tracking-wider text-[9px]">
                          {notif.type === "email" ? "SIMULATED EMAIL" : "SIMULATED WHATSAPP"}
                        </span>
                      </div>
                      <div className="font-mono text-[9px] text-slate-500 break-all leading-tight">
                        <span className="font-bold text-slate-700 block">TO:</span>
                        {notif.recipient}
                      </div>
                    </div>
                    
                    <div className="text-[9px] text-slate-400 font-mono">
                      {new Date(notif.timestamp).toLocaleTimeString("en-PK")} • {new Date(notif.timestamp).toLocaleDateString("en-PK")}
                    </div>
                  </div>

                  {/* Right Content */}
                  <div className="flex-1 p-4 bg-white space-y-2 text-xs">
                    {notif.type === "email" && (
                      <h4 className="font-black text-slate-800 border-b pb-1 mb-2">
                        Subject: <span className="text-slate-600 font-medium">{notif.subject}</span>
                      </h4>
                    )}
                    <pre className="font-mono text-slate-700 whitespace-pre-wrap leading-relaxed text-[10px] bg-slate-50 p-3 rounded border">
                      {notif.body}
                    </pre>

                    {/* Extraction Helper */}
                    {notif.body.includes("setup-token=") && (
                      <div className="mt-3 p-2 bg-amber-50 border border-amber-200 text-amber-800 rounded flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex items-center gap-1.5 text-[10px] font-mono">
                          <Info className="w-4 h-4 text-brand-orange shrink-0" />
                          <span>Detected Approved Create Password setup link:</span>
                        </div>
                        <a 
                          href={notif.body.match(/https?:\/\/[^\s]+/)?.[0] || "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 bg-brand-orange hover:bg-brand-orange-hover text-white text-[10px] font-bold uppercase rounded text-center transition-colors shadow"
                        >
                          Simulate Password Setup Click
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: SECURITY SETTINGS */}
      {subTab === "settings" && (
        <div className="space-y-6">
          <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider block">OWNER SECURITY CONTROLS & PROFILE PROVISIONING</span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Password Change card */}
            <div className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
              <h3 className="text-xs font-bold uppercase text-brand-navy border-b pb-2 font-mono flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-orange" />
                Rotate Credentials Key
              </h3>

              <form onSubmit={handleChangePassword} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Old Security Password *</label>
                  <input
                    type="password"
                    required
                    value={settingsOldPassword}
                    onChange={(e) => setSettingsOldPassword(e.target.value)}
                    className="w-full bg-white px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">New Strong Password *</label>
                  <input
                    type="password"
                    required
                    value={settingsNewPassword}
                    onChange={(e) => setSettingsNewPassword(e.target.value)}
                    placeholder="Min 8 chars, A-Z, a-z, 1-9, special char"
                    className="w-full bg-white px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Confirm New Password *</label>
                  <input
                    type="password"
                    required
                    value={settingsConfirmPassword}
                    onChange={(e) => setSettingsConfirmPassword(e.target.value)}
                    className="w-full bg-white px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-brand-orange"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase rounded shadow cursor-pointer transition-colors"
                >
                  Change Password Keys
                </button>
              </form>
            </div>

            {/* Email Setting & Multi-Factor Auth card */}
            <div className="space-y-6">
              
              <div className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
                <h3 className="text-xs font-bold uppercase text-brand-navy border-b pb-2 font-mono flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-brand-orange" />
                  Primary Security Email
                </h3>

                <form onSubmit={handleUpdateEmailSetting} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Corporate Email Address</label>
                    <input
                      type="email"
                      required
                      value={settingsEmail}
                      onChange={(e) => setSettingsEmail(e.target.value)}
                      className="w-full bg-white px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-brand-orange"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase rounded shadow cursor-pointer transition-colors"
                  >
                    Update Email Endpoint
                  </button>
                </form>
              </div>

              {/* Multi-factor Authentication */}
              <div className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
                <h3 className="text-xs font-bold uppercase text-brand-navy border-b pb-2 font-mono flex items-center gap-1.5">
                  <Laptop className="w-4 h-4 text-brand-orange" />
                  Two-Factor Authentication (2FA)
                </h3>

                <div className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded">
                  <div>
                    <span className="font-bold text-xs text-slate-700 block">Authenticator App (TOTP)</span>
                    <span className="text-[10px] text-slate-400">Secure session authorizations via dynamic code</span>
                  </div>
                  
                  <button
                    onClick={() => handleToggle2FASetting(!settings2FA)}
                    className={`px-3 py-1 text-[10px] font-black uppercase rounded cursor-pointer transition-colors ${
                      settings2FA 
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300" 
                        : "bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {settings2FA ? "Active / Enabled" : "Inactive / Disabled"}
                  </button>
                </div>

                <p className="text-[10px] text-slate-400 font-mono bg-amber-50 border border-amber-200 p-2 rounded leading-normal">
                  NOTE: When enabled, our corporate security protocols mandate TOTP validation on terminal logons. Secret QR-keys will be generated in upcoming cloud-node integration cycles.
                </p>
              </div>

            </div>

          </div>

          {/* Remote Revocation Center */}
          <div className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4 text-xs text-left">
            <h3 className="text-xs font-bold uppercase text-brand-navy border-b pb-2 font-mono flex items-center gap-1.5">
              <UserX className="w-4 h-4 text-rose-500 animate-pulse" />
              Emergency Credential Revocation Center
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border p-4 rounded space-y-2">
                <span className="font-bold text-slate-700 block text-xs">Terminate Parallel Device Sessions</span>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Instantly logs out all other browser windows, mobile devices, or terminal sessions that are currently authenticated. Keep your current access session active.
                </p>
                <button
                  onClick={handleLogoutOtherDevices}
                  disabled={isLoading}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold uppercase rounded cursor-pointer transition-colors mt-2"
                >
                  Logout Other Devices
                </button>
              </div>

              <div className="bg-white border p-4 rounded space-y-2">
                <span className="font-bold text-slate-700 block text-xs">Full Global Revocation</span>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Locks and expires every session immediately across all devices (including your active session). You will be forced to re-verify credentials on this console.
                </p>
                <button
                  onClick={handleLogoutAllDevicesSetting}
                  disabled={isLoading}
                  className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase rounded cursor-pointer transition-colors mt-2"
                >
                  Logout All Devices
                </button>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
