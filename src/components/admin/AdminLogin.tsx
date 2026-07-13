import React, { useState } from "react";
import { ShieldCheck, User, Lock, Eye, EyeOff, Sparkles, AlertCircle } from "lucide-react";
import { AppUser } from "../../types";

interface AdminLoginProps {
  onLoginSuccess: (user: AppUser) => void;
}

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Default credentials documentation for demonstration
  const profiles = [
    { name: "Owner Admin", user: "owner", pass: "owner123", role: "Owner" },
    { name: "Content Editor", user: "farhan", pass: "farhan123", role: "Content Editor" },
    { name: "Sales Exec", user: "nabeel", pass: "nabeel123", role: "Sales Executive" },
    { name: "Support Staff", user: "support", pass: "support123", role: "Support Staff" }
  ];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    setTimeout(() => {
      // Basic login match
      const matchedProfile = profiles.find(
        p => p.user.toLowerCase() === username.trim().toLowerCase() && password === p.pass
      );

      if (matchedProfile) {
        const userObj: AppUser = {
          id: "usr-" + Date.now(),
          username: matchedProfile.user,
          email: `${matchedProfile.user}@bsecure.com`,
          role: matchedProfile.role as any,
          suspended: false,
          created_at: new Date().toISOString()
        };
        onLoginSuccess(userObj);
      } else {
        // Fallback or generic matching
        if (username.trim().toLowerCase() === "admin" && password === "admin123") {
          onLoginSuccess({
            id: "usr-admin",
            username: "admin",
            email: "admin@bsecure.com",
            role: "Administrator",
            suspended: false,
            created_at: new Date().toISOString()
          });
        } else {
          setError("Invalid credentials. Please use one of the demonstration login cards below.");
        }
      }
      setIsLoading(false);
    }, 600);
  };

  const handleQuickLogin = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#090d16] p-4 font-sans text-left relative overflow-hidden">
      {/* Visual background accents */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-brand-orange/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-brand-navy-light/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3.5 bg-brand-navy border border-slate-800 rounded-2xl shadow-xl text-brand-orange mb-2">
            <ShieldCheck className="w-10 h-10 stroke-[1.5]" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase">
            Bsecure <span className="text-brand-orange">Enterprise</span> Portal
          </h2>
          <p className="text-sm text-slate-400">
            Headless CMS & Core Operations Terminal
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-[#111827] border-2 border-slate-800 p-6 sm:p-8 shadow-2xl relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-brand-orange" />
          
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded flex items-start gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                Username / Email
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. owner"
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 pl-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                />
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                Secret Access Code
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#1f2937] border-2 border-slate-800 px-4 py-3 pl-10 pr-10 text-sm text-white focus:outline-none focus:border-brand-orange rounded"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg hover:shadow-brand-orange/20 transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 rounded disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                "Authenticate & Initialize"
              )}
            </button>
          </form>
        </div>

        {/* Demo Fast Logins Section */}
        <div className="bg-[#111827]/60 border border-slate-800/80 p-5 rounded-lg text-xs space-y-3">
          <span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">
            Demonstration Role-Based Access Credentials:
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {profiles.map((p) => (
              <button
                key={p.user}
                onClick={() => handleQuickLogin(p.user, p.pass)}
                className="p-2.5 bg-slate-900 border border-slate-800 hover:border-brand-orange rounded text-left transition-colors cursor-pointer group"
              >
                <div className="font-bold text-slate-200 group-hover:text-brand-orange transition-colors">
                  {p.name}
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  User: {p.user} <span className="opacity-40">|</span> Pass: {p.pass}
                </div>
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500 text-center pt-1 font-mono">
            Role: Administrator user matches <span className="text-slate-300">admin / admin123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
