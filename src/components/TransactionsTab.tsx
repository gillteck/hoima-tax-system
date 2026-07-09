/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  FileText, Search, Filter, Ban, CheckCircle2, ShieldAlert, 
  MapPin, RefreshCw, Eye, Download, Printer, PhoneCall 
} from "lucide-react";
import { Transaction, UserRole } from "../types";
import { getTransactions, voidTransaction } from "../services/invoiceService";

export default function TransactionsTab({ 
  currentRole, 
  currentUser,
  triggerRefresh, 
  onActionComplete 
}: { 
  currentRole: UserRole; 
  currentUser: string;
  triggerRefresh: number; 
  onActionComplete: () => void; 
}) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filtering states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // Voiding state
  const [voidingTx, setVoidingTx] = useState<Transaction | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidError, setVoidError] = useState("");

  // Receipt Modal State
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const data = await getTransactions();
      setTransactions(data);
    } catch (err) {
      console.error("Error fetching transactions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [triggerRefresh]);

  const handleVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    setVoidError("");

    if (!voidReason) {
      setVoidError("A structural cancellation audit reason is mandatory.");
      return;
    }

    if (!voidingTx) return;

    try {
      await voidTransaction(voidingTx.id, voidReason);
      setVoidingTx(null);
      setVoidReason("");
      onActionComplete();
      await fetchTransactions();
    } catch (err: any) {
      setVoidError(err.message || "An error occurred.");
    }
  };

  const isFinanceOrAdmin = currentRole === UserRole.SUPER_ADMIN || currentRole === UserRole.FINANCE_MANAGER || currentRole === UserRole.REVENUE_SUPERVISOR;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  // Filter transactions
  const filteredTxs = transactions.filter(t => {
    const matchesSearch = t.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         t.hotelName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         t.officerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMethod = selectedMethod ? t.paymentMethod === selectedMethod : true;
    const matchesStatus = selectedStatus ? t.status === selectedStatus : true;
    return matchesSearch && matchesMethod && matchesStatus;
  });

  const fmtUGX = (val: number) => {
    return "UGX " + val.toLocaleString();
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Revenue Collections Journal</h2>
          <p className="text-slate-500 text-xs">Review full real-time journal of receipts, inspect IRAS sync statuses, and void entry mistakes</p>
        </div>
      </div>

      {/* 2. Advanced Search & Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative md:col-span-2">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="w-4 h-4 text-slate-400" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Receipt #, Hotel Name, or Officer..."
            className="w-full bg-white text-slate-800 text-xs pl-10 pr-4 py-3 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold shadow-xs transition"
          />
        </div>

        <div>
          <select
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
            className="w-full bg-white text-slate-800 text-xs px-3 py-3 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-extrabold cursor-pointer shadow-xs transition"
          >
            <option value="">-- All Payments --</option>
            <option value="Cash">Cash</option>
            <option value="Mobile Money">Mobile Money</option>
            <option value="Card">Card</option>
          </select>
        </div>

        <div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full bg-white text-slate-800 text-xs px-3 py-3 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-extrabold cursor-pointer shadow-xs transition"
          >
            <option value="">-- All Statuses --</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </div>

      {/* 3. Modal Panels (Void Form, Receipt Inspect) */}
      {voidingTx && (
        <div className="bg-rose-50/70 border border-rose-200/60 rounded-2xl p-5 space-y-4 animate-fade-in shadow-xs">
          <h3 className="text-sm font-extrabold text-rose-900 flex items-center gap-2">
            <Ban className="w-4 h-4 text-rose-600 animate-pulse" /> Confirm Revenue Journal Void Action
          </h3>
          <p className="text-xs text-rose-700 leading-relaxed">
            You are initiating an administrative cancellation for receipt <strong className="font-mono bg-rose-100 px-1.5 py-0.5 rounded text-rose-900">{voidingTx.receiptNumber}</strong> (<span className="font-mono font-bold">UGX {voidingTx.amount.toLocaleString()}</span>) issued by {voidingTx.officerName} to {voidingTx.hotelName}. This action will flag the receipt as void, notify supervisors, and audit your credentials.
          </p>
          <form onSubmit={handleVoid} className="flex flex-col md:flex-row gap-3 items-end">
            <div className="flex-grow w-full">
              <label className="block text-rose-800 text-[10px] font-bold uppercase tracking-wider mb-1">State Reason for Void Auditing</label>
              <input
                type="text"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g. Officer keying mistake during mobile payment prompt"
                className="w-full bg-white text-slate-800 text-xs px-3.5 py-2.5 border border-rose-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500 focus:border-rose-500 font-semibold shadow-xs"
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto shrink-0">
              <button
                type="submit"
                className="w-full md:w-auto px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-sm"
              >
                Approve Void & Reconcile
              </button>
              <button
                type="button"
                onClick={() => setVoidingTx(null)}
                className="w-full md:w-auto px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer shadow-xs"
              >
                Abort
              </button>
            </div>
          </form>
          {voidError && <span className="text-rose-600 font-extrabold text-xs block">{voidError}</span>}
        </div>
      )}

      {/* 4. Transactions List Table */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold">
                <th className="p-3">RECEIPT NO</th>
                <th className="p-3">TAXPAYER / HOTEL</th>
                <th className="p-3">REVENUE OFFICER</th>
                <th className="p-3">METHOD</th>
                <th className="p-3">AMOUNT</th>
                <th className="p-3">DATE / GPS</th>
                <th className="p-3">IRAS STATUS</th>
                <th className="p-3">STATUS</th>
                <th className="p-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
              {filteredTxs.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/50">
                  <td className="p-3 font-mono font-bold text-emerald-600 text-xs">
                    {tx.receiptNumber}
                  </td>
                  <td className="p-3">
                    <span className="font-bold text-slate-800 text-sm block">{tx.hotelName}</span>
                    <span className="text-slate-400 text-xxs">ID: {tx.hotelId}</span>
                  </td>
                  <td className="p-3">
                    <div>
                      <span className="font-semibold text-slate-700 block">{tx.officerName}</span>
                      <span className="text-slate-400 font-mono text-xxs uppercase">POS: {tx.posMachineId}</span>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold text-xxs">
                      {tx.paymentMethod}
                    </span>
                  </td>
                  <td className="p-3 font-mono font-bold text-slate-800 text-sm">{fmtUGX(tx.amount)}</td>
                  <td className="p-3">
                    <div>
                      <span className="text-slate-500 text-xxs font-mono block">{new Date(tx.timestamp).toLocaleString()}</span>
                      <span className="text-slate-400 font-mono text-xxs flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5" /> {tx.gps}
                      </span>
                    </div>
                  </td>
                  <td className="p-3">
                    {tx.syncedToIras ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-xxs uppercase">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Synced
                      </span>
                    ) : tx.status === "Cancelled" ? (
                      <span className="text-slate-400 italic font-medium text-xxs">N/A Voided</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-500 font-bold text-xxs uppercase animate-pulse">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Pending
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {tx.status === "Completed" ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded-md font-bold text-xxs uppercase">
                        Completed
                      </span>
                    ) : tx.status === "Cancelled" ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded-md font-bold text-xxs uppercase">
                        Voided
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded-md font-bold text-xxs uppercase">
                        {tx.status}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setActiveReceipt(tx)}
                        className="p-1.5 hover:bg-slate-50 text-emerald-600 hover:text-emerald-800 rounded-lg transition"
                        title="View Thermal Receipt PDF"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {isFinanceOrAdmin && tx.status === "Completed" && (
                        <button
                          onClick={() => setVoidingTx(tx)}
                          className="p-1.5 hover:bg-rose-50 text-rose-500 hover:text-rose-700 rounded-lg transition"
                          title="Void Collection Transaction"
                        >
                          <Ban className="w-4 h-4" />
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

      {/* PDF / Thermal Receipt Viewer Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
              <span className="text-slate-800 font-bold text-xs flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-600" /> Hoima Receipt Document
              </span>
              <button 
                onClick={() => setActiveReceipt(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xs px-2 py-1 rounded hover:bg-slate-100"
              >
                Close
              </button>
            </div>
            
            {/* Embedded Receipt Body */}
            <div className="p-6 overflow-y-auto bg-slate-100/50 flex-grow">
              <div className="bg-white border border-slate-200 p-5 rounded shadow-sm font-mono text-[10px] text-slate-800 space-y-4 max-w-[280px] mx-auto leading-normal">
                {activeReceipt.status === "Cancelled" && (
                  <div className="border-4 border-rose-600 text-rose-600 font-black text-center text-xs py-1 uppercase rotate-12 absolute opacity-80 max-w-[200px]">
                    VOID - CANCELLED
                  </div>
                )}
                <div className="text-center space-y-1">
                  <h4 className="font-extrabold text-xs">HOIMA CITY COUNCIL</h4>
                  <p className="text-slate-500 font-sans">P.O. Box 93, Hoima Uganda</p>
                  <p className="font-bold text-[11px] border-y border-dashed border-slate-200 py-1 uppercase">HOTEL TAX COLLECTION</p>
                </div>

                <div className="space-y-1 text-slate-600">
                  <div>RECEIPT NO: <span className="font-bold text-slate-800">{activeReceipt.receiptNumber}</span></div>
                  <div>TIN: <span className="font-bold text-slate-800">1009876541</span></div>
                  <div>DATE: <span>{new Date(activeReceipt.timestamp).toLocaleString()}</span></div>
                  <div>OFFICER: <span>{activeReceipt.officerName}</span></div>
                  <div>TERMINAL: <span>{activeReceipt.posMachineId}</span></div>
                  <div>GPS: <span>{activeReceipt.gps}</span></div>
                </div>

                <div className="border-t border-dashed border-slate-200 pt-2.5">
                  <span className="text-[10px] font-bold text-slate-500">TAXPAYER HOTEL</span>
                  <div className="font-extrabold text-slate-900 text-xs uppercase">{activeReceipt.hotelName}</div>
                </div>

                <div className="bg-slate-50 p-2.5 rounded border border-slate-100 text-right">
                  <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Total Paid Amount</span>
                  <span className="text-[13px] font-black text-emerald-700">{fmtUGX(activeReceipt.amount)}</span>
                </div>

                <div className="space-y-1 text-slate-500 text-[9px]">
                  <div>PAY METHOD: <span className="font-bold text-slate-700 uppercase">{activeReceipt.paymentMethod}</span></div>
                  <div>IRAS TRANS ID: <span className="font-bold text-slate-700">{activeReceipt.id.slice(0, 18).toUpperCase()}</span></div>
                  <div>STATUS: <span className="font-bold text-emerald-600 uppercase">VERIFIED</span></div>
                </div>

                <div className="text-center pt-2 border-t border-dashed border-slate-200 flex flex-col items-center">
                  {/* Mock beautiful bar/qr block */}
                  <div className="bg-slate-100 w-24 h-24 rounded border border-slate-200 flex items-center justify-center font-sans text-slate-400 font-semibold mb-2">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://verify.hoima.go.ug/receipt/${activeReceipt.receiptNumber}`} 
                      alt="Verified QR Code"
                      className="w-20 h-20"
                    />
                  </div>
                  <span className="text-slate-400 font-sans text-[8px] uppercase tracking-widest">Scan to Verify Collection</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
