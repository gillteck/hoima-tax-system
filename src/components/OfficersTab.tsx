/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Users, UserPlus, Smartphone, CheckCircle, XCircle, ShieldAlert, AlertCircle, RefreshCw } from "lucide-react";
import { RevenueOfficer, POSMachine, UserRole } from "../types";
import { createOfficer, getOfficers, updateOfficerStatus } from "../services/userService";
import { getDevices } from "../services/deviceService";

export default function OfficersTab({ 
  currentRole, 
  triggerRefresh, 
  onActionComplete 
}: { 
  currentRole: UserRole; 
  triggerRefresh: number; 
  onActionComplete: () => void; 
}) {
  const [officers, setOfficers] = useState<RevenueOfficer[]>([]);
  const [devices, setDevices] = useState<POSMachine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [division, setDivision] = useState("Central Division");
  const [parish, setParish] = useState("");
  const [collectionArea, setCollectionArea] = useState("");
  const [assignedPos, setAssignedPos] = useState("");
  const [formError, setFormError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dataOff, dataDev] = await Promise.all([getOfficers(), getDevices()]);
      setOfficers(dataOff);
      setDevices(dataDev);
    } catch (err) {
      console.error("Error fetching officers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [triggerRefresh]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name || !phone || !collectionArea || !parish) {
      setFormError("All fields are required.");
      return;
    }

    try {
      await createOfficer({
        name,
        phone,
        division,
        parish,
        collectionArea,
        posMachineId: assignedPos,
        userId: `local-${Date.now()}`,
        status: "active"
      });

      setName("");
      setPhone("");
      setParish("");
      setCollectionArea("");
      setAssignedPos("");
      setShowAddForm(false);
      onActionComplete();
      await fetchData();
    } catch (err: any) {
      setFormError(err.message || "An error occurred.");
    }
  };

  const toggleOfficerStatus = async (id: string, currentStatus: "active" | "suspended") => {
    const newStatus = currentStatus === "active" ? "suspended" : "active";
    try {
      await updateOfficerStatus(id, newStatus);
      onActionComplete();
      await fetchData();
    } catch (err) {
      console.error("Error changing status:", err);
    }
  };

  const canManage = currentRole === UserRole.SUPER_ADMIN || currentRole === UserRole.REVENUE_SUPERVISOR;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  // Get list of POS machines that are not assigned or currently assigned to this officer
  const getAvailableDevices = () => {
    return devices.filter(d => !d.officerId || d.officerId === "");
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Revenue Officers Directory</h2>
          <p className="text-slate-500 text-sm">Create user profiles, issue smart terminals, and suspend inactive field collectors</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="mt-4 md:mt-0 flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition shadow-sm"
          >
            <UserPlus className="w-4 h-4" /> {showAddForm ? "Hide Form" : "Create Revenue Officer"}
          </button>
        )}
      </div>

      {/* 2. Admin Warning if Role lacks permission */}
      {!canManage && (
        <div className="bg-amber-50 border border-amber-100 p-3.5 rounded-lg text-amber-800 flex items-start gap-2 text-xs">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Read-Only Enforced:</span> Your active role (<strong>{currentRole}</strong>) restricts you from creating or suspending officers. Management actions require Super Admin or Revenue Supervisor permissions.
          </div>
        </div>
      )}

      {/* 3. Add Officer Form (Admin/Supervisor Only) */}
      {showAddForm && canManage && (
        <div className="bg-slate-50 rounded-xl border border-slate-200/60 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">New Revenue Officer Enrollment</h3>
          <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mukasa David"
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Phone Number (MTN/Airtel)</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +256 772 888999"
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-mono font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Assigned Division</label>
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-semibold"
              >
                <option value="Central Division">Central Division</option>
                <option value="Kahoora Division">Kahoora Division</option>
                <option value="Mparo Division">Mparo Division</option>
                <option value="Busiisi Division">Busiisi Division</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Assigned Parish</label>
              <input
                type="text"
                value={parish}
                onChange={(e) => setParish(e.target.value)}
                placeholder="e.g. Kijungu"
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Collection Area (Sector)</label>
              <input
                type="text"
                value={collectionArea}
                onChange={(e) => setCollectionArea(e.target.value)}
                placeholder="e.g. Sector B (Central Market)"
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Deploy Smart POS Device (Optional)</label>
              <select
                value={assignedPos}
                onChange={(e) => setAssignedPos(e.target.value)}
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
              >
                <option value="">-- No Device Assigned --</option>
                {getAvailableDevices().map(d => (
                  <option key={d.id} value={d.serialNumber}>
                    {d.serialNumber} (SIM: {d.simNumber})
                  </option>
                ))}
              </select>
            </div>
            {formError && (
              <div className="md:col-span-3 text-red-600 text-xs font-semibold">
                {formError}
              </div>
            )}
            <div className="md:col-span-3 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition"
              >
                Register & Initialize Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. Officers List Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold">
                <th className="p-3">OFFICER INFO</th>
                <th className="p-3">PHONE</th>
                <th className="p-3">DIVISION / AREA</th>
                <th className="p-3">ISSUED POS MACHINE</th>
                <th className="p-3">ACCOUNT STATUS</th>
                {canManage && <th className="p-3 text-right">ACTIONS</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
              {officers.map((officer) => (
                <tr key={officer.id} className="hover:bg-slate-50/50">
                  <td className="p-3">
                    <div>
                      <span className="font-bold text-slate-800 text-sm block">{officer.name}</span>
                      <span className="text-slate-400 font-mono text-xxs uppercase tracking-wide">ID: {officer.id}</span>
                    </div>
                  </td>
                  <td className="p-3 font-mono font-medium text-slate-700">{officer.phone}</td>
                  <td className="p-3">
                    <div>
                      <span className="font-semibold text-slate-700 block">{officer.division}</span>
                      <span className="text-slate-400 text-xxs">{officer.parish} • {officer.collectionArea}</span>
                    </div>
                  </td>
                  <td className="p-3">
                    {officer.posMachineId ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-emerald-50 text-emerald-600 font-semibold rounded-md font-mono text-xs">
                        <Smartphone className="w-3.5 h-3.5" /> {officer.posMachineId}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">None Assigned</span>
                    )}
                  </td>
                  <td className="p-3">
                    {officer.status === "active" ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded-md font-bold text-xxs uppercase">
                        <CheckCircle className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded-md font-bold text-xxs uppercase">
                        <XCircle className="w-3 h-3" /> Suspended
                      </span>
                    )}
                  </td>
                  {canManage && (
                    <td className="p-3 text-right">
                      <button
                        onClick={() => toggleOfficerStatus(officer.id, officer.status)}
                        className={`px-2.5 py-1.5 rounded-lg text-xxs font-bold transition border ${
                          officer.status === "active"
                            ? "border-rose-100 text-rose-600 hover:bg-rose-50"
                            : "border-emerald-100 text-emerald-600 hover:bg-emerald-50"
                        }`}
                      >
                        {officer.status === "active" ? "Suspend Officer" : "Activate"}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
