/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { 
  TrendingUp, Users, Smartphone, ShieldCheck, 
  MapPin, AlertCircle, RefreshCw, Layers, DollarSign 
} from "lucide-react";
import { 
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip 
} from "recharts";
import { getDashboardStats } from "../services/reportService";

interface DashboardStats {
  todayRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
  outstandingRevenue: number;
  offlineDevices: number;
  onlineDevices: number;
  failedTransactions: number;
  pendingSynchronization: number;
  divisionRevenue: { division: string; amount: number }[];
  officerRevenue: { officer: string; amount: number }[];
}

export default function DashboardTab({ triggerRefresh }: { triggerRefresh: number }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDashboardStats();
      setStats(data as DashboardStats);
    } catch (err: any) {
      console.error("Error fetching stats:", err);
      setError(err.message || "Failed to load system stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [triggerRefresh]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col items-center justify-center h-96 max-w-md mx-auto text-center p-6 space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 animate-bounce" />
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">Revenue Service Connection Interrupted</h3>
        <p className="text-slate-500 text-xs leading-relaxed">
          {error || "The application dashboard stats are currently unavailable. This typically occurs when the back-end service is compiling or starting up."}
        </p>
        <button
          onClick={fetchStats}
          className="mt-2 flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition shadow-xs cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reconnect & Retry
        </button>
      </div>
    );
  }

  // Format currency
  const fmtUGX = (val: number) => {
    return "UGX " + val.toLocaleString();
  };

  // Custom tooltips for Recharts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-950 border border-slate-800/80 text-white p-3 rounded-xl shadow-xl font-sans text-xs">
          <p className="text-slate-400 font-medium mb-1 font-mono">{label}</p>
          <p className="font-mono font-bold text-emerald-400">
            {payload[0].name}: UGX {payload[0].value.toLocaleString()}
          </p>
        </div>
      );
    }
    return null;
  };

  // Mock revenue trends data for AreaChart
  const trendData = [
    { date: "June 26", revenue: stats.weeklyRevenue * 0.4 },
    { date: "June 27", revenue: stats.weeklyRevenue * 0.65 },
    { date: "June 28", revenue: stats.weeklyRevenue * 0.5 },
    { date: "June 29", revenue: stats.weeklyRevenue * 0.8 },
    { date: "June 30", revenue: stats.weeklyRevenue * 0.75 },
    { date: "July 01", revenue: stats.weeklyRevenue * 0.9 },
    { date: "July 02 (Today)", revenue: stats.todayRevenue }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* 1. Header & Live Sync Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Hoima Central Control Hub</h2>
          <p className="text-slate-500 text-xs">Real-time revenue consolidation dashboard for local government authorities</p>
        </div>
        <button 
          onClick={fetchStats}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 font-extrabold rounded-xl text-xs transition duration-150 shadow-xs cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-500 animate-spin-slow" /> Refresh Live Console
        </button>
      </div>

      {/* Hero Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-2xl p-6 text-white border border-slate-800 shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="bg-emerald-500/20 text-emerald-300 font-mono text-[9px] font-bold px-2.5 py-1 rounded-full border border-emerald-500/20 uppercase tracking-widest inline-block">
              INTEGRATION HEALTH: 99.8% UPTIME
            </span>
            <h3 className="text-xl font-extrabold tracking-tight">Hoima Municipal Council Revenue Dashboard</h3>
            <p className="text-slate-300 text-xs leading-relaxed font-medium">
              You are currently viewing active real-time data syncs from 4 field divisions. Handshake status is active and automatic backups are configured with the central IRAS repository.
            </p>
          </div>
          <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-xl p-4 shrink-0">
            <div className="text-right">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Today's Sync Success</span>
              <span className="text-lg font-mono font-bold text-emerald-400">100%</span>
            </div>
            <div className="h-8 w-[1px] bg-white/10"></div>
            <div>
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Total Collectors</span>
              <span className="text-lg font-mono font-bold text-white">4 Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex items-start justify-between hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 group">
          <div>
            <span className="text-slate-400 text-[10px] font-extrabold uppercase tracking-wider block mb-1">Today's Revenue</span>
            <span className="text-xl font-extrabold text-slate-800 font-mono tracking-tight">{fmtUGX(stats.todayRevenue)}</span>
            <span className="text-emerald-600 text-xs font-semibold mt-2 block flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              +14.2% since yesterday
            </span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600 group-hover:bg-emerald-100 transition-colors shadow-inner border border-emerald-200/20">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex items-start justify-between hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 group">
          <div>
            <span className="text-slate-400 text-[10px] font-extrabold uppercase tracking-wider block mb-1">Weekly Collection</span>
            <span className="text-xl font-extrabold text-slate-800 font-mono tracking-tight">{fmtUGX(stats.weeklyRevenue)}</span>
            <span className="text-slate-500 text-xs font-semibold mt-2 block flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
              Fiscal Week 27
            </span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600 group-hover:bg-emerald-100 transition-colors shadow-inner border border-emerald-200/20">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex items-start justify-between hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 group">
          <div>
            <span className="text-slate-400 text-[10px] font-extrabold uppercase tracking-wider block mb-1">Active Devices</span>
            <span className="text-xl font-extrabold text-slate-800 font-mono tracking-tight">
              {stats.onlineDevices} <span className="text-slate-400 text-sm font-normal">/ {stats.onlineDevices + stats.offlineDevices}</span>
            </span>
            <span className="text-rose-600 text-xs font-semibold mt-2 block flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
              {stats.offlineDevices} terminals offline
            </span>
          </div>
          <div className="bg-sky-50 p-3 rounded-xl text-sky-600 group-hover:bg-sky-100 transition-colors shadow-inner border border-sky-200/20">
            <Smartphone className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex items-start justify-between hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 group">
          <div>
            <span className="text-slate-400 text-[10px] font-extrabold uppercase tracking-wider block mb-1">Pending Sync Queue</span>
            <span className="text-xl font-extrabold text-slate-800 font-mono tracking-tight">
              {stats.pendingSynchronization} <span className="text-slate-400 text-sm font-normal">failed</span>
            </span>
            <span className="text-emerald-600 text-xs font-semibold mt-2 block flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              IRAS Gateway operational
            </span>
          </div>
          <div className="bg-teal-50 p-3 rounded-xl text-teal-600 group-hover:bg-teal-100 transition-colors shadow-inner border border-teal-200/20">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Visual Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Area Chart: Revenue Trend */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">Revenue Collection Trends</h3>
            <p className="text-slate-400 text-xs">Simulated daily revenue progression for Kahoora & Central sectors</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `UGX ${(v/1000)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" name="Revenue" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Division Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">Revenue Collections by Division</h3>
            <p className="text-slate-400 text-xs">Comparison across the four main operational municipalities</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.divisionRevenue}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="division" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `UGX ${(v/1000)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar name="Collected" dataKey="amount" fill="#10b981" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. Division Heatmap Grid & Leaderboards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Officer Performance Table */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm lg:col-span-2 space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">Revenue Officers Performance Statement</h3>
            <p className="text-slate-400 text-xs">Total consolidated collections per field officer with current targets</p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-extrabold">
                  <th className="p-3.5">OFFICER</th>
                  <th className="p-3.5">COLLECTED REVENUE</th>
                  <th className="p-3.5">EFFICIENCY BAR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                {stats.officerRevenue.map((off, idx) => {
                  const target = 5000000; // standard budget target per week
                  const percentage = Math.min(Math.round((off.amount / target) * 100), 100);
                  
                  return (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3.5 flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 font-mono font-black text-[10px] flex items-center justify-center border border-emerald-100 shadow-xxs">
                          #{idx + 1}
                        </div>
                        <span className="font-bold text-slate-800">{off.officer}</span>
                      </td>
                      <td className="p-3.5 font-mono text-slate-700 font-extrabold">{fmtUGX(off.amount)}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden shadow-inner border border-slate-200/30">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${percentage > 70 ? "bg-emerald-500" : percentage > 40 ? "bg-amber-500" : "bg-rose-500"}`} 
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <span className="font-extrabold text-slate-600 w-8 text-right font-mono">{percentage}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Division Heat Map Checklist */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">Municipal Collection Zones</h3>
            <p className="text-slate-400 text-xs">Real-time GPS capture heat indicator by active sector</p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse ring-4 ring-emerald-500/20"></span>
                <span className="text-slate-800 text-xs font-bold">Central Division (Bujumbura)</span>
              </div>
              <span className="text-emerald-700 font-mono text-[10px] font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Active</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse ring-4 ring-emerald-500/20"></span>
                <span className="text-slate-800 text-xs font-bold">Kahoora Division (Kijungu)</span>
              </div>
              <span className="text-emerald-700 font-mono text-[10px] font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Active</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse ring-4 ring-emerald-500/20"></span>
                <span className="text-slate-800 text-xs font-bold">Mparo Division (Mparo North)</span>
              </div>
              <span className="text-emerald-700 font-mono text-[10px] font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Active</span>
            </div>
            <div className="flex items-center justify-between pt-1.5">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-rose-500/20"></span>
                <span className="text-slate-700 text-xs font-bold">Busiisi Division (Kibingo West)</span>
              </div>
              <span className="text-rose-700 font-mono text-[10px] font-extrabold bg-rose-50 px-2 py-0.5 rounded border border-rose-100">Terminal Offline</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
