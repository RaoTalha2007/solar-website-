import React, { useState, useEffect } from "react";
import { 
  ShieldCheck, User, Lock, Eye, EyeOff, Sparkles, AlertCircle, 
  ArrowLeft, Mail, Phone, CheckCircle, Info, Key, Check 
} from "lucide-react";
import { AppUser } from "../../types";

interface AdminLoginProps {
  onLoginSuccess: (user: AppUser) => void;
}

type Mode = "login" | "verify_device" | "request_access" | "setup_password" | "reset_password_request" | "reset_password_confirm";

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Device verification state
  const [verifyDeviceToken, setVerifyDeviceToken] = useState("");
  const [deviceOTP, setDeviceOTP] = useState("");

  // Request access state
  const [reqName, setReqName] = useState("");
  const [reqUsername, setReqUsername] = useState("");
  const [reqEmail, setReqEmail] = useState("");
  const [reqPhone, setReqPhone] = useState("");
  const [reqRole, setReqRole] = useState("Sales Executive");
  const [reqReason, setReqReason] = useState("");

  // Password Setup state (from invitation token)
  const [setupToken, setSetupToken] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupConfirmPassword, setSetupConfirmPassword] = useState("");

  // Password Reset state
  const [resetEmail, setResetEmail] = useState("");
  const [resetOTP, setResetOTP] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");

  // Detect setup token in URL on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("setup-token");
      if (token) {
        setSetupToken(token);
        setMode("setup_password");
        // Clear query parameters from URL cleanly
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  // Password strength check helpers
  const getPasswordStrength = (pwd: string) => {
    const checks = {
      length: pwd.length >= 8,
      uppercase: /[A-Z]/.test(pwd),
      lowercase: /[a-z]/.test(pwd),
      number: /\d/.test(pwd),
      special: /[@$!%*?&]/.test(pwd),
    };
    const score = Object.values(checks).filter(Boolean).length;
    return { checks, score };
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      if (data.status === "verification_required") {
        setVerifyDeviceToken(data.verifyDeviceToken);
        setMode("verify_device");
        setSuccess(data.message);
      } else if (data.status === "success") {
        localStorage.setItem("bsec_token", data.token);
        localStorage.setItem("bsec_current_user", JSON.stringify(data.user));
        onLoginSuccess(data.user);
      }
    } catch (err: any) {
      setError(err.message || "Connection refused. Server-side login is currently unavailable.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/verify-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verifyDeviceToken, otpCode: deviceOTP })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Verification failed");
      }

      localStorage.setItem("bsec_token", data.token);
      localStorage.setItem("bsec_current_user", JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Invalid or expired verification code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/auth/request-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: reqName,
          username: reqUsername,
          email: reqEmail,
          phone: reqPhone,
          role: reqRole,
          reason: reqReason
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Request submission failed");
      }

      setSuccess(data.message);
      // Reset form
      setReqName("");
      setReqUsername("");
      setReqEmail("");
      setReqPhone("");
      setReqReason("");
    } catch (err: any) {
      setError(err.message || "Failed to submit request.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    if (setupPassword !== setupConfirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/setup-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setupToken, password: setupPassword })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Password initialization failed");
      }

      setSuccess("Your account credentials have been successfully initialized! Please log in below.");
      setMode("login");
      setUsername(reqUsername || "");
      setPassword("");
    } catch (err: any) {
      setError(err.message || "Invalid or expired setup token.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/auth/request-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      setSuccess(data.message);
      setMode("reset_password_confirm");
    } catch (err: any) {
      setError(err.message || "Failed to initiate reset.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    if (resetNewPassword !== resetConfirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/confirm-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail,
          otpCode: resetOTP,
          newPassword: resetNewPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      setSuccess("Your password has been reset successfully! Please log in with your new credentials.");
      setMode("login");
      setPassword("");
    } catch (err: any) {
      setError(err.message || "Invalid reset code or email.");
    } finally {
      setIsLoading(false);
    }
  };

  // Live password strength analysis for inputs
  const currentPasswordInput = mode === "setup_password" ? setupPassword : resetNewPassword;
  const { checks: pwdChecks, score: pwdScore } = getPasswordStrength(currentPasswordInput);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#090d16] p-4 font-sans text-left relative overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-brand-orange/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-brand-navy-light/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-lg z-10 space-y-6">
        {/* Banner */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3.5 bg-[#111827] border border-slate-800 rounded-2xl shadow-xl text-brand-orange mb-1">
            <ShieldCheck className="w-10 h-10 stroke-[1.5]" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase">
            Bsecure <span className="text-brand-orange">Enterprise</span> Hub
          </h2>
          <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">
            Zero-Trust Corporate Security Console
          </p>
        </div>

        {/* Dynamic Card Container */}
        <div className="bg-[#111827] border border-slate-800/80 p-6 sm:p-8 shadow-2xl relative rounded-xl overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-brand-orange" />

          {/* Feedback states */}
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded mb-5 flex items-start gap-2.5 font-medium animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <span className="font-bold uppercase tracking-wider block mb-0.5 text-rose-400">Security Exception:</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs rounded mb-5 flex items-start gap-2.5 font-medium animate-fadeIn">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              <div>
                <span className="font-bold uppercase tracking-wider block mb-0.5 text-emerald-400">Compliance Action Completed:</span>
                <span>{success}</span>
              </div>
            </div>
          )}

          {/* MODE: LOGIN */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="border-b border-slate-800/80 pb-4 mb-2">
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Operator Authentication</h3>
                <p className="text-xs text-slate-500 mt-0.5">Please sign in with your enterprise credentials to connect.</p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Username or Registered Email
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. owner"
                    className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 pl-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded transition-all focus:ring-1 focus:ring-brand-orange/30"
                  />
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Secret Access Code
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode("reset_password_request")}
                    className="text-[10px] font-bold text-brand-orange hover:underline uppercase tracking-wider"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 pl-10 pr-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded transition-all focus:ring-1 focus:ring-brand-orange/30"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg hover:shadow-brand-orange/20 transition-all cursor-pointer flex items-center justify-center gap-2 mt-4 rounded disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Authenticate & Initialize"
                )}
              </button>

              <div className="border-t border-slate-800/80 pt-4 mt-5 text-center">
                <span className="text-xs text-slate-500">Need system access? </span>
                <button
                  type="button"
                  onClick={() => setMode("request_access")}
                  className="text-xs font-bold text-brand-orange hover:underline uppercase tracking-wider"
                >
                  Request Operator Credentials
                </button>
              </div>
            </form>
          )}

          {/* MODE: VERIFY DEVICE (MFA FOR NEW DEVICE) */}
          {mode === "verify_device" && (
            <form onSubmit={handleVerifyDevice} className="space-y-4">
              <div className="text-center space-y-2 mb-6">
                <div className="p-3 bg-brand-orange/10 text-brand-orange inline-flex rounded-full">
                  <ShieldCheck className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-lg font-black text-white uppercase tracking-wider">Device Verification Required</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  A login request from a new browser or IP was detected. We've dispatched a 6-digit verification code to your registered email for compliance.
                </p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 text-center">
                  6-Digit Verification Code (OTP)
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={deviceOTP}
                  onChange={(e) => setDeviceOTP(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 123456"
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-4 text-center text-xl font-bold tracking-[0.5em] text-white focus:outline-none focus:border-brand-orange rounded"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || deviceOTP.length !== 6}
                className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 rounded disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Verify & Complete Login"
                )}
              </button>

              <button
                type="button"
                onClick={() => setMode("login")}
                className="w-full py-2 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900 text-xs font-bold uppercase tracking-wider rounded transition-all mt-1 flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Login
              </button>
            </form>
          )}

          {/* MODE: REQUEST ACCESS */}
          {mode === "request_access" && (
            <form onSubmit={handleRequestAccess} className="space-y-4">
              <div className="border-b border-slate-800/80 pb-4 mb-2">
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Operator Access Registration</h3>
                <p className="text-xs text-slate-500 mt-0.5">Submit your details to request an operator clearance account. Pending requests require Owner approval.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Desired Username
                  </label>
                  <input
                    type="text"
                    required
                    value={reqUsername}
                    onChange={(e) => setReqUsername(e.target.value)}
                    placeholder="e.g. jdoe"
                    className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Corporate Email
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="e.g. employee@bsecure.com.pk"
                      className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-2.5 pl-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                    />
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      value={reqPhone}
                      onChange={(e) => setReqPhone(e.target.value)}
                      placeholder="e.g. +92 300 1234567"
                      className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-2.5 pl-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                    />
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Requested Operations Role
                </label>
                <select
                  value={reqRole}
                  onChange={(e) => setReqRole(e.target.value)}
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                >
                  <option value="Administrator">Administrator (SecOps & CRM Admin)</option>
                  <option value="Sales Executive">Sales Executive (Leads & Ledger)</option>
                  <option value="Content Editor">Content Editor (Website CMS & Assets)</option>
                  <option value="Support Staff">Support Staff (Overview & Projects)</option>
                  <option value="Warehouse">Warehouse (Inventory Stock)</option>
                  <option value="Accounts">Accounts Ledger Manager</option>
                  <option value="Manager">Regional General Manager</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Operational Justification (Reason for Access)
                </label>
                <textarea
                  required
                  rows={3}
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Please state your department, duties, and specific justification for requesting administrative privileges."
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-orange rounded resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 rounded disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Submit Registration Request"
                )}
              </button>

              <button
                type="button"
                onClick={() => setMode("login")}
                className="w-full py-2 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900 text-xs font-bold uppercase tracking-wider rounded transition-all mt-1 flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Login
              </button>
            </form>
          )}

          {/* MODE: SETUP PASSWORD (CREATE CREDENTIALS FROM INVITE LINK) */}
          {mode === "setup_password" && (
            <form onSubmit={handleSetupPassword} className="space-y-4">
              <div className="border-b border-slate-800/80 pb-4 mb-2">
                <div className="flex items-center gap-2 text-emerald-400 mb-1">
                  <Key className="w-5 h-5 shrink-0 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider">Compliance Authorized</span>
                </div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Initialize Security Credentials</h3>
                <p className="text-xs text-slate-500 mt-0.5">Your access has been approved! Please establish a highly secure password to activate your console credentials.</p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Secure Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 pl-10 pr-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Confirm Secure Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={setupConfirmPassword}
                  onChange={(e) => setSetupConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                />
              </div>

              {/* Real-time Password Strength Criteria */}
              <div className="bg-[#1a2333]/60 border border-slate-800/80 p-4 rounded-lg space-y-2">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase text-slate-400">
                  <span>Policy Compliance Rating:</span>
                  <span className={`
                    ${pwdScore === 5 ? "text-emerald-400" : pwdScore >= 3 ? "text-amber-400" : "text-rose-400"}
                  `}>
                    {pwdScore === 5 ? "SECURE (100%)" : pwdScore >= 3 ? "MEDIUM COMPLIANT" : "WEAK/FAILED"}
                  </span>
                </div>
                
                {/* Level indicators */}
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <div 
                      key={idx} 
                      className={`h-1.5 rounded-full transition-all ${
                        idx <= pwdScore 
                          ? pwdScore === 5 
                            ? "bg-emerald-500" 
                            : pwdScore >= 3 
                              ? "bg-amber-500" 
                              : "bg-rose-500"
                          : "bg-slate-800"
                      }`}
                    />
                  ))}
                </div>

                <div className="pt-1.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${pwdChecks.length ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-600"}`}>
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span className={pwdChecks.length ? "text-slate-300" : "text-slate-500"}>At least 8 characters</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${pwdChecks.uppercase ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-600"}`}>
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span className={pwdChecks.uppercase ? "text-slate-300" : "text-slate-500"}>Uppercase letter</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${pwdChecks.lowercase ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-600"}`}>
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span className={pwdChecks.lowercase ? "text-slate-300" : "text-slate-500"}>Lowercase letter</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${pwdChecks.number ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-600"}`}>
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span className={pwdChecks.number ? "text-slate-300" : "text-slate-500"}>Numbers (0-9)</span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${pwdChecks.special ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-600"}`}>
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span className={pwdChecks.special ? "text-slate-300" : "text-slate-500"}>Special character (@$!%*?&)</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || pwdScore !== 5}
                className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-4 rounded disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Establish Password & Activate Profile"
                )}
              </button>
            </form>
          )}

          {/* MODE: RESET PASSWORD REQUEST */}
          {mode === "reset_password_request" && (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="border-b border-slate-800/80 pb-4 mb-2">
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Secure Password Reset</h3>
                <p className="text-xs text-slate-500 mt-0.5">Please provide your registered operational email. If correct, we'll send a 6-digit OTP security reset code.</p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Corporate Registered Email
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="e.g. name@bsecure.com"
                    className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 pl-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                  />
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 rounded disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Request Security Reset Code"
                )}
              </button>

              <button
                type="button"
                onClick={() => setMode("login")}
                className="w-full py-2 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900 text-xs font-bold uppercase tracking-wider rounded transition-all mt-1 flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Login
              </button>
            </form>
          )}

          {/* MODE: RESET PASSWORD CONFIRM */}
          {mode === "reset_password_confirm" && (
            <form onSubmit={handleConfirmReset} className="space-y-4">
              <div className="border-b border-slate-800/80 pb-4 mb-2">
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Validate Reset Code</h3>
                <p className="text-xs text-slate-500 mt-0.5">Please enter the 6-digit code sent to your email and select a strong new password.</p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  6-Digit OTP Security Reset Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={resetOTP}
                  onChange={(e) => setResetOTP(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 123456"
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 text-center text-lg font-mono font-bold tracking-[0.2em] text-white focus:outline-none focus:border-brand-orange rounded"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Select New Strong Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 pl-10 pr-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                />
              </div>

              {/* Strength analyze */}
              <div className="bg-[#1a2333]/60 border border-slate-800/80 p-4 rounded-lg space-y-2">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase text-slate-400">
                  <span>Policy Compliance Rating:</span>
                  <span className={`${pwdScore === 5 ? "text-emerald-400" : pwdScore >= 3 ? "text-amber-400" : "text-rose-400"}`}>
                    {pwdScore === 5 ? "SECURE (100%)" : pwdScore >= 3 ? "MEDIUM COMPLIANT" : "WEAK/FAILED"}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <div 
                      key={idx} 
                      className={`h-1.5 rounded-full transition-all ${
                        idx <= pwdScore 
                          ? pwdScore === 5 
                            ? "bg-emerald-500" 
                            : pwdScore >= 3 
                              ? "bg-amber-500" 
                              : "bg-rose-500"
                          : "bg-slate-800"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || pwdScore !== 5 || resetOTP.length !== 6}
                className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-4 rounded disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Confirm Reset & Set Password"
                )}
              </button>

              <button
                type="button"
                onClick={() => setMode("reset_password_request")}
                className="w-full py-2 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900 text-xs font-bold uppercase tracking-wider rounded transition-all mt-1 flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Re-enter Email
              </button>
            </form>
          )}
        </div>

        {/* Informative Security compliance notice */}
        <p className="text-[10px] text-slate-500 font-mono text-center leading-relaxed">
          Operational telemetry and session activities are fully audited under Pakistani Cybersecurity Directives.<br />
          Unauthorized access attempts are subject to federal penalty in accordance with PECA 2016 regulations.
        </p>
      </div>
    </div>
  );
}
