/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Building2, Users, Smartphone, FileText, Server, Shield, 
  Settings, Bell, Landmark, User, Clock, CheckCircle, RefreshCw, ChevronRight, Menu, LogOut
} from "lucide-react";

import { UserRole } from "./types";
import DashboardTab from "./components/DashboardTab";
import OfficersTab from "./components/OfficersTab";
import DevicesTab from "./components/DevicesTab";
import HotelsTab from "./components/HotelsTab";
import TransactionsTab from "./components/TransactionsTab";
import AuditTab from "./components/AuditTab";
import SpecsTab from "./components/SpecsTab";
import LoginPage from "./components/LoginPage";
import InvoiceModule from "./components/InvoiceModule";
import { getCurrentUser, signOut } from "./services/authService";
import { getNotifications, markNotificationsRead } from "./services/settingsService";

export default function App() {
  // Authentication & RBAC state
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("h_isLoggedIn") === "true";
  });
  
  const [activeRole, setActiveRole] = useState<UserRole>(() => {
    return (localStorage.getItem("h_activeRole") as UserRole) || UserRole.SUPER_ADMIN;
  });
  
  const [activeUser, setActiveUser] = useState(() => {
    return localStorage.getItem("h_activeUser") || "admin";
  });

  // Main navigation tab
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "officers" | "devices" | "hotels" | "transactions" | "audit" | "specs" | "invoices"
  >("dashboard");

  // Trigger counters for real-time visual cross-tab sync!
  const [triggerRefresh, setTriggerRefresh] = useState(0);

  // Notifications State
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Time state for local header clock
  const [currentTime, setCurrentTime] = useState(new Date());

  const fetchNotifications = async () => {
    try {
      const data = await getNotifications();
      setNotifications(data);
      setUnreadCount(data.filter((n: any) => !n.read).length);
    } catch (err) {
      console.error("Notifications fetch failed:", err);
    }
  };

  useEffect(() => {
    const restoreSession = async () => {
      const user = await getCurrentUser();
      if (user) {
        setActiveRole(user.role);
        setActiveUser(user.username);
        setIsLoggedIn(true);
        localStorage.setItem("h_isLoggedIn", "true");
        localStorage.setItem("h_activeRole", user.role);
        localStorage.setItem("h_activeUser", user.username);
        verifyTabAccess(user.role);
      }
    };

    restoreSession();
    fetchNotifications();
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, [triggerRefresh]);

  const handleRoleChange = async (role: UserRole) => {
    setActiveRole(role);
    localStorage.setItem("h_activeRole", role);
    let username = "admin";
    if (role === UserRole.FINANCE_MANAGER) username = "finance_mgr";
    if (role === UserRole.REVENUE_SUPERVISOR) username = "supervisor_1";
    if (role === UserRole.REVENUE_OFFICER) username = "kato_moses";
    if (role === UserRole.AUDITOR) username = "auditor_1";
    
    setActiveUser(username);
    localStorage.setItem("h_activeUser", username);

    try {
      verifyTabAccess(role);
      handleRefresh();
    } catch (err) {
      console.error("Role switch failed:", err);
    }
  };

  const handleLogin = (data: any) => {
    const resolvedUser = data?.user ?? data;

    if (!resolvedUser?.username) {
      console.error("Login payload missing user data", data);
      return;
    }

    const normalizedRole = resolvedUser.role || UserRole.SUPER_ADMIN;

    setActiveRole(normalizedRole);
    setActiveUser(resolvedUser.username);
    setIsLoggedIn(true);
    localStorage.setItem("h_isLoggedIn", "true");
    localStorage.setItem("h_activeRole", normalizedRole);
    localStorage.setItem("h_activeUser", resolvedUser.username);
    verifyTabAccess(normalizedRole);
    handleRefresh();
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (err) {
      console.warn("Sign-out warning:", err);
    }
    localStorage.removeItem("h_isLoggedIn");
    localStorage.removeItem("h_activeRole");
    localStorage.removeItem("h_activeUser");
    setIsLoggedIn(false);
  };

  const verifyTabAccess = (role: UserRole) => {
    // Basic safety fallback checks
    if (role === UserRole.REVENUE_OFFICER) {
      setActiveTab("transactions"); // Revenue officers default to collections
    } else {
      setActiveTab("dashboard");
    }
  };

  const handleRefresh = () => {
    setTriggerRefresh(prev => prev + 1);
  };

  const markAllNotificationsRead = async () => {
    try {
      await markNotificationsRead();
      fetchNotifications();
    } catch (err) {
      console.error("Notifications read failed:", err);
    }
  };

  // Nav menu helper based on RBAC rules
  const getNavItems = () => {
    const allItems = [
      { id: "dashboard" as const, label: "Control Hub", icon: Landmark, roles: [UserRole.SUPER_ADMIN, UserRole.FINANCE_MANAGER, UserRole.REVENUE_SUPERVISOR, UserRole.AUDITOR] },
      { id: "officers" as const, label: "Revenue Officers", icon: Users, roles: [UserRole.SUPER_ADMIN, UserRole.REVENUE_SUPERVISOR, UserRole.AUDITOR] },
      { id: "devices" as const, label: "Smart POS Fleet", icon: Smartphone, roles: [UserRole.SUPER_ADMIN, UserRole.REVENUE_SUPERVISOR, UserRole.AUDITOR] },
      { id: "hotels" as const, label: "Hotel Taxpayers", icon: Building2, roles: [UserRole.SUPER_ADMIN, UserRole.REVENUE_SUPERVISOR, UserRole.AUDITOR] },
      { id: "transactions" as const, label: "Collections Journal", icon: FileText, roles: [UserRole.SUPER_ADMIN, UserRole.FINANCE_MANAGER, UserRole.REVENUE_SUPERVISOR, UserRole.REVENUE_OFFICER, UserRole.AUDITOR] },
      { id: "invoices" as const, label: "Invoice Ledger", icon: Landmark, roles: [UserRole.SUPER_ADMIN, UserRole.FINANCE_MANAGER, UserRole.REVENUE_SUPERVISOR, UserRole.AUDITOR] },
      { id: "audit" as const, label: "Security Audits", icon: Shield, roles: [UserRole.SUPER_ADMIN, UserRole.FINANCE_MANAGER, UserRole.REVENUE_SUPERVISOR, UserRole.AUDITOR] },
      { id: "specs" as const, label: "Production Specs", icon: Settings, roles: [UserRole.SUPER_ADMIN, UserRole.FINANCE_MANAGER, UserRole.REVENUE_SUPERVISOR, UserRole.REVENUE_OFFICER, UserRole.AUDITOR] },
    ];
    return allItems.filter(item => item.roles.includes(activeRole));
  };

  if (!isLoggedIn) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50/50 font-sans flex flex-col antialiased selection:bg-emerald-100 text-slate-800">
      
      {/* 1. TOP ENTERPRISE HEADER */}
      <header className="bg-slate-900 text-white shrink-0 shadow-sm border-b border-slate-800/80 relative z-30">
        <div className="max-w-[1700px] mx-auto px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Logo & Council title */}
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 p-2.5 rounded-xl border border-emerald-400/30 shadow-md shadow-emerald-950/20">
              <Landmark className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-mono text-[9px] text-emerald-400 font-extrabold uppercase tracking-widest block leading-none mb-1">HOIMA CITY COUNCIL</span>
              <h1 className="text-base font-extrabold tracking-tight text-white leading-tight">
                POS Revenue Management System <span className="text-emerald-400 text-xs font-semibold px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-800/40 ml-1.5 font-mono">v1.2.4</span>
              </h1>
            </div>
          </div>

          {/* Controls, Bell Alerts, and simulated Role switch dropdown */}
          <div className="flex flex-wrap items-center gap-4">
            
            {/* Live Clock */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-slate-800/80 border border-slate-700/30 rounded-lg text-slate-300 font-mono text-[11px] font-medium shadow-inner">
              <Clock className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>{currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} • {currentTime.toLocaleTimeString()}</span>
            </div>

            {/* Simulated Active Role dropdown */}
            <div className="flex items-center gap-2 bg-slate-800/50 px-3 py-1.5 rounded-xl border border-slate-700/20">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Access Role:</span>
              <select
                value={activeRole}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="bg-slate-900 border border-slate-700 hover:border-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 transition cursor-pointer"
              >
                <option value={UserRole.SUPER_ADMIN}>Super Administrator</option>
                <option value={UserRole.FINANCE_MANAGER}>Finance Manager</option>
                <option value={UserRole.REVENUE_SUPERVISOR}>Revenue Supervisor</option>
                <option value={UserRole.REVENUE_OFFICER}>Revenue Officer (Kato)</option>
                <option value={UserRole.AUDITOR}>Auditor (Read-Only)</option>
              </select>
            </div>

            {/* Notification Drawer Trigger */}
            <div className="relative">
              <button 
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (!showNotifications) {
                    markAllNotificationsRead();
                  }
                }}
                className="relative p-2.5 bg-slate-800 hover:bg-slate-700/80 rounded-xl transition text-slate-300 border border-slate-700/50 hover:text-white"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-extrabold text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center animate-pulse border border-slate-900">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification panel dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 bg-white text-slate-800 rounded-2xl border border-slate-200/80 shadow-xl w-80 z-50 overflow-hidden py-1 divide-y divide-slate-100 animate-fade-in">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-emerald-600 animate-bounce" /> Real-time System Alerts
                    </span>
                    <span className="text-[10px] font-mono bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">{notifications.length} logged</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-50/50">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-slate-400 text-xs">No active notification alerts.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-3.5 hover:bg-slate-50/40 text-xs transition">
                          <div className="flex justify-between items-start gap-2 mb-1">
                            <span className={`font-bold uppercase tracking-wider text-[10px] ${
                              n.type === "success" ? "text-emerald-600" : n.type === "warning" ? "text-amber-600" : n.type === "error" ? "text-rose-600" : "text-slate-600"
                            }`}>{n.title}</span>
                            <span className="text-slate-400 font-mono text-[9px] shrink-0">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="text-slate-600 leading-snug text-xxs font-medium">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile pill */}
            <div className="flex items-center gap-2.5 bg-slate-800/80 border border-slate-700/30 px-3 py-1.5 rounded-xl shadow-inner">
              <div className="w-5 h-5 bg-gradient-to-tr from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-[10px] font-black text-white uppercase shadow-sm">
                {activeUser[0]}
              </div>
              <div className="text-left">
                <span className="text-slate-300 text-xs font-mono font-bold block leading-none">{activeUser}</span>
                <span className="text-slate-500 text-[8px] font-mono block leading-none mt-0.5 uppercase">{activeRole.replace("_", " ")}</span>
              </div>
            </div>

            {/* Log Out Button */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 bg-rose-950/20 hover:bg-rose-900/40 text-rose-300 hover:text-rose-200 text-xs font-bold rounded-xl border border-rose-900/40 transition cursor-pointer shadow-3xs hover:border-rose-700/60"
              title="Log out of municipal portal"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Log Out</span>
            </button>

          </div>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE */}
      <div className="flex-grow flex flex-col lg:flex-row max-w-[1700px] w-full mx-auto p-4 lg:p-6 gap-6 relative z-10 min-w-0">
        
        {/* Desktop Sidebar (Grouped & Polished) */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-6 bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm h-fit self-start">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block mb-0.5">MUNICIPAL HUB</span>
              <span className="text-xs font-extrabold text-slate-700">Central Portal</span>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[10px] font-extrabold text-emerald-700 font-mono uppercase tracking-wider">LIVE</span>
            </div>
          </div>
          <div className="space-y-6">
            {[
              {
                title: "Core Administration",
                itemIds: ["dashboard", "audit"]
              },
              {
                title: "Field Operations",
                itemIds: ["officers", "devices"]
              },
              {
                title: "Revenue Tracking",
                itemIds: ["hotels", "transactions", "invoices"]
              },
              {
                title: "Developer Portal",
                itemIds: ["specs"]
              }
            ].map((group) => {
              // Filter items inside group that are permitted for active role
              const groupItems = getNavItems().filter(item => group.itemIds.includes(item.id));
              if (groupItems.length === 0) return null;
              
              return (
                <div key={group.title} className="space-y-2">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block px-3">
                    {group.title}
                  </span>
                  <div className="space-y-1">
                    {groupItems.map((item) => {
                      const IconComp = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setActiveTab(item.id)}
                          className={`w-full flex items-center justify-between text-left text-xs font-bold py-2.5 px-3.5 rounded-xl transition-all duration-300 ease-in-out group cursor-pointer relative overflow-hidden ${
                            isActive
                              ? "bg-emerald-50/90 text-emerald-900 border-l-4 border-emerald-500 rounded-l-none shadow-[inset_0_0_12px_rgba(16,185,129,0.12),0_4px_12px_rgba(16,185,129,0.08)] scale-[1.02]"
                              : "text-slate-600 hover:bg-slate-50/80 hover:text-slate-900 hover:pl-4.5"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 relative z-10">
                            <IconComp className={`w-4 h-4 shrink-0 transition-all duration-300 ${
                              isActive ? "text-emerald-600 scale-110 rotate-[5deg] drop-shadow-[0_0_4px_rgba(16,185,129,0.4)]" : "text-slate-400 group-hover:scale-110 group-hover:text-slate-600"
                            }`} />
                            <span className="transition-all duration-300">{item.label}</span>
                          </div>
                          {isActive && (
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse relative z-10"></div>
                          )}
                          
                          {/* Animated background glow highlight */}
                          {isActive && (
                            <span className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-transparent pointer-events-none animate-[pulse_3s_infinite_ease-in-out]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Mobile Navigation (Horizontal Pilled Bar) */}
        <div className="block lg:hidden w-full overflow-x-auto pb-2 scrollbar-none shrink-0">
          <div className="flex items-center gap-2 min-w-max">
            {getNavItems().map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-extrabold transition-all duration-300 cursor-pointer ${
                    isActive 
                      ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.35)] scale-105" 
                      : "bg-white border border-slate-200/50 text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                  }`}
                >
                  <IconComp className={`w-3.5 h-3.5 transition-all duration-300 ${isActive ? "rotate-[5deg] scale-110 drop-shadow-[0_0_2px_rgba(255,255,255,0.4)]" : ""}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Viewport Area */}
        <main className="flex-grow min-w-0">
          {activeTab === "dashboard" && <DashboardTab triggerRefresh={triggerRefresh} />}
          {activeTab === "officers" && <OfficersTab currentRole={activeRole} triggerRefresh={triggerRefresh} onActionComplete={handleRefresh} />}
          {activeTab === "devices" && <DevicesTab currentRole={activeRole} currentUser={activeUser} triggerRefresh={triggerRefresh} onActionComplete={handleRefresh} />}
          {activeTab === "hotels" && <HotelsTab currentRole={activeRole} triggerRefresh={triggerRefresh} onActionComplete={handleRefresh} />}
          {activeTab === "transactions" && <TransactionsTab currentRole={activeRole} currentUser={activeUser} triggerRefresh={triggerRefresh} onActionComplete={handleRefresh} />}
          {activeTab === "audit" && <AuditTab triggerRefresh={triggerRefresh} />}
          {activeTab === "invoices" && <InvoiceModule currentUser={{ username: activeUser, role: activeRole, name: activeUser }} />}
          {activeTab === "specs" && <SpecsTab />}
        </main>

      </div>
    </div>
  );
}
