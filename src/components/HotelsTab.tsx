/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  PlusCircle, Search, MapPin, Eye, ShieldAlert, CheckCircle, 
  RefreshCw, AlertCircle, FileText, CheckCircle2, Calendar, 
  User, Hash, Coins, Clock, Globe, Award 
} from "lucide-react";
import { Hotel, UserRole, Transaction } from "../types";
import { createBusiness, getBusinesses, updateBusinessStatus } from "../services/businessService";
import { getTransactions } from "../services/invoiceService";

export default function HotelsTab({ 
  currentRole, 
  triggerRefresh, 
  onActionComplete 
}: { 
  currentRole: UserRole; 
  triggerRefresh: number; 
  onActionComplete: () => void; 
}) {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Form states
  const [name, setName] = useState("");
  const [tin, setTin] = useState("");
  const [owner, setOwner] = useState("");
  const [phone, setPhone] = useState("");
  const [division, setDivision] = useState("Kahoora Division");
  const [parish, setParish] = useState("");
  const [lat, setLat] = useState("1.4335");
  const [lng, setLng] = useState("31.3491");
  const [formError, setFormError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const [hotelsData, txsData] = await Promise.all([getBusinesses(), getTransactions()]);
      setHotels(hotelsData);
      setAllTransactions(txsData);
    } catch (err) {
      console.error("Error fetching hotels or transactions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [triggerRefresh]);

  const handleRegisterHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name || !tin || !owner || !phone || !parish) {
      setFormError("All fields including Parish are mandatory.");
      return;
    }

    try {
      await createBusiness({
        name,
        tin,
        owner,
        phone,
        division,
        parish,
        lat: Number(lat),
        lng: Number(lng),
        license: `H-${Date.now()}`,
        status: "active"
      } as Hotel);

      setName("");
      setTin("");
      setOwner("");
      setPhone("");
      setParish("");
      setLat("1.4335");
      setLng("31.3491");
      setShowAddForm(false);
      onActionComplete();
      await fetchData();
    } catch (err: any) {
      setFormError(err.message || "An error occurred.");
    }
  };

  const toggleHotelStatus = async (id: string, currentStatus: "active" | "suspended") => {
    const newStatus = currentStatus === "active" ? "suspended" : "active";
    try {
      await updateBusinessStatus(id, newStatus);
      onActionComplete();
      await fetchData();
    } catch (err) {
      console.error("Error updating hotel status:", err);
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

  // Filter hotels based on search term (TIN or Hotel Name)
  const filteredHotels = hotels.filter(h => 
    h.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    h.tin.includes(searchTerm) ||
    h.owner.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Hotel Taxpayers Registry</h2>
          <p className="text-slate-500 text-xs">Review Uganda Revenue Authority TINs, verify licenses, and log spatial coordinates</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="mt-4 md:mt-0 flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition shadow-sm cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> {showAddForm ? "Cancel Entry" : "Register Hotel Taxpayer"}
          </button>
        )}
      </div>

      {/* 2. RBAC Alert */}
      {!canManage && (
        <div className="bg-amber-50/70 border border-amber-200/50 p-4 rounded-xl text-amber-800 flex items-start gap-2.5 text-xs animate-fade-in shadow-xs">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold">Security Level: Read-Only.</span> Your assigned role (<strong>{currentRole}</strong>) restricts creation of new taxpayer accounts. Registry amendments are reserved for Super Admin and Supervisors.
          </div>
        </div>
      )}

      {/* 3. Register Taxpayer Form */}
      {showAddForm && canManage && (
        <div className="bg-slate-50 rounded-2xl border border-slate-200/60 p-5 space-y-4 animate-fade-in shadow-inner">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">New Hotel Taxpayer Registration</h3>
          <form onSubmit={handleRegisterHotel} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Hotel/Lodge Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Miika Resort Hotel"
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Taxpayer Identification No (URA TIN)</label>
              <input
                type="text"
                value={tin}
                onChange={(e) => setTin(e.target.value)}
                placeholder="e.g. 1002345892"
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Legal Owner Full Name</label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="e.g. Katusabe Jane"
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Owner Telephone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +256 772 123456"
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Division</label>
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full bg-white text-slate-800 text-xs px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-bold cursor-pointer"
              >
                <option value="Central Division">Central Division</option>
                <option value="Kahoora Division">Kahoora Division</option>
                <option value="Mparo Division">Mparo Division</option>
                <option value="Busiisi Division">Busiisi Division</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Parish</label>
              <input
                type="text"
                value={parish}
                onChange={(e) => setParish(e.target.value)}
                placeholder="e.g. Bujumbura"
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">GPS Latitude</label>
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-mono font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">GPS Longitude</label>
              <input
                type="text"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-mono font-medium"
              />
            </div>
            {formError && (
              <div className="md:col-span-4 text-rose-600 text-xs font-extrabold">
                {formError}
              </div>
            )}
            <div className="md:col-span-4 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition cursor-pointer"
              >
                Enroll Taxpayer Hotel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. Search Filter */}
      <div className="relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
          <Search className="w-4 h-4 text-slate-400" />
        </span>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by Hotel Name, URA TIN, or Owner Name..."
          className="w-full bg-white text-slate-800 text-xs pl-10 pr-4 py-3.5 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold shadow-xs transition"
        />
      </div>

      {/* 5. List Table */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold">
                <th className="p-3">HOTEL / TAXPAYER INFO</th>
                <th className="p-3">URA TIN</th>
                <th className="p-3">OWNER TELEPHONE</th>
                <th className="p-3">MUNICIPAL AREA</th>
                <th className="p-3">SPATIAL GPS</th>
                <th className="p-3">REGISTRY STATUS</th>
                <th className="p-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
              {filteredHotels.map((hotel) => (
                <tr key={hotel.id} className="hover:bg-slate-50/50">
                  <td className="p-3">
                    <div>
                      <span className="font-bold text-slate-800 text-sm block">{hotel.name}</span>
                      <span className="text-slate-400 font-mono text-xxs">License No: {hotel.license}</span>
                    </div>
                  </td>
                  <td className="p-3 font-mono font-bold text-emerald-600 text-xs">{hotel.tin}</td>
                  <td className="p-3">
                    <div>
                      <span className="font-medium text-slate-700 block">{hotel.owner}</span>
                      <span className="text-slate-400 font-mono text-xxs">{hotel.phone}</span>
                    </div>
                  </td>
                  <td className="p-3">
                    <div>
                      <span className="font-semibold text-slate-700 block">{hotel.division}</span>
                      <span className="text-slate-400 text-xxs">{hotel.parish}</span>
                    </div>
                  </td>
                  <td className="p-3 font-mono text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {hotel.lat}, {hotel.lng}
                  </td>
                  <td className="p-3">
                    {hotel.status === "active" ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded-md font-bold text-xxs uppercase">
                        <CheckCircle className="w-3 h-3" /> Certified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded-md font-bold text-xxs uppercase">
                        <AlertCircle className="w-3 h-3 animate-pulse" /> Delinquent
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setSelectedHotel(hotel)}
                        className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xxs transition border border-slate-200 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        title="View Taxpayer Profile and Payment Ledger"
                      >
                        <Eye className="w-3 h-3 text-slate-500" /> View Profile
                      </button>
                      {canManage && (
                        <button
                          onClick={() => toggleHotelStatus(hotel.id, hotel.status)}
                          className={`px-2.5 py-1.5 rounded-xl text-xxs font-bold transition border cursor-pointer ${
                            hotel.status === "active"
                              ? "border-rose-100 text-rose-600 hover:bg-rose-50"
                              : "border-emerald-100 text-emerald-600 hover:bg-emerald-50"
                          }`}
                        >
                          {hotel.status === "active" ? "Lock Entry" : "Certify"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Taxpayer Profile & Payment History Modal */}
      {selectedHotel && (() => {
        // Filter transactions for this hotel
        const txs = allTransactions.filter(t => t.hotelId === selectedHotel.id);
        
        // Calculate stats
        const completedTxs = txs.filter(t => t.status === "Completed");
        const totalPaid = completedTxs.reduce((sum, t) => sum + t.amount, 0);
        const lastTx = txs.length > 0 
          ? [...txs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0] 
          : null;
        const pendingSyncCount = txs.filter(t => !t.syncedToIras && t.status === "Completed").length;
        
        const fmtUGX = (val: number) => {
          return "UGX " + val.toLocaleString();
        };

        return (
          <div 
            onClick={() => setSelectedHotel(null)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in cursor-pointer"
          >
            <div 
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl max-w-4xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] cursor-default"
            >
              {/* Modal Header */}
              <div className="bg-slate-50 p-5 border-b border-slate-200 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-100">
                    <FileText className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                      {selectedHotel.name}
                      {selectedHotel.status === "active" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-md font-extrabold text-[10px] uppercase tracking-wider">
                          Certified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-50 text-rose-600 rounded-md font-extrabold text-[10px] uppercase tracking-wider">
                          Delinquent
                        </span>
                      )}
                    </h3>
                    <p className="text-slate-400 font-mono text-xxs">URA TIN: {selectedHotel.tin} | License No: {selectedHotel.license}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedHotel(null)}
                  className="text-slate-500 hover:text-slate-700 font-bold text-xs px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 transition cursor-pointer shadow-3xs"
                >
                  Close Profile
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-grow bg-slate-50/30">
                {/* 1. Taxpayer Details Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Card 1: Proprietor / Owner Contact */}
                  <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-3 shadow-3xs">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <User className="w-3.5 h-3.5 text-emerald-600" /> Proprietor Contact Details
                    </h4>
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Owner / Representative:</span>
                      <span className="text-sm font-extrabold text-slate-800 block">{selectedHotel.owner}</span>
                      <span className="text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200/40 px-2 py-1 rounded block w-fit font-bold">
                        {selectedHotel.phone}
                      </span>
                    </div>
                  </div>

                  {/* Card 2: Jurisdiction Location */}
                  <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-3 shadow-3xs">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Municipal Jurisdiction
                    </h4>
                    <div className="space-y-2">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Division:</span>
                        <span className="text-xs font-extrabold text-slate-800 block">{selectedHotel.division}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Parish / Cell:</span>
                        <span className="text-xs font-bold text-slate-700 block">{selectedHotel.parish}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Spatial Coordinates */}
                  <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-3 shadow-3xs">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <Globe className="w-3.5 h-3.5 text-emerald-600" /> Spatial Enrollment GPS
                    </h4>
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">GPS Coordinates (Verified):</span>
                      <span className="text-xs font-mono text-slate-700 bg-emerald-50/50 border border-emerald-100/60 px-2.5 py-1 rounded-lg block w-fit flex items-center gap-1 font-bold">
                        <MapPin className="w-3 h-3 text-emerald-500 shrink-0" /> {selectedHotel.lat}, {selectedHotel.lng}
                      </span>
                      <span className="text-[10px] text-slate-400 block font-medium">Captured in field during registration mapping</span>
                    </div>
                  </div>
                </div>

                {/* 2. Financial Metrics Widgets */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {/* Metric 1 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Tax Contributed</span>
                    <span className="text-lg font-black text-emerald-700 block mt-1">{fmtUGX(totalPaid)}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">Verified receipts only</span>
                  </div>

                  {/* Metric 2 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Receipts Count</span>
                    <span className="text-lg font-black text-slate-800 block mt-1">{completedTxs.length} <span className="text-xs text-slate-400 font-bold">issued</span></span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">{txs.filter(t => t.status === "Cancelled").length} voided transactions</span>
                  </div>

                  {/* Metric 3 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">IRAS Synced Rate</span>
                    <span className="text-lg font-black text-slate-800 block mt-1">
                      {completedTxs.length > 0 
                        ? `${Math.round(((completedTxs.length - pendingSyncCount) / completedTxs.length) * 100)}%`
                        : "100%"
                      }
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">{pendingSyncCount} receipts queueing sync</span>
                  </div>

                  {/* Metric 4 */}
                  <div className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-3xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Payment Date</span>
                    <span className="text-xs font-black text-slate-800 block mt-2">
                      {lastTx ? new Date(lastTx.timestamp).toLocaleDateString() : "No tax payment logged"}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">
                      {lastTx ? `${fmtUGX(lastTx.amount)}` : "None"}
                    </span>
                  </div>
                </div>

                {/* 3. Payment History Ledger */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-slate-800 tracking-tight uppercase flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-emerald-600" /> Detailed Tax Payment History Ledger
                    </h4>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-full">
                      Total Transactions: {txs.length}
                    </span>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-sm">
                    <div className="max-h-[300px] overflow-y-auto">
                      {txs.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 space-y-2">
                          <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
                          <p className="text-xs font-bold">No Tax Payment Transactions Logged</p>
                          <p className="text-xxs">No revenue collection history was found in Hoima City database for this TIN taxpayer.</p>
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200/60 text-slate-800 font-bold sticky top-0 z-10">
                              <th className="p-3 text-xxs tracking-wider uppercase">Receipt #</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">Date & Time</th>
                              <th className="p-3 text-xxs tracking-wider uppercase">Collection Officer</th>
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
                                  {tx.officerName}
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
