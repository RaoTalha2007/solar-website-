import React, { useState, useEffect } from "react";
import { ShieldCheck, Plus, Trash, UserX, UserCheck, Key, UserPlus, Save, Check } from "lucide-react";

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: string;
  isSuspended: boolean;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  // Form states
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<any>("Sales Executive");

  const roles = [
    "Owner",
    "Administrator",
    "Manager",
    "Sales Executive",
    "Content Editor",
    "Support Staff"
  ];

  useEffect(() => {
    const list = JSON.parse(localStorage.getItem("bsec_admin_users") || "[]") as AdminUser[];
    if (list.length === 0) {
      // Default users seed
      const defaults: AdminUser[] = [
        { id: "u-1", username: "owner_nabeel", name: "Nabeel Qureshi", email: "nabeel@bsecure.com.pk", role: "Owner", isSuspended: false },
        { id: "u-2", username: "admin_areeba", name: "Areeba Jamil", email: "areeba@bsecure.com.pk", role: "Administrator", isSuspended: false },
        { id: "u-3", username: "sales_tahir", name: "Engr. Tahir Shah", email: "tahir@bsecure.com.pk", role: "Sales Executive", isSuspended: false },
        { id: "u-4", username: "support_sameer", name: "Muhammad Sameer", email: "sameer@bsecure.com.pk", role: "Support Staff", isSuspended: false }
      ];
      localStorage.setItem("bsec_admin_users", JSON.stringify(defaults));
      setUsers(defaults);
    } else {
      setUsers(list);
    }
  }, []);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !name.trim()) return;

    const newUser: AdminUser = {
      id: "u-" + Date.now(),
      username: username.toLowerCase().replace(/\s+/g, ""),
      name,
      email,
      role,
      isSuspended: false
    };

    const updated = [...users, newUser];
    setUsers(updated);
    localStorage.setItem("bsec_admin_users", JSON.stringify(updated));

    // Reset Form
    setUsername("");
    setName("");
    setEmail("");
    setPassword("");
    setRole("Sales Executive");
    setIsAdding(false);
  };

  const handleRoleChange = (userId: string, targetRole: any) => {
    const updated = users.map(u => u.id === userId ? { ...u, role: targetRole } : u);
    setUsers(updated);
    localStorage.setItem("bsec_admin_users", JSON.stringify(updated));
  };

  const handleToggleSuspend = (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser?.role === "Owner") {
      alert("Error: Root Owners accounts cannot be suspended.");
      return;
    }
    const updated = users.map(u => u.id === userId ? { ...u, isSuspended: !u.isSuspended } : u);
    setUsers(updated);
    localStorage.setItem("bsec_admin_users", JSON.stringify(updated));
  };

  const handleDeleteUser = (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser?.role === "Owner") {
      alert("Error: Root Owners accounts cannot be deleted.");
      return;
    }
    if (confirm("Are you sure you want to permanently delete this operator account?")) {
      const updated = users.filter(u => u.id !== userId);
      setUsers(updated);
      localStorage.setItem("bsec_admin_users", JSON.stringify(updated));
    }
  };

  return (
    <div className="bg-white border-2 border-brand-navy p-6 shadow-sm text-left space-y-6">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-orange" />
            Role-Based Operator Access Control (RBAC)
          </h2>
          <p className="text-xs text-slate-500">
            Define operator access limits, suspend staff terminals, adjust hierarchy roles, and register new accounts.
          </p>
        </div>

        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="px-4 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <UserPlus className="w-4 h-4" /> Add Operator Account
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleCreateUser} className="bg-slate-50 p-5 border border-slate-200 rounded space-y-4">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <h3 className="text-xs font-bold uppercase text-brand-navy font-mono">
              Register New Operator
            </h3>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="text-xs font-bold text-slate-400 hover:text-rose-500 uppercase font-mono cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Login Username *</label>
              <input
                type="text"
                required
                placeholder="e.g. tahir_shah"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Engr. Tahir Shah"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Email Address *</label>
              <input
                type="email"
                required
                placeholder="tahir@bsecure.com.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[9px] font-bold uppercase text-slate-500">Privilege Role *</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full bg-white px-3 py-2 border border-slate-300 text-xs rounded"
              >
                {roles.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold uppercase tracking-wider rounded cursor-pointer flex items-center gap-1.5 shadow"
          >
            <Check className="w-4 h-4 text-brand-orange" /> Deploy Operator Privilege
          </button>
        </form>
      )}

      {/* Operators list table */}
      <div className="overflow-x-auto border border-slate-200 rounded">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-[9px] font-mono font-bold uppercase text-slate-500 border-b border-slate-200">
              <th className="p-3.5">Operator identity</th>
              <th className="p-3.5">Username</th>
              <th className="p-3.5">Corporate Email</th>
              <th className="p-3.5">Privilege authorization</th>
              <th className="p-3.5">Terminal status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="p-3.5 font-bold text-brand-navy uppercase">{u.name}</td>
                <td className="p-3.5 font-mono">{u.username}</td>
                <td className="p-3.5 text-slate-500">{u.email}</td>
                
                {/* Role Switcher dropdown */}
                <td className="p-3.5">
                  <select
                    value={u.role}
                    disabled={u.role === "Owner"}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as any)}
                    className="p-1 border border-slate-200 bg-white rounded text-[10px] text-slate-600 disabled:opacity-50"
                  >
                    {roles.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>

                <td className="p-3.5">
                  <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                    u.isSuspended 
                      ? "bg-rose-100 text-rose-800" 
                      : "bg-emerald-100 text-emerald-800"
                  }`}>
                    {u.isSuspended ? "Terminal Suspended" : "Active & Ready"}
                  </span>
                </td>

                <td className="p-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => handleToggleSuspend(u.id)}
                      className={`p-1.5 rounded transition-colors cursor-pointer ${
                        u.isSuspended 
                          ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" 
                          : "bg-rose-50 text-rose-600 hover:bg-rose-100"
                      }`}
                      title={u.isSuspended ? "Activate Account" : "Lock / Suspend User"}
                    >
                      {u.isSuspended ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                    </button>
                    
                    <button
                      onClick={() => handleDeleteUser(u.id)}
                      disabled={u.role === "Owner"}
                      className="p-1.5 bg-slate-100 text-slate-400 hover:bg-rose-100 hover:text-rose-600 rounded disabled:opacity-30 cursor-pointer"
                      title="Purge Operator Account"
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
  );
}
