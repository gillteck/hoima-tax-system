/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Smartphone, 
  PlusCircle, 
  AlertCircle, 
  RefreshCw, 
  Radio, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck,
  Map,
  MapPin,
  Battery,
  Wifi,
  Cpu,
  Layers,
  Globe,
  Compass,
  Search,
  Filter,
  FileText,
  Coins,
  Eye,
  User,
  Activity,
  Zap
} from "lucide-react";
import { POSMachine, RevenueOfficer, UserRole, Transaction, CashHandover } from "../types";
import { createDevice, createHandover, getDevices, getHandovers, approveHandover } from "../services/deviceService";
import { getOfficers } from "../services/userService";
import { getTransactions } from "../services/invoiceService";

export default function DevicesTab({ 
  currentRole, 
  currentUser = "admin",
  triggerRefresh, 
  onActionComplete 
}: { 
  currentRole: UserRole; 
  currentUser?: string;
  triggerRefresh: number; 
  onActionComplete: () => void; 
}) {
  const [devices, setDevices] = useState<POSMachine[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [handovers, setHandovers] = useState<CashHandover[]>([]);
  const [detailPOS, setDetailPOS] = useState<POSMachine | null>(null);
  const [officers, setOfficers] = useState<RevenueOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Handover Submitting states
  const [amountHandedOver, setAmountHandedOver] = useState("");
  const [handoverSubmitting, setHandoverSubmitting] = useState(false);
  const [handoverMessage, setHandoverMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [handoverTab, setHandoverTab] = useState<"devices" | "handovers">("devices");

  // Map Interactive States
  const [selectedDevice, setSelectedDevice] = useState<POSMachine | null>(null);
  const [activeDivisionFilter, setActiveDivisionFilter] = useState<string | null>(null);
  const [pingedDeviceId, setPingedDeviceId] = useState<string | null>(null);
  const [simulatedLogs, setSimulatedLogs] = useState<string[]>([
    "System booted. Awaiting satellite handshakes...",
    "HCPOS-2026-001 pinged Crown Hotel (Kahoora Division)",
    "HCPOS-2026-002 synced offline packet (UGX 450,000)"
  ]);

  // Map Interactive Layers Toggles
  const [showGrid, setShowGrid] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [showLandmarks, setShowLandmarks] = useState(true);

  // Form inputs
  const [serialNumber, setSerialNumber] = useState("");
  const [imei, setImei] = useState("");
  const [simNumber, setSimNumber] = useState("");
  const [officerId, setOfficerId] = useState("");
  const [formError, setFormError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dataDev, dataOff, dataTxs, dataHand] = await Promise.all([getDevices(), getOfficers(), getTransactions(), getHandovers()]);
      setDevices(dataDev);
      setOfficers(dataOff);
      setAllTransactions(dataTxs);
      setHandovers(dataHand);
    } catch (err) {
      console.error("Error fetching POS machines and transactions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [triggerRefresh]);

  const handleRegisterDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!serialNumber || !imei || !simNumber) {
      setFormError("Serial Number, IMEI, and SIM number are strictly required.");
      return;
    }

    try {
      await createDevice({
        serialNumber,
        imei,
        simNumber,
        officerId: officerId || undefined,
        status: "online",
        lastSync: new Date().toISOString()
      });

      setSerialNumber("");
      setImei("");
      setSimNumber("");
      setOfficerId("");
      setShowAddForm(false);
      onActionComplete();
      await fetchData();
      addSimulatedLog(`Registered new POS ${serialNumber} and mapped to workspace`);
    } catch (err: any) {
      setFormError(err.message || "An error occurred.");
    }
  };

  const handleSubmitHandover = async (posMachineId: string) => {
    if (!amountHandedOver) {
      setHandoverMessage({ type: "error", text: "Please specify the physical cash amount handed over." });
      return;
    }
    
    try {
      setHandoverSubmitting(true);
      setHandoverMessage(null);
      const newHo = await createHandover({
        posMachineId,
        officerId: "",
        officerName: currentUser,
        amountExpected: parseFloat(amountHandedOver),
        amountHandedOver: parseFloat(amountHandedOver),
        difference: 0,
        handoverDate: new Date().toISOString(),
        status: "Pending"
      } as CashHandover);
      setHandoverMessage({ type: "success", text: `Handover of UGX ${newHo.amountHandedOver.toLocaleString()} submitted successfully for approval.` });
      setAmountHandedOver("");
      addSimulatedLog(`Submitted handover of UGX ${newHo.amountHandedOver.toLocaleString()} for device ${posMachineId}`);
      await fetchData();
    } catch (err: any) {
      setHandoverMessage({ type: "error", text: err.message });
    } finally {
      setHandoverSubmitting(false);
    }
  };

  const handleApproveHandover = async (handoverId: string) => {
    try {
      setHandoverSubmitting(true);
      setHandoverMessage(null);
      const updatedHo = await approveHandover(handoverId);
      setHandoverMessage({ type: "success", text: "Handover approved! POS terminal has been reset and daily ledger closed successfully." });
      addSimulatedLog(`Approved handover ${handoverId} & reset POS ${updatedHo?.posMachineId}`);
      
      if (detailPOS && updatedHo && detailPOS.serialNumber === updatedHo.posMachineId) {
        setDetailPOS(prev => prev ? { ...prev, lastResetAt: new Date().toISOString() } : null);
      }
      
      await fetchData();
      onActionComplete();
    } catch (err: any) {
      setHandoverMessage({ type: "error", text: err.message });
    } finally {
      setHandoverSubmitting(false);
    }
  };

  const addSimulatedLog = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setSimulatedLogs(prev => [`[${time}] ${msg}`, ...prev.slice(0, 5)]);
  };

  const handlePingDevice = (deviceId: string, serial: string) => {
    setPingedDeviceId(deviceId);
    addSimulatedLog(`Sending manual GPS handshake request to ${serial}...`);
    setTimeout(() => {
      setPingedDeviceId(null);
      addSimulatedLog(`Handshake response received from ${serial} (Latency: 48ms)`);
    }, 2000);
  };

  const handleDivisionClick = (divName: string) => {
    if (activeDivisionFilter === divName) {
      setActiveDivisionFilter(null);
      addSimulatedLog(`Cleared division map filter`);
    } else {
      setActiveDivisionFilter(divName);
      addSimulatedLog(`Map filtering focused on: ${divName}`);
    }
  };

  const canManage = currentRole === UserRole.SUPER_ADMIN || currentRole === UserRole.REVENUE_SUPERVISOR;

  // Find corresponding officer name
  const getOfficerName = (id?: string) => {
    if (!id) return "Unassigned";
    const off = officers.find(o => o.id === id);
    return off ? off.name : "Unassigned";
  };

  // Find corresponding officer details
  const getOfficer = (id?: string) => {
    if (!id) return null;
    return officers.find(o => o.id === id) || null;
  };

  // Get division mapped through the officer
  const getDeviceDivision = (device: POSMachine) => {
    if (!device.officerId) return "Unassigned";
    const off = officers.find(o => o.id === device.officerId);
    return off ? off.division : "Unassigned";
  };

  const getStatusBadge = (status: "online" | "offline" | "lost" | "maintenance") => {
    switch (status) {
      case "online":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded-md font-bold text-xxs uppercase border border-emerald-100">
            <CheckCircle2 className="w-3 h-3" /> Online
          </span>
        );
      case "offline":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-50 text-slate-500 rounded-md font-bold text-xxs uppercase border border-slate-200/50">
            <Radio className="w-3 h-3 text-slate-400" /> Offline
          </span>
        );
      case "lost":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded-md font-bold text-xxs uppercase border border-rose-100 animate-pulse">
            <AlertTriangle className="w-3 h-3" /> Stolen / Lost
          </span>
        );
      case "maintenance":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-50 text-amber-600 rounded-md font-bold text-xxs uppercase border border-amber-100">
            <AlertCircle className="w-3 h-3" /> Maintenance
          </span>
        );
    }
  };

  // Get fixed screen coordinates for the custom vector map to ensure stable, nice alignment
  const getDeviceMapPosition = (device: POSMachine) => {
    // Map based on serial number configuration
    if (device.serialNumber === "HCPOS-2026-001") {
      return { x: 160, y: 140, landmark: "Crown Hotel" };
    }
    if (device.serialNumber === "HCPOS-2026-002") {
      return { x: 280, y: 180, landmark: "Hoima Cultural Lodge" };
    }
    if (device.serialNumber === "HCPOS-2026-003") {
      return { x: 240, y: 100, landmark: "Miika Eco Resort" };
    }
    if (device.serialNumber === "HCPOS-2026-004") {
      return { x: 80, y: 200, landmark: "Kontiki Hotel" };
    }
    // Default / dynamically spread additional devices slightly near center-east
    return { x: 175, y: 155, landmark: "Kijungu Hill Area" };
  };

  // Get hardcoded telemetry readings based on serial suffix for premium look
  const getTelemetry = (device: POSMachine) => {
    const serialSuffix = device.serialNumber.split("-").pop() || "001";
    const num = parseInt(serialSuffix, 10) || 1;
    
    const batteries = ["84%", "91%", "62%", "14%"];
    const signals = ["4G (Excellent)", "WiFi (Strong)", "3G (Fair)", "No Signal"];
    const temps = ["31°C", "33°C", "36°C", "27°C"];
    const sats = [11, 14, 8, 0];
    const storage = ["24%", "18%", "45%", "92%"];
    const batteryColors = ["text-emerald-500", "text-emerald-500", "text-amber-500", "text-rose-500"];
    
    const idx = (num - 1) % 4;
    return {
      battery: batteries[idx],
      signal: signals[idx],
      temp: temps[idx],
      sats: sats[idx],
      storage: storage[idx],
      batColor: batteryColors[idx]
    };
  };

  // Filter machines based on search query AND map active division filter
  const filteredDevices = devices.filter(device => {
    const matchesSearch = 
      device.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.imei.includes(searchQuery) ||
      device.simNumber.includes(searchQuery) ||
      getOfficerName(device.officerId).toLowerCase().includes(searchQuery.toLowerCase());
      
    if (activeDivisionFilter) {
      const div = getDeviceDivision(device);
      return matchesSearch && div === activeDivisionFilter;
    }
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Smart POS Hardware Fleet</h2>
          <p className="text-slate-500 text-sm">Register new android handheld machines, authorize SIM configurations, and track live telemetry</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> {showAddForm ? "Close Panel" : "Register Smart POS"}
          </button>
        )}
      </div>

      {/* 2. RBAC Warning */}
      {!canManage && (
        <div className="bg-amber-50 border border-amber-100 p-3.5 rounded-xl text-amber-800 flex items-start gap-2.5 text-xs">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold">Authorization Constraint:</span> Your current role (<strong>{currentRole}</strong>) is read-only for hardware allocation. Fleet provisioning requires Super Admin or Supervisor credentials.
          </div>
        </div>
      )}

      {/* 3. Register Device Form */}
      {showAddForm && canManage && (
        <div className="bg-slate-50 rounded-xl border border-slate-200/60 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">Smart Terminal Fleet Provisioning</h3>
          <form onSubmit={handleRegisterDevice} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">POS Serial Number</label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="e.g. HCPOS-2026-009"
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Device IMEI (15 digits)</label>
              <input
                type="text"
                value={imei}
                onChange={(e) => setImei(e.target.value)}
                placeholder="e.g. 863245100092..."
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">SIM Mobile Number</label>
              <input
                type="text"
                value={simNumber}
                onChange={(e) => setSimNumber(e.target.value)}
                placeholder="e.g. +256 781 999001"
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1">Assign Revenue Officer</label>
              <select
                value={officerId}
                onChange={(e) => setOfficerId(e.target.value)}
                className="w-full bg-white text-slate-800 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
              >
                <option value="">-- Leave Unassigned --</option>
                {officers.filter(o => !o.posMachineId).map(o => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            {formError && (
              <div className="md:col-span-4 text-red-600 text-xs font-semibold">
                {formError}
              </div>
            )}
            <div className="md:col-span-4 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition"
              >
                Approve & Register Hardware Key
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. SPLIT SCREEN: Live Vector Map (Left) & Devices Table (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: INTERACTIVE MAP AND TELEMETRY CARD */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
                  <Map className="w-4 h-4 text-emerald-600" /> Hoima Field Telemetry Map
                </h3>
                <p className="text-slate-400 text-xxs">Interactive visual monitoring of local municipal division limits</p>
              </div>
              <span className="text-[9px] font-mono font-bold bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded-lg">
                GIS Live
              </span>
            </div>

            {/* Map Interactive Layer Controls */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider mr-1">Layers:</span>
              <button 
                onClick={() => setShowGrid(!showGrid)}
                className={`px-2.5 py-1 rounded-lg text-xxs font-bold transition-all cursor-pointer ${
                  showGrid ? "bg-white text-slate-800 shadow-xxs border border-slate-200" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                🌐 Grid Coordinates
              </button>
              <button 
                onClick={() => setShowRoads(!showRoads)}
                className={`px-2.5 py-1 rounded-lg text-xxs font-bold transition-all cursor-pointer ${
                  showRoads ? "bg-white text-slate-800 shadow-xxs border border-slate-200" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                🛣️ Highways & Roads
              </button>
              <button 
                onClick={() => setShowLandmarks(!showLandmarks)}
                className={`px-2.5 py-1 rounded-lg text-xxs font-bold transition-all cursor-pointer ${
                  showLandmarks ? "bg-white text-slate-800 shadow-xxs border border-slate-200" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                🏨 Hotel Landmarks
              </button>
            </div>

            {/* SVG Interactive Map Container */}
            <div className="relative aspect-video lg:aspect-[4/3] bg-slate-50 rounded-xl border border-slate-100 overflow-hidden flex items-center justify-center p-2">
              <svg viewBox="0 0 400 350" className="w-full h-full text-slate-300 select-none">
                
                {/* Winding Kafu River / Water Canal */}
                <path 
                  d="M 10,20 Q 80,40 120,90 T 200,130 T 290,140 T 400,120" 
                  fill="none" 
                  stroke="#e0f2fe" 
                  strokeWidth="8" 
                  strokeLinecap="round" 
                  opacity="0.6"
                />
                <path 
                  d="M 10,20 Q 80,40 120,90 T 200,130 T 290,140 T 400,120" 
                  fill="none" 
                  stroke="#38bdf8" 
                  strokeWidth="1.5" 
                  strokeLinecap="round" 
                  opacity="0.3"
                />
                <text x="350" y="115" className="text-[6px] font-bold fill-sky-400 font-sans tracking-wide">River Kafu</text>

                {/* GIS Grid Coordinates */}
                {showGrid && (
                  <g stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2 4" opacity="0.15">
                    {/* Vertical Grid Lines */}
                    <line x1="50" y1="0" x2="50" y2="350" />
                    <line x1="100" y1="0" x2="100" y2="350" />
                    <line x1="150" y1="0" x2="150" y2="350" />
                    <line x1="200" y1="0" x2="200" y2="350" />
                    <line x1="250" y1="0" x2="250" y2="350" />
                    <line x1="300" y1="0" x2="300" y2="350" />
                    <line x1="350" y1="0" x2="350" y2="350" />

                    {/* Horizontal Grid Lines */}
                    <line x1="0" y1="50" x2="400" y2="50" />
                    <line x1="0" y1="100" x2="400" y2="100" />
                    <line x1="0" y1="150" x2="400" y2="150" />
                    <line x1="0" y1="200" x2="400" y2="200" />
                    <line x1="0" y1="250" x2="400" y2="250" />
                    <line x1="0" y1="300" x2="400" y2="300" />
                  </g>
                )}

                {showGrid && (
                  <g className="text-[6px] font-mono fill-slate-400 opacity-60">
                    <text x="5" y="55">1°25'00"N</text>
                    <text x="5" y="155">1°24'30"N</text>
                    <text x="5" y="255">1°24'00"N</text>
                    
                    <text x="95" y="345" textAnchor="middle">31°20'30"E</text>
                    <text x="195" y="345" textAnchor="middle">31°21'00"E</text>
                    <text x="295" y="345" textAnchor="middle">31°21'30"E</text>
                  </g>
                )}

                {/* Central Division (East) */}
                <path 
                  d="M 220,10 L 390,40 L 390,260 L 260,260 L 220,160 Z" 
                  fill={activeDivisionFilter === "Central Division" ? "rgba(16, 185, 129, 0.15)" : "rgba(241, 245, 249, 0.4)"}
                  stroke={activeDivisionFilter === "Central Division" ? "#10b981" : "#e2e8f0"}
                  strokeWidth={activeDivisionFilter === "Central Division" ? "2.5" : "1"}
                  className="transition-all duration-300 cursor-pointer hover:fill-emerald-500/5"
                  onClick={() => handleDivisionClick("Central Division")}
                />
                
                {/* Mparo Division (North-East) */}
                <path 
                  d="M 220,10 L 260,160 L 160,160 L 120,60 Z" 
                  fill={activeDivisionFilter === "Mparo Division" ? "rgba(14, 165, 233, 0.15)" : "rgba(241, 245, 249, 0.4)"}
                  stroke={activeDivisionFilter === "Mparo Division" ? "#0ea5e9" : "#e2e8f0"}
                  strokeWidth={activeDivisionFilter === "Mparo Division" ? "2.5" : "1"}
                  className="transition-all duration-300 cursor-pointer hover:fill-sky-500/5"
                  onClick={() => handleDivisionClick("Mparo Division")}
                />

                {/* Kahoora Division (Center / South) */}
                <path 
                  d="M 160,160 L 260,160 L 260,260 L 340,340 L 120,340 L 120,220 Z" 
                  fill={activeDivisionFilter === "Kahoora Division" ? "rgba(99, 102, 241, 0.15)" : "rgba(241, 245, 249, 0.4)"}
                  stroke={activeDivisionFilter === "Kahoora Division" ? "#6366f1" : "#e2e8f0"}
                  strokeWidth={activeDivisionFilter === "Kahoora Division" ? "2.5" : "1"}
                  className="transition-all duration-300 cursor-pointer hover:fill-indigo-500/5"
                  onClick={() => handleDivisionClick("Kahoora Division")}
                />

                {/* Busiisi Division (West) */}
                <path 
                  d="M 120,60 L 160,160 L 120,220 L 10,220 L 10,80 Z" 
                  fill={activeDivisionFilter === "Busiisi Division" ? "rgba(245, 158, 11, 0.15)" : "rgba(241, 245, 249, 0.4)"}
                  stroke={activeDivisionFilter === "Busiisi Division" ? "#f59e0b" : "#e2e8f0"}
                  strokeWidth={activeDivisionFilter === "Busiisi Division" ? "2.5" : "1"}
                  className="transition-all duration-300 cursor-pointer hover:fill-amber-500/5"
                  onClick={() => handleDivisionClick("Busiisi Division")}
                />

                {/* Map Labels */}
                <text x="315" y="110" className="text-[10px] font-bold fill-slate-400 pointer-events-none tracking-tight">Central Div</text>
                <text x="175" y="80" className="text-[10px] font-bold fill-slate-400 pointer-events-none tracking-tight">Mparo Div</text>
                <text x="175" y="235" className="text-[10px] font-bold fill-slate-400 pointer-events-none tracking-tight">Kahoora Div</text>
                <text x="35" y="140" className="text-[10px] font-bold fill-slate-400 pointer-events-none tracking-tight">Busiisi Div</text>

                {/* Major Roads Layer */}
                {showRoads && (
                  <g>
                    {/* Hoima Town Center Roundabout */}
                    <circle cx="190" cy="160" r="7" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2.5" />
                    
                    {/* Fort Portal Rd */}
                    <line x1="190" y1="167" x2="60" y2="340" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="190" y1="167" x2="60" y2="340" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
                    
                    {/* Kampala Rd */}
                    <line x1="196" y1="164" x2="340" y2="300" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="196" y1="164" x2="340" y2="300" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
                    
                    {/* Butiaba Rd */}
                    <line x1="190" y1="153" x2="190" y2="10" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="190" y1="153" x2="190" y2="10" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
                    
                    {/* Masindi Rd */}
                    <line x1="195" y1="155" x2="320" y2="60" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="195" y1="155" x2="320" y2="60" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
                    
                    {/* Road Labels */}
                    <text x="65" y="275" transform="rotate(-52 65 275)" className="text-[6px] font-mono font-bold fill-slate-400">Fort Portal Rd</text>
                    <text x="210" y="215" transform="rotate(45 210 215)" className="text-[6px] font-mono font-bold fill-slate-400">Kampala Rd</text>
                    <text x="177" y="45" transform="rotate(90 177 45)" className="text-[6px] font-mono font-bold fill-slate-400">Butiaba Rd</text>
                  </g>
                )}

                {/* Landmarks Layer */}
                {showLandmarks && (
                  <g opacity="0.95">
                    {/* Crown Hotel */}
                    <g className="cursor-pointer" onClick={() => {
                      const dev = devices.find(d => d.serialNumber === "HCPOS-2026-001");
                      if (dev) {
                        setSelectedDevice(dev);
                        addSimulatedLog("Map focused on Crown Hotel via landmark click");
                      }
                    }}>
                      <rect x="156" y="134" width="8" height="8" rx="1.5" fill="#475569" />
                      <polygon points="154,134 160,129 166,134" fill="#0f172a" />
                      <text x="160" y="149" textAnchor="middle" className="text-[7px] font-bold fill-slate-600 font-sans pointer-events-none">Crown Hotel</text>
                    </g>

                    {/* Hoima Cultural Lodge */}
                    <g className="cursor-pointer" onClick={() => {
                      const dev = devices.find(d => d.serialNumber === "HCPOS-2026-002");
                      if (dev) {
                        setSelectedDevice(dev);
                        addSimulatedLog("Map focused on Hoima Cultural Lodge via landmark click");
                      }
                    }}>
                      <rect x="276" y="174" width="8" height="8" rx="1.5" fill="#475569" />
                      <polygon points="274,174 280,169 286,174" fill="#0f172a" />
                      <text x="280" y="189" textAnchor="middle" className="text-[7px] font-bold fill-slate-600 font-sans pointer-events-none">Cultural Lodge</text>
                    </g>

                    {/* Miika Eco Resort */}
                    <g className="cursor-pointer" onClick={() => {
                      const dev = devices.find(d => d.serialNumber === "HCPOS-2026-003");
                      if (dev) {
                        setSelectedDevice(dev);
                        addSimulatedLog("Map focused on Miika Eco Resort via landmark click");
                      }
                    }}>
                      <rect x="236" y="94" width="8" height="8" rx="1.5" fill="#475569" />
                      <polygon points="234,94 240,89 246,94" fill="#0f172a" />
                      <text x="240" y="109" textAnchor="middle" className="text-[7px] font-bold fill-slate-600 font-sans pointer-events-none">Miika Resort</text>
                    </g>

                    {/* Kontiki Hotel */}
                    <g className="cursor-pointer" onClick={() => {
                      const dev = devices.find(d => d.serialNumber === "HCPOS-2026-004");
                      if (dev) {
                        setSelectedDevice(dev);
                        addSimulatedLog("Map focused on Kontiki Hotel via landmark click");
                      }
                    }}>
                      <rect x="76" y="194" width="8" height="8" rx="1.5" fill="#475569" />
                      <polygon points="74,194 80,189 86,194" fill="#0f172a" />
                      <text x="80" y="209" textAnchor="middle" className="text-[7px] font-bold fill-slate-600 font-sans pointer-events-none">Kontiki Hotel</text>
                    </g>

                    {/* Kijungu Hill Area */}
                    <g>
                      <circle cx="175" cy="155" r="3" fill="#cbd5e1" />
                      <text x="175" y="165" textAnchor="middle" className="text-[7px] font-semibold fill-slate-400 font-sans pointer-events-none">Kijungu Hill</text>
                    </g>
                  </g>
                )}

                {/* Device Pins */}
                {devices.map((device) => {
                  const pos = getDeviceMapPosition(device);
                  const isSelected = selectedDevice?.id === device.id;
                  const isPinged = pingedDeviceId === device.id;
                  
                  // Pin Color logic
                  let pinColor = "#10b981"; // Online
                  if (device.status === "offline") pinColor = "#64748b";
                  if (device.status === "lost") pinColor = "#f43f5e";
                  if (device.status === "maintenance") pinColor = "#f59e0b";

                  const shortCode = device.serialNumber.split("-").pop() || "00";

                  return (
                    <g 
                      key={device.id} 
                      className="cursor-pointer group/pin" 
                      onClick={() => setSelectedDevice(device)}
                      transform={`translate(${pos.x}, ${pos.y})`}
                    >
                      {/* Interactive Touch Target */}
                      <circle cx="0" cy="-14" r="14" fill="transparent" />

                      {/* Radar Waves / Ripple Animation for pinging or active selected state */}
                      {(isPinged || (isSelected && device.status === "online")) && (
                        <circle 
                          cx="0" 
                          cy="-14" 
                          r={isPinged ? "22" : "14"} 
                          fill="none" 
                          stroke={pinColor} 
                          strokeWidth="2"
                          className={isPinged ? "animate-[ping_1.5s_infinite]" : "animate-pulse"}
                          opacity="0.4"
                        />
                      )}

                      {/* Map Pin Path pointing to exactly (0, 0) */}
                      <path 
                        d="M 0,0 C -4,-6 -8,-12 -8,-16 C -8,-21 -4,-25 0,-25 C 4,-25 8,-21 8,-16 C 8,-12 4,-6 0,0 Z" 
                        fill={pinColor}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="transition-all duration-200 drop-shadow-sm group-hover/pin:scale-110 origin-bottom"
                      />

                      {/* Inner dot of map pin */}
                      <circle 
                        cx="0" 
                        cy="-16" 
                        r="2.5" 
                        fill="#ffffff"
                      />

                      {/* Micro Badge for the device numeric code (e.g. 001, 002) for immediate identification */}
                      <g transform="translate(10, -18)">
                        <rect 
                          x="-2" 
                          y="-7" 
                          width="16" 
                          height="10" 
                          rx="3" 
                          fill="rgba(15, 23, 42, 0.85)" 
                          stroke="rgba(255, 255, 255, 0.15)"
                          strokeWidth="0.5"
                        />
                        <text 
                          x="6" 
                          y="1" 
                          textAnchor="middle" 
                          className="text-[6px] font-mono font-extrabold fill-white"
                        >
                          {shortCode}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Map Legend Keys (Horizontal Row, outside the map SVG) */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xxs">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[9px] font-mono">LEGEND KEYS:</span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white shadow-xxs"></span>
                  <span>Online (Active)</span>
                </div>
                <div className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500 border border-white shadow-xxs"></span>
                  <span>Offline Client</span>
                </div>
                <div className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white shadow-xxs"></span>
                  <span>Maintenance</span>
                </div>
                <div className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-white shadow-xxs"></span>
                  <span>Lost / Stolen</span>
                </div>
              </div>
            </div>

            {/* Clear Division Filter Indicator */}
            {activeDivisionFilter && (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2 text-xxs">
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                  <Filter className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                  <span>Focused: {activeDivisionFilter}</span>
                </div>
                <button 
                  onClick={() => handleDivisionClick("")} 
                  className="font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
                >
                  Clear Map Filter
                </button>
              </div>
            )}
          </div>

          {/* TELEMETRY DATA PANEL (Dynamically rendered if selected) */}
          {selectedDevice ? (
            (() => {
              const telemetry = getTelemetry(selectedDevice);
              const offObj = getOfficer(selectedDevice.officerId);
              const isPinging = pingedDeviceId === selectedDevice.id;
              
              return (
                <div className="bg-white rounded-2xl border-2 border-emerald-500/30 p-5 shadow-sm space-y-4 animate-scale-in">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-mono font-black text-slate-800">{selectedDevice.serialNumber}</span>
                        {getStatusBadge(selectedDevice.status)}
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">IMEI: {selectedDevice.imei}</span>
                    </div>
                    <button 
                      onClick={() => setSelectedDevice(null)}
                      className="text-xs font-bold text-slate-400 hover:text-slate-600"
                    >
                      Dismiss
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="border border-slate-100 rounded-xl p-3 bg-slate-50/50 flex items-center gap-2.5">
                      <Battery className={`w-4 h-4 ${telemetry.batColor}`} />
                      <div>
                        <span className="text-slate-400 text-[9px] block font-bold uppercase">BATTERY STATUS</span>
                        <span className="text-xs font-extrabold text-slate-800">{telemetry.battery}</span>
                      </div>
                    </div>
                    <div className="border border-slate-100 rounded-xl p-3 bg-slate-50/50 flex items-center gap-2.5">
                      <Wifi className="w-4 h-4 text-sky-500" />
                      <div>
                        <span className="text-slate-400 text-[9px] block font-bold uppercase">SIGNAL LEVEL</span>
                        <span className="text-xs font-extrabold text-slate-800">{telemetry.signal}</span>
                      </div>
                    </div>
                    <div className="border border-slate-100 rounded-xl p-3 bg-slate-50/50 flex items-center gap-2.5">
                      <Compass className="w-4 h-4 text-purple-500" />
                      <div>
                        <span className="text-slate-400 text-[9px] block font-bold uppercase">GNSS SATELLITES</span>
                        <span className="text-xs font-extrabold text-slate-800">{telemetry.sats} Locked</span>
                      </div>
                    </div>
                    <div className="border border-slate-100 rounded-xl p-3 bg-slate-50/50 flex items-center gap-2.5">
                      <Cpu className="w-4 h-4 text-rose-500" />
                      <div>
                        <span className="text-slate-400 text-[9px] block font-bold uppercase">CORE TELEMETRY</span>
                        <span className="text-xs font-extrabold text-slate-800">{telemetry.temp} Temp</span>
                      </div>
                    </div>
                  </div>

                  {/* Officer Info mapping */}
                  <div className="border-t border-slate-100 pt-3.5 space-y-2">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Assigned Dispatcher</span>
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-extrabold text-slate-800 block">{getOfficerName(selectedDevice.officerId)}</span>
                        <span className="text-slate-400 text-xxs block">{getDeviceDivision(selectedDevice)} — {offObj?.parish || "Unassigned Zone"}</span>
                      </div>
                      {offObj?.phone && (
                        <span className="text-slate-600 font-mono bg-slate-100 border border-slate-200 rounded px-2 py-0.5 font-bold">
                          {offObj.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action row */}
                  <div className="pt-2 space-y-2">
                    <button
                      onClick={() => handlePingDevice(selectedDevice.id, selectedDevice.serialNumber)}
                      disabled={isPinging || selectedDevice.status === "offline"}
                      className={`w-full py-2 rounded-xl text-xs font-extrabold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5 ${
                        isPinging
                          ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                          : selectedDevice.status === "offline"
                          ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isPinging ? "animate-spin" : ""}`} />
                      {isPinging ? "Pinging Handheld Client..." : "Request Live GPS Ping"}
                    </button>

                    <button
                      onClick={() => setDetailPOS(selectedDevice)}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-xl text-xs transition border border-slate-200/80 flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" /> View Full Profile & Ledger
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="bg-slate-50 rounded-2xl border border-slate-200/50 p-6 text-center space-y-2.5">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <MapPin className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <h4 className="font-bold text-slate-700 text-xs">Live Device Selection</h4>
                <p className="text-slate-400 text-xxs max-w-[280px] mx-auto mt-0.5">Click a terminal pin on the map or select a row in the fleet ledger table to review telemetry sensor streams, location, and battery level.</p>
              </div>
            </div>
          )}

          {/* SIMULATED PING HANDSHAKE LOGS */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 font-mono text-[10px] text-slate-300 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
              <span className="font-bold text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Satellite Sync Streams
              </span>
              <span className="text-slate-500 font-semibold uppercase text-[9px]">GSO-8 GPS</span>
            </div>
            <div className="space-y-1.5 max-h-[105px] overflow-y-auto scrollbar-none">
              {simulatedLogs.map((log, i) => (
                <div key={i} className="truncate">
                  <span className="text-slate-500">SYS_OUT:</span> {log}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: FLEET TABLE AND FILTERS */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl w-fit border border-slate-200/60 shadow-2xs">
            <button
              onClick={() => setHandoverTab("devices")}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                handoverTab === "devices"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Smartphone className="w-4 h-4 text-emerald-600" />
              <span>POS Terminal Fleet</span>
            </button>
            <button
              onClick={() => setHandoverTab("handovers")}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                handoverTab === "handovers"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Coins className="w-4 h-4 text-amber-500" />
              <span>Daily Cash Handovers</span>
              {handovers.filter(h => h.status === "Pending").length > 0 && (
                <span className="bg-amber-500 text-white font-mono text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {handovers.filter(h => h.status === "Pending").length}
                </span>
              )}
            </button>
          </div>

          {handoverTab === "devices" ? (
            <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
            
            {/* Filter and search bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-grow max-w-sm">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Search IMEI, Serial, or Officer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs bg-white text-slate-800 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 placeholder:text-slate-400 font-medium"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-xxs font-bold uppercase">FLEET TOTAL: {filteredDevices.length} / {devices.length}</span>
              </div>
            </div>

            {/* Fleet Ledger Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-700 font-extrabold uppercase text-[10px] tracking-wider">
                    <th className="p-3">SERIAL KEY</th>
                    <th className="p-3">IMEI Telemetry</th>
                    <th className="p-3">ASSIGNED FIELD OFFICER</th>
                    <th className="p-3">DIVISION</th>
                    <th className="p-3">STATUS</th>
                    <th className="p-3 font-mono text-right">LAST SYNC</th>
                    <th className="p-3 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                  {filteredDevices.map((device) => {
                    const isSelected = selectedDevice?.id === device.id;
                    const div = getDeviceDivision(device);
                    return (
                      <tr 
                        key={device.id} 
                        onClick={() => setSelectedDevice(device)}
                        className={`hover:bg-slate-50/50 cursor-pointer transition-all duration-150 ${
                          isSelected ? "bg-emerald-50/50 border-l-4 border-emerald-500 font-medium" : ""
                        }`}
                      >
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 text-slate-800 font-bold font-mono rounded-lg text-xxs shadow-xxs">
                            <Smartphone className="w-3.5 h-3.5 text-emerald-600" /> {device.serialNumber}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-400 text-xxs">{device.imei}</td>
                        <td className="p-3 font-semibold text-slate-800">
                           {getOfficerName(device.officerId)}
                        </td>
                        <td className="p-3">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            div === "Central Division" ? "bg-emerald-50 text-emerald-700" :
                            div === "Kahoora Division" ? "bg-indigo-50 text-indigo-700" :
                            div === "Mparo Division" ? "bg-sky-50 text-sky-700" :
                            div === "Busiisi Division" ? "bg-amber-50 text-amber-700" :
                            "bg-slate-50 text-slate-600"
                          }`}>
                            {div}
                          </span>
                        </td>
                        <td className="p-3">{getStatusBadge(device.status)}</td>
                        <td className="p-3 font-mono text-slate-400 text-right text-xxs">
                          {device.lastSync ? new Date(device.lastSync).toLocaleTimeString() : "Never synced"}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailPOS(device);
                            }}
                            className="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xxs transition border border-slate-200 inline-flex items-center gap-1 cursor-pointer shadow-3xs"
                            title="View POS Profile & Transaction Ledger"
                          >
                            <Eye className="w-2.5 h-2.5 text-slate-500" /> View History
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredDevices.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400 text-xs font-medium">
                        No POS machines match the criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* HANDOVERS LEDGER VIEW */
            <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden space-y-4 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-800 tracking-tight">Daily Cash Handovers & Closed Sessions</h3>
                  <p className="text-slate-500 text-xxs mt-0.5">Approve, track, and audit revenue collector daily closed bags and terminal resets.</p>
                </div>
                {canManage && handovers.filter(h => h.status === "Pending").length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 text-xxs font-extrabold text-amber-800 flex items-center gap-1.5 shrink-0 animate-pulse">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>{handovers.filter(h => h.status === "Pending").length} handovers awaiting approval</span>
                  </div>
                )}
              </div>

              {handovers.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Coins className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold">No Handover Records Logged</p>
                  <p className="text-xxs max-w-sm mx-auto font-sans">Once revenue officers submit daily cash bag closing, they will appear here for supervisor approval and device reset auditing.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/60 font-bold text-slate-700">
                        <th className="p-3 uppercase text-[10px] tracking-wider">Submitted</th>
                        <th className="p-3 uppercase text-[10px] tracking-wider">POS Device</th>
                        <th className="p-3 uppercase text-[10px] tracking-wider">Revenue Officer</th>
                        <th className="p-3 uppercase text-[10px] tracking-wider">Expected Cash</th>
                        <th className="p-3 uppercase text-[10px] tracking-wider">Handed Over</th>
                        <th className="p-3 uppercase text-[10px] tracking-wider">Discrepancy</th>
                        <th className="p-3 uppercase text-[10px] tracking-wider">Status</th>
                        <th className="p-3 uppercase text-[10px] tracking-wider text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                      {handovers.map((h) => {
                        return (
                          <tr key={h.id} className="hover:bg-slate-50/40">
                            <td className="p-3 font-mono text-xxs text-slate-500">
                              {new Date(h.handoverDate).toLocaleString()}
                            </td>
                            <td className="p-3 font-mono font-bold text-slate-800 text-xxs">
                              {h.posMachineId}
                            </td>
                            <td className="p-3 font-semibold text-slate-800">
                              {h.officerName}
                            </td>
                            <td className="p-3 font-mono font-bold">
                              UGX {h.amountExpected.toLocaleString()}
                            </td>
                            <td className="p-3 font-mono font-bold">
                              UGX {h.amountHandedOver.toLocaleString()}
                            </td>
                            <td className="p-3 font-mono">
                              <span className={h.difference === 0 ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>
                                UGX {h.difference.toLocaleString()}
                              </span>
                            </td>
                            <td className="p-3">
                              {h.status === "Approved" ? (
                                <span className="inline-flex items-center px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded font-bold text-[9px] uppercase tracking-wider">
                                  Approved
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-700 rounded font-bold text-[9px] uppercase tracking-wider animate-pulse">
                                  Pending
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              {h.status === "Pending" ? (
                                canManage ? (
                                  <button
                                    onClick={() => handleApproveHandover(h.id)}
                                    disabled={handoverSubmitting}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 text-white disabled:text-slate-400 font-bold rounded-xl text-xxs transition border-none cursor-pointer shadow-3xs inline-flex items-center gap-1"
                                    title="Approve Handover & Reset POS for tomorrow"
                                  >
                                    {handoverSubmitting ? <RefreshCw className="w-2.5 h-2.5 animate-spin" /> : <ShieldCheck className="w-2.5 h-2.5" />}
                                    <span>Approve & Reset</span>
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-400 italic font-medium">Awaiting Supervisor</span>
                                )
                              ) : (
                                <div className="text-[10px] text-slate-400 font-mono space-y-0.5">
                                  <p className="font-semibold text-slate-500">Approved By {h.approvedBy}</p>
                                  <p className="text-[9px]">{h.approvedAt ? new Date(h.approvedAt).toLocaleDateString() : ""}</p>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
        
      </div>

      {/* 5. POS Profile and Sync Ledger Modal */}
      {detailPOS && (() => {
        // Filter transactions collected via this machine
        const txs = allTransactions.filter(
          t => t.posMachineId === detailPOS.serialNumber || t.posMachineIdDb === detailPOS.id
        );

        const telemetry = getTelemetry(detailPOS);
        const officer = getOfficer(detailPOS.officerId);

        // Metrics
        const completedTxs = txs.filter(t => t.status === "Completed");
        const totalRevenue = completedTxs.reduce((sum, t) => sum + t.amount, 0);
        const lastTx = txs.length > 0 
          ? [...txs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0] 
          : null;
        const pendingSyncCount = txs.filter(t => !t.syncedToIras && t.status === "Completed").length;

        const fmtUGX = (val: number) => {
          return "UGX " + val.toLocaleString();
        };

        return (
          <div 
            onClick={() => setDetailPOS(null)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in cursor-pointer"
          >
            <div 
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl max-w-4xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] cursor-default"
            >
              {/* Header */}
              <div className="bg-slate-50 p-5 border-b border-slate-200 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-100">
                    <Smartphone className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                      {detailPOS.serialNumber}
                      {getStatusBadge(detailPOS.status)}
                    </h3>
                    <p className="text-slate-400 font-mono text-xxs">IMEI: {detailPOS.imei} | SIM Number: {detailPOS.simNumber}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setDetailPOS(null)}
                  className="text-slate-500 hover:text-slate-700 font-bold text-xs px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 transition cursor-pointer shadow-3xs"
                >
                  Close Profile
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-grow bg-slate-50/30">
                
                {/* 1. Terminal Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Card 1: Handheld Device Specs */}
                  <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-3 shadow-3xs">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <Cpu className="w-3.5 h-3.5 text-emerald-600" /> Terminal Hardware Specs
                    </h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Core Temp:</span>
                        <span className="font-mono font-bold text-slate-800">{telemetry.temp}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Battery Level:</span>
                        <span className={`font-mono font-bold ${telemetry.batColor}`}>{telemetry.battery}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Signal Strength:</span>
                        <span className="font-mono font-bold text-slate-800">{telemetry.signal}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Dispatcher Mapping */}
                  <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-3 shadow-3xs">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <User className="w-3.5 h-3.5 text-emerald-600" /> Assigned Dispatch Officer
                    </h4>
                    {officer ? (
                      <div className="space-y-1.5 text-xs">
                        <span className="font-extrabold text-slate-800 block">{officer.name}</span>
                        <span className="text-slate-400 text-xxs block">{officer.division} — {officer.parish}</span>
                        <span className="text-slate-600 font-mono bg-slate-50 border border-slate-200/50 px-2 py-0.5 rounded block w-fit font-bold mt-1">
                          {officer.phone}
                        </span>
                      </div>
                    ) : (
                      <div className="text-slate-400 italic text-xxs py-2">
                        No field revenue officer is currently assigned to this terminal.
                      </div>
                    )}
                  </div>

                  {/* Card 3: GPS & Satellite Telemetry */}
                  <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-3 shadow-3xs">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <Globe className="w-3.5 h-3.5 text-emerald-600" /> GPS Spatial Sync
                    </h4>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400 font-medium">Satellites:</span>
                        <span className="font-mono font-bold text-slate-800">{telemetry.sats} Locked</span>
                      </div>
                      {detailPOS.lat && detailPOS.lng ? (
                        <span className="text-xs font-mono text-slate-700 bg-emerald-50/50 border border-emerald-100/60 px-2.5 py-1 rounded-lg block w-fit flex items-center gap-1 font-bold">
                          <MapPin className="w-3 h-3 text-emerald-500 shrink-0" /> {detailPOS.lat}, {detailPOS.lng}
                        </span>
                      ) : (
                        <span className="text-xxs font-semibold text-amber-600 bg-amber-50 border border-amber-100 px-2 py-1 rounded-lg block w-fit">
                          No active GPS coordinates
                        </span>
                      )}
                    </div>
                  </div>

                </div>

                {/* 2. Collection Metrics Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {/* Metric 1 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Revenue Processed</span>
                    <span className="text-lg font-black text-emerald-700 block mt-1">{fmtUGX(totalRevenue)}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">Completed receipts</span>
                  </div>

                  {/* Metric 2 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Receipts Transmitted</span>
                    <span className="text-lg font-black text-slate-800 block mt-1">{completedTxs.length} <span className="text-xs text-slate-400 font-bold">issued</span></span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">{txs.filter(t => t.status === "Cancelled").length} voided/cancelled</span>
                  </div>

                  {/* Metric 3 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">IRAS Upload Status</span>
                    <span className="text-lg font-black text-slate-800 block mt-1">
                      {completedTxs.length > 0 
                        ? `${Math.round(((completedTxs.length - pendingSyncCount) / completedTxs.length) * 100)}%`
                        : "100%"
                      }
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">{pendingSyncCount} receipts pending sync</span>
                  </div>

                  {/* Metric 4 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Sync Activity</span>
                    <span className="text-xs font-black text-slate-800 block mt-2">
                      {detailPOS.lastSync ? new Date(detailPOS.lastSync).toLocaleString() : "Never synced"}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">Sync heartbeat</span>
                  </div>
                </div>

                {/* --- DAILY CLOSING, HANDOVER & DEVICE RESET PORTAL --- */}
                {(() => {
                  const lastResetTime = detailPOS.lastResetAt ? new Date(detailPOS.lastResetAt).getTime() : 0;
                  const sessionTxs = txs.filter(t => new Date(t.timestamp).getTime() > lastResetTime && t.status === "Completed");
                  const sessionCashExpected = sessionTxs.filter(t => t.paymentMethod === "Cash").reduce((sum, t) => sum + t.amount, 0);
                  const sessionTotalExpected = sessionTxs.reduce((sum, t) => sum + t.amount, 0);
                  const deviceHandovers = handovers.filter(h => h.posMachineId === detailPOS.serialNumber);

                  return (
                    <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4 shadow-3xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                        <div className="flex items-center gap-2">
                          <div className="p-2 bg-amber-50 rounded-xl border border-amber-200">
                            <Coins className="w-4 h-4 text-amber-600" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-slate-800 tracking-tight uppercase">Daily Cash Handover & Reset Portal</h4>
                            <p className="text-[10px] text-slate-500 font-medium">Reconcile field cash collections and close daily terminals.</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] font-mono font-bold text-slate-400 block uppercase">LAST SESSION CLOSING</span>
                          <span className="text-xs font-mono font-black text-slate-700 bg-white border border-slate-200/60 rounded-md px-2 py-0.5">
                            {detailPOS.lastResetAt ? new Date(detailPOS.lastResetAt).toLocaleString() : "Never closed/reset"}
                          </span>
                        </div>
                      </div>

                      {/* Calculations & Summary Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Expected Cash */}
                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Expected Cash Handover</span>
                          <span className="text-base font-black text-slate-800 block">{fmtUGX(sessionCashExpected)}</span>
                          <span className="text-[9px] text-slate-400 font-medium block">Sum of Cash receipts since last reset</span>
                        </div>

                        {/* Expected Mobile Money / Card */}
                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Direct Digital Collections</span>
                          <span className="text-base font-black text-slate-600 block">{fmtUGX(sessionTotalExpected - sessionCashExpected)}</span>
                          <span className="text-[9px] text-slate-400 font-medium block">Card & Mobile Money (no physical handover)</span>
                        </div>

                        {/* Total Session Collections */}
                        <div className="bg-white border border-emerald-100 rounded-xl p-3.5 space-y-1 bg-emerald-50/20">
                          <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest block">Total Session Collections</span>
                          <span className="text-base font-black text-emerald-700 block">{fmtUGX(sessionTotalExpected)}</span>
                          <span className="text-[9px] text-emerald-600/70 font-medium block">All channels combined</span>
                        </div>
                      </div>

                      {/* Active Handovers status or Form */}
                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                        {/* Success/Error message banner */}
                        {handoverMessage && (
                          <div className={`p-3 rounded-lg text-xxs font-semibold flex items-center gap-2 ${
                            handoverMessage.type === "success" ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-rose-50 text-rose-800 border border-rose-100"
                          }`}>
                            {handoverMessage.type === "success" ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                            <span>{handoverMessage.text}</span>
                          </div>
                        )}

                        {/* If there is a pending handover for this machine */}
                        {(() => {
                          const pendingHo = deviceHandovers.find(h => h.status === "Pending");
                          if (pendingHo) {
                            return (
                              <div className="space-y-3.5">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50/50 border border-amber-100 rounded-xl p-3.5">
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-extrabold text-[9px] uppercase tracking-wider">Awaiting Supervisor Approval</span>
                                    <p className="text-xs font-extrabold text-slate-800 mt-1">Cash Handover Pending: {pendingHo.officerName}</p>
                                    <div className="text-[10px] text-slate-500 font-mono space-y-0.5">
                                      <p>• Expected Cash: {fmtUGX(pendingHo.amountExpected)}</p>
                                      <p>• Handed Over Amount: {fmtUGX(pendingHo.amountHandedOver)}</p>
                                      <p>• Discrepancy: <span className={pendingHo.difference === 0 ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>{fmtUGX(pendingHo.difference)}</span></p>
                                      <p>• Submitted Date: {new Date(pendingHo.handoverDate).toLocaleString()}</p>
                                    </div>
                                  </div>

                                  {/* Action Buttons for Supervisor */}
                                  {canManage ? (
                                    <button
                                      type="button"
                                      onClick={() => handleApproveHandover(pendingHo.id)}
                                      disabled={handoverSubmitting}
                                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
                                    >
                                      {handoverSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                                      <span>Approve Handover & Reset Terminal</span>
                                    </button>
                                  ) : (
                                    <div className="text-[10px] font-bold text-amber-600 bg-white border border-amber-200 px-3 py-1.5 rounded-lg w-fit shrink-0">
                                      Contact supervisor to approve handover
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          }

                          // If no pending handover, but cash collections exist
                          if (sessionCashExpected > 0) {
                            return (
                              <div className="space-y-3">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                  <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Initiate Handover Submission</h5>
                                  <span className="text-[9px] font-mono font-bold text-slate-400">SESSION NOT YET SUBMITTED</span>
                                </div>
                                
                                <div className="flex flex-col sm:flex-row items-end gap-3.5">
                                  <div className="flex-grow space-y-1.5 w-full">
                                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Actual Physical Cash Handed Over (UGX)</label>
                                    <div className="relative">
                                      <Coins className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                      <input
                                        type="number"
                                        placeholder={sessionCashExpected.toString()}
                                        value={amountHandedOver}
                                        onChange={(e) => setAmountHandedOver(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-mono font-bold text-slate-800 outline-none focus:bg-white focus:border-emerald-500 transition shadow-inner"
                                      />
                                    </div>
                                    <p className="text-[9px] text-slate-400 font-medium font-sans">Leave empty or specify the exact cash amount handed over. If there is a discrepancy, the supervisor will flag it upon approval.</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      // Default to expected if left blank
                                      const amt = amountHandedOver ? amountHandedOver : sessionCashExpected.toString();
                                      handleSubmitHandover(detailPOS.serialNumber);
                                    }}
                                    disabled={handoverSubmitting}
                                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition shadow-sm h-9 cursor-pointer shrink-0 w-full sm:w-auto justify-center disabled:opacity-50"
                                  >
                                    {handoverSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Coins className="w-3.5 h-3.5" />}
                                    <span>Submit Handover</span>
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          // If session cash is 0
                          return (
                            <div className="text-center py-4 text-slate-400 space-y-1">
                              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto animate-pulse" />
                              <p className="text-xxs font-bold text-slate-600">No Cash Collections Outstanding</p>
                              <p className="text-[10px] text-slate-400">All collected revenue on this device is either electronic (Card/Mobile MM) or has already been successfully approved and closing-reset.</p>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Device Handover Ledger Logs */}
                      {deviceHandovers.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Past Handover & Closing History</span>
                          <div className="max-h-[140px] overflow-y-auto border border-slate-200/60 rounded-xl overflow-hidden bg-white">
                            <table className="w-full text-left text-[10px]">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200/60 font-bold text-slate-700">
                                  <th className="p-2">Date</th>
                                  <th className="p-2">Officer</th>
                                  <th className="p-2">Expected</th>
                                  <th className="p-2">Handed Over</th>
                                  <th className="p-2">Discrepancy</th>
                                  <th className="p-2">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
                                {deviceHandovers.map((h) => (
                                  <tr key={h.id} className="hover:bg-slate-50/50">
                                    <td className="p-2">{new Date(h.handoverDate).toLocaleDateString()}</td>
                                    <td className="p-2 font-sans font-medium text-slate-700">{h.officerName}</td>
                                    <td className="p-2">UGX {h.amountExpected.toLocaleString()}</td>
                                    <td className="p-2">UGX {h.amountHandedOver.toLocaleString()}</td>
                                    <td className="p-2">
                                      <span className={h.difference === 0 ? "text-emerald-600 font-bold" : h.difference > 0 ? "text-blue-600 font-bold" : "text-rose-600 font-bold"}>
                                        UGX {h.difference.toLocaleString()}
                                      </span>
                                    </td>
                                    <td className="p-2">
                                      {h.status === "Approved" ? (
                                        <span className="inline-flex items-center px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded font-bold text-[8px] uppercase">Approved</span>
                                      ) : (
                                        <span className="inline-flex items-center px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded font-bold text-[8px] uppercase animate-pulse">Pending</span>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* 3. Transaction History Ledger */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-slate-800 tracking-tight uppercase flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-emerald-600" /> Terminal Revenue Collection History
                    </h4>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-full">
                      Total Packets: {txs.length}
                    </span>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-sm">
                    <div className="max-h-[300px] overflow-y-auto">
                      {txs.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 space-y-2">
                          <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
                          <p className="text-xs font-bold">No Collections Logged on this POS</p>
                          <p className="text-xxs">This hardware terminal has not yet recorded any tax payment collections in the current session.</p>
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200/60 text-slate-800 font-bold sticky top-0 z-10">
                              <th className="p-3 text-xxs tracking-wider uppercase">Receipt #</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">Date & Time</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">Taxpayer (Hotel)</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">Method</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">Amount</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">IRAS Sync</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                            {txs.map((tx) => (
                              <tr key={tx.id} className="hover:bg-slate-50/50">
                                <td className="p-3 font-mono font-bold text-emerald-600 text-xxs">
                                  {tx.receiptNumber}
                                </td>
                                <td className="p-3 font-mono text-xxs text-slate-500">
                                  {new Date(tx.timestamp).toLocaleString()}
                                </td>
                                <td className="p-3 font-semibold text-slate-700 text-xxs">
                                  {tx.hotelName}
                                </td>
                                <td className="p-3">
                                  <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold text-[10px]">
                                    {tx.paymentMethod}
                                  </span>
                                </td>
                                <td className="p-3 font-mono font-bold text-slate-800 text-xs">
                                  UGX {tx.amount.toLocaleString()}
                                </td>
                                <td className="p-3">
                                  {tx.syncedToIras ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-600 font-extrabold text-[10px] uppercase">
                                      <CheckCircle2 className="w-3 h-3" /> Synced
                                    </span>
                                  ) : tx.status === "Cancelled" ? (
                                    <span className="text-slate-400 italic font-medium text-[10px]">N/A Voided</span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-amber-500 font-extrabold text-[10px] uppercase animate-pulse">
                                      <RefreshCw className="w-3 h-3 animate-spin" /> Pending
                                    </span>
                                  )}
                                </td>
                                <td className="p-3">
                                  {tx.status === "Completed" ? (
                                    <span className="inline-flex items-center px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded font-bold text-[9px] uppercase">
                                      Completed
                                    </span>
                                  ) : tx.status === "Cancelled" ? (
                                    <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 text-rose-600 rounded font-bold text-[9px] uppercase">
                                      Voided
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-500 rounded font-bold text-[9px] uppercase">
                                      {tx.status}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}

