/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { Shield, Search, RefreshCw, Smartphone, MapPin, Globe } from "lucide-react";
import { AuditLog, UserRole } from "../types";

export default function AuditTab({ triggerRefresh }: { triggerRefresh: number }) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/audit-logs");
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error("Error fetching audit logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [triggerRefresh]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  const filteredLogs = logs.filter(l => 
    l.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Immutable System Security Audit Trails</h2>
          <p className="text-slate-500 text-sm">Review real-time transaction timestamps, device authorizations, administrative edits, and IP sessions</p>
        </div>
        <button
          onClick={fetchLogs}
          className="mt-4 md:mt-0 flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-100 text-emerald-600 font-semibold rounded-lg text-xs hover:bg-emerald-100 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reload Security Logs
        </button>
      </div>

      {/* 2. Info Warning */}
      <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl text-slate-700 flex items-start gap-2 text-xs">
        <Shield className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Compliance Directive Met:</span> In accordance with Hoima City audit rules and local government compliance standards, <strong>the audit trail database is strictly append-only</strong>. Records can never be permanently deleted, altered, or overwritten.
        </div>
      </div>

      {/* 3. Search Bar */}
      <div className="relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search logs by Auditor, Action Code, IP, or Target Resource..."
          className="w-full bg-white text-slate-800 text-xs pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
        />
      </div>

      {/* 4. Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold">
                <th className="p-3">TIMESTAMP</th>
                <th className="p-3">AUDITOR USER</th>
                <th className="p-3">SYSTEM ROLE</th>
                <th className="p-3">ACTION LOGGED</th>
                <th className="p-3">TARGET RECIPIENT / RESOURCE</th>
                <th className="p-3">DEVICE ID</th>
                <th className="p-3">IP IPV4</th>
                <th className="p-3">GPS LOG</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50">
                  <td className="p-3 font-mono text-slate-400 text-xxs">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="p-3 font-bold text-slate-800">
                    {log.username}
                  </td>
                  <td className="p-3">
                    <span className="inline-flex px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-xxs font-semibold">
                      {log.role}
                    </span>
                  </td>
                  <td className="p-3 font-semibold text-slate-700">
                    {log.action}
                  </td>
                  <td className="p-3 text-slate-500">
                    {log.target}
                  </td>
                  <td className="p-3">
                    {log.deviceId ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-600 font-bold">
                        <Smartphone className="w-3 h-3 text-emerald-500 shrink-0" /> {log.deviceId}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic text-[10px]">Portal Console</span>
                    )}
                  </td>
                  <td className="p-3 font-mono text-slate-500 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {log.ipAddress}
                  </td>
                  <td className="p-3 font-mono text-slate-400 text-[10px]">
                    {log.gps ? (
                      <span className="flex items-center gap-0.5"><MapPin className="w-2.5 h-2.5 text-emerald-500" /> {log.gps}</span>
                    ) : (
                      "-"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
