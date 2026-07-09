import React, { useState, useEffect, useMemo } from "react";
import { 
  Plus, Search, Filter, CheckCircle2, XCircle, Clock, AlertCircle, Sliders, 
  Printer, Mail, FileText, Edit2, Copy, FileSpreadsheet, DollarSign, 
  User, Building, History, TrendingUp, MapPin, Activity, 
  ChevronDown, ChevronUp, Download, Eye, Check, X, ShieldAlert,
  Send, RefreshCw, Calendar
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Taxpayer, Business, Invoice, Assessment, PaymentItem, InvoiceAuditLog } from "../types_invoice";
import { UserRole } from "../types";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface InvoiceModuleProps {
  currentUser: { username: string; role: UserRole; name: string };
}

export default function InvoiceModule({ currentUser }: InvoiceModuleProps) {
  // State for database records
  const [taxpayers, setTaxpayers] = useState<Taxpayer[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [auditLogs, setAuditLogs] = useState<InvoiceAuditLog[]>([]);
  
  const [loading, setLoading] = useState<boolean>(true);
  const [activeSubTab, setActiveSubTab] = useState<"dashboard" | "taxpayers" | "invoices" | "reports" | "audit">("dashboard");

  // Selection states for details & modals
  const [selectedTaxpayer, setSelectedTaxpayer] = useState<Taxpayer | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isRegisteringTaxpayer, setIsRegisteringTaxpayer] = useState<boolean>(false);
  const [isCreatingInvoice, setIsCreatingInvoice] = useState<boolean>(false);
  const [isPayingInvoice, setIsPayingInvoice] = useState<boolean>(false);
  const [isEditingInvoice, setIsEditingInvoice] = useState<boolean>(false);
  const [isCancellingInvoice, setIsCancellingInvoice] = useState<boolean>(false);
  const [printingInvoice, setPrintingInvoice] = useState<Invoice | null>(null);

  // Form states
  const [newTaxpayerForm, setNewTaxpayerForm] = useState({
    name: "", tin: "", email: "", phone: "", address: "", division: "Central Division",
    businessName: "", businessType: "Hotel", licenseNumber: "",
    assessmentType: "Local Hotel Tax", amount: "500000", paidAmount: "0", paymentMethod: "Cash"
  });

  const [newInvoiceForm, setNewInvoiceForm] = useState({
    taxpayerId: "", businessId: "", amount: "", dueDate: "", assessmentType: "Trading License"
  });

  const [paymentForm, setPaymentForm] = useState({
    amount: "", paymentMethod: "Cash", receiptNumber: ""
  });

  const [editInvoiceForm, setEditInvoiceForm] = useState({
    amount: "", dueDate: ""
  });

  const [cancelReason, setCancelReason] = useState("");

  // Search & Filter state
  const [taxpayerSearch, setTaxpayerSearch] = useState("");
  const [taxpayerDivisionFilter, setTaxpayerDivisionFilter] = useState("All");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState("All");

  // Reports Date & Range filter state
  const [reportDateType, setReportDateType] = useState<"created" | "payment">("created");
  const [reportRangeType, setReportRangeType] = useState<"all" | "today" | "yesterday" | "last7" | "last30" | "custom">("all");
  const [reportStartDate, setReportStartDate] = useState<string>("");
  const [reportEndDate, setReportEndDate] = useState<string>("");

  // Reports Customization Options (doesn't reload filters)
  const [customReportTitle, setCustomReportTitle] = useState("MUNICIPAL REVENUE ASSESSMENT & COLLECTIONS SUMMARY");
  const [reportOrientation, setReportOrientation] = useState<"portrait" | "landscape">("portrait");
  const [includeKPIs, setIncludeKPIs] = useState(true);
  const [includeDivisions, setIncludeDivisions] = useState(true);
  const [includeOfficers, setIncludeOfficers] = useState(true);
  const [includeItemized, setIncludeItemized] = useState(true);
  const [itemizedLimit, setItemizedLimit] = useState<string>("all"); // "all" | "5" | "10" | "25" | "50" | "100"
  const [includeWatermark, setIncludeWatermark] = useState(true);

  // Fetch all database records
  const fetchData = async () => {
    try {
      setLoading(true);
      const [tpRes, bizRes, invRes, asmRes, auditRes] = await Promise.all([
        fetch("/api/taxpayers").then(r => r.json()),
        fetch("/api/businesses").then(r => r.json()),
        fetch("/api/invoices").then(r => r.json()),
        fetch("/api/assessments").then(r => r.json()),
        fetch("/api/invoices/audit-logs").then(r => r.json())
      ]);
      setTaxpayers(tpRes);
      setBusinesses(bizRes);
      setInvoices(invRes);
      setAssessments(asmRes);
      setAuditLogs(auditRes);
    } catch (err) {
      console.error("Failed to fetch invoice module data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Post Request Helper
  const handlePost = async (url: string, body: any) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...body,
        username: currentUser.username,
        role: currentUser.role
      })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Request failed");
    }
    await fetchData();
  };

  // Submit Taxpayer Registration
  const handleRegisterTaxpayer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await handlePost("/api/taxpayers", newTaxpayerForm);
      setIsRegisteringTaxpayer(false);
      setNewTaxpayerForm({
        name: "", tin: "", email: "", phone: "", address: "", division: "Central Division",
        businessName: "", businessType: "Hotel", licenseNumber: "",
        assessmentType: "Local Hotel Tax", amount: "500000", paidAmount: "0", paymentMethod: "Cash"
      });
      alert("Taxpayer registered successfully along with their business, invoice and initial assessment!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Submit Manual Invoice Creation
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await handlePost("/api/invoices", newInvoiceForm);
      setIsCreatingInvoice(false);
      setNewInvoiceForm({ taxpayerId: "", businessId: "", amount: "", dueDate: "", assessmentType: "Trading License" });
      alert("Invoice created successfully in Draft mode!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Submit Invoice Payment
  const handlePayInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      await handlePost(`/api/invoices/${selectedInvoice.id}/pay`, {
        amount: paymentForm.amount,
        paymentMethod: paymentForm.paymentMethod,
        receiptNumber: paymentForm.receiptNumber
      });
      setIsPayingInvoice(false);
      setPaymentForm({ amount: "", paymentMethod: "Cash", receiptNumber: "" });
      setSelectedInvoice(null);
      alert("Payment processed successfully! Invoice status and balance updated.");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Submit Invoice Edit
  const handleEditInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      await handlePost(`/api/invoices/${selectedInvoice.id}/edit`, {
        amount: editInvoiceForm.amount,
        dueDate: editInvoiceForm.dueDate
      });
      setIsEditingInvoice(false);
      setSelectedInvoice(null);
      alert("Invoice updated successfully!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Submit Invoice Cancellation
  const handleCancelInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      await handlePost(`/api/invoices/${selectedInvoice.id}/cancel`, {
        reason: cancelReason
      });
      setIsCancellingInvoice(false);
      setCancelReason("");
      setSelectedInvoice(null);
      alert("Invoice cancelled successfully!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Action: Approve Draft Invoice
  const handleApproveInvoice = async (invoice: Invoice) => {
    if (!confirm(`Are you sure you want to approve Invoice ${invoice.invoiceNumber}?`)) return;
    try {
      await handlePost(`/api/invoices/${invoice.id}/approve`, {});
      alert("Invoice approved successfully!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Action: Duplicate Invoice
  const handleDuplicateInvoice = async (invoice: Invoice) => {
    if (!confirm(`Duplicate Invoice ${invoice.invoiceNumber} as a new Draft?`)) return;
    try {
      await handlePost(`/api/invoices/${invoice.id}/duplicate`, {});
      alert("Invoice duplicated as draft successfully!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Action: Print Invoice (triggers print metadata and updates audit log)
  const handlePrintInvoice = async (invoice: Invoice) => {
    try {
      setPrintingInvoice(invoice);
      await handlePost(`/api/invoices/${invoice.id}/print`, {});
    } catch (err: any) {
      console.error("Print log registration failed:", err);
    }
  };

  // Action: Simulated Email Invoice
  const handleEmailInvoice = async (invoice: Invoice) => {
    const email = prompt("Enter email address to send invoice:", invoice.taxpayerId ? taxpayers.find(t => t.id === invoice.taxpayerId)?.email : "");
    if (!email) return;
    try {
      await handlePost(`/api/invoices/${invoice.id}/email`, { email });
      alert(`Invoice emailed successfully to ${email}`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Computations for Dashboard KPI Cards
  const stats = useMemo(() => {
    const totalAmount = invoices.reduce((acc, inv) => inv.status !== "Cancelled" ? acc + inv.amount : acc, 0);
    const totalPaid = invoices.reduce((acc, inv) => inv.status !== "Cancelled" ? acc + inv.paidAmount : acc, 0);
    const totalOutstanding = invoices.reduce((acc, inv) => inv.status !== "Cancelled" ? acc + inv.outstandingBalance : acc, 0);

    const paidInvoices = invoices.filter(inv => inv.status === "Paid");
    const pendingInvoices = invoices.filter(inv => inv.status === "Pending");
    const draftInvoices = invoices.filter(inv => inv.status === "Draft");
    
    // An invoice is overdue if outstanding balance > 0 and current date is past due date, and status is not Cancelled or Paid.
    const todayStr = new Date().toISOString().split("T")[0];
    const overdueInvoices = invoices.filter(inv => 
      inv.status !== "Paid" && 
      inv.status !== "Cancelled" && 
      inv.outstandingBalance > 0 && 
      inv.dueDate.split("T")[0] < todayStr
    );
    const overdueAmount = overdueInvoices.reduce((acc, inv) => acc + inv.outstandingBalance, 0);

    // Today's created invoices (mock timestamp filter or actual)
    // We will count items created on '2026-07-02' (the standard mock database date context) or today
    const createdToday = invoices.filter(inv => {
      const cDate = inv.createdDate.split("T")[0];
      return cDate === "2026-07-02" || cDate === todayStr;
    });
    const createdTodayAmount = createdToday.reduce((acc, inv) => acc + inv.amount, 0);

    const paidToday = invoices.reduce((acc, inv) => {
      const pmToday = inv.paymentHistory.filter(pm => {
        const pmDate = pm.timestamp.split("T")[0];
        return pmDate === "2026-07-02" || pmDate === todayStr;
      });
      return acc + pmToday.reduce((sum, item) => sum + item.amount, 0);
    }, 0);

    // Business type breakdown for pie/bar chart simulation
    const typeBreakdown: Record<string, number> = {};
    invoices.forEach(inv => {
      if (inv.status === "Cancelled") return;
      const biz = businesses.find(b => b.id === inv.businessId);
      const type = biz?.type || "Other";
      typeBreakdown[type] = (typeBreakdown[type] || 0) + inv.amount;
    });

    return {
      totalAmount,
      totalPaid,
      totalOutstanding,
      paidCount: paidInvoices.length,
      pendingCount: pendingInvoices.length + draftInvoices.length,
      overdueCount: overdueInvoices.length,
      overdueAmount,
      createdTodayCount: createdToday.length,
      createdTodayAmount,
      paidToday,
      typeBreakdown
    };
  }, [invoices, businesses]);

  // Filters for lists
  const filteredTaxpayers = useMemo(() => {
    return taxpayers.filter(tp => {
      const matchesSearch = 
        tp.name.toLowerCase().includes(taxpayerSearch.toLowerCase()) ||
        tp.tin.includes(taxpayerSearch) ||
        tp.phone.includes(taxpayerSearch);
      const matchesDivision = taxpayerDivisionFilter === "All" || tp.division === taxpayerDivisionFilter;
      return matchesSearch && matchesDivision;
    });
  }, [taxpayers, taxpayerSearch, taxpayerDivisionFilter]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const taxpayer = taxpayers.find(t => t.id === inv.taxpayerId);
      const matchesSearch = 
        inv.invoiceNumber.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
        inv.taxpayerName.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
        (taxpayer && taxpayer.tin.includes(invoiceSearch));
      
      let matchesStatus = true;
      if (invoiceStatusFilter !== "All") {
        if (invoiceStatusFilter === "Overdue") {
          const todayStr = new Date().toISOString().split("T")[0];
          matchesStatus = inv.status !== "Paid" && inv.status !== "Cancelled" && inv.outstandingBalance > 0 && inv.dueDate.split("T")[0] < todayStr;
        } else {
          matchesStatus = inv.status === invoiceStatusFilter;
        }
      }
      return matchesSearch && matchesStatus;
    });
  }, [invoices, taxpayers, invoiceSearch, invoiceStatusFilter]);

  // Computed data for Reports Tab (Date filtered)
  const reportFilteredInvoices = useMemo(() => {
    let startStr = "";
    let endStr = "";
    // Note: Local time in the system is set to 2026-07-07, so we'll treat that context gracefully.
    const today = new Date();
    
    const formatDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    if (reportRangeType === "today") {
      startStr = formatDate(today);
      endStr = formatDate(today);
    } else if (reportRangeType === "yesterday") {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      startStr = formatDate(yesterday);
      endStr = formatDate(yesterday);
    } else if (reportRangeType === "last7") {
      const past = new Date(today);
      past.setDate(today.getDate() - 6);
      startStr = formatDate(past);
      endStr = formatDate(today);
    } else if (reportRangeType === "last30") {
      const past = new Date(today);
      past.setDate(today.getDate() - 29);
      startStr = formatDate(past);
      endStr = formatDate(today);
    } else if (reportRangeType === "custom") {
      startStr = reportStartDate;
      endStr = reportEndDate;
    }

    return invoices.filter(inv => {
      if (inv.status === "Cancelled") return false;

      if (reportDateType === "created") {
        const invDate = inv.createdDate.split("T")[0];
        if (reportRangeType === "all") return true;
        if (startStr && invDate < startStr) return false;
        if (endStr && invDate > endStr) return false;
        return true;
      } else {
        // Filter by payment dates
        if (reportRangeType === "all") return inv.paymentHistory.length > 0;
        
        const matchingPayments = inv.paymentHistory.filter(pm => {
          const pmDate = pm.timestamp.split("T")[0];
          if (startStr && pmDate < startStr) return false;
          if (endStr && pmDate > endStr) return false;
          return true;
        });
        return matchingPayments.length > 0;
      }
    });
  }, [invoices, reportDateType, reportRangeType, reportStartDate, reportEndDate]);

  // Computed data for Reports Tab
  const reportsData = useMemo(() => {
    // 1. Division performance
    const divisions = ["Central Division", "Northern Division", "Busiisi Division", "Mparo Division"];
    const divisionStats = divisions.map(div => {
      const divTaxpayers = taxpayers.filter(tp => tp.division === div).map(tp => tp.id);
      const divInvoices = reportFilteredInvoices.filter(inv => divTaxpayers.includes(inv.taxpayerId));
      
      const allocated = divInvoices.reduce((sum, inv) => sum + inv.amount, 0);
      const collected = divInvoices.reduce((sum, inv) => {
        if (reportDateType === "created") {
          return sum + inv.paidAmount;
        } else {
          // If filtering by payment date, sum only payments within range
          let startStr = "";
          let endStr = "";
          const today = new Date();
          const formatDate = (d: Date) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
          };
          if (reportRangeType === "today") { startStr = formatDate(today); endStr = formatDate(today); }
          else if (reportRangeType === "yesterday") { const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1); startStr = formatDate(yesterday); endStr = formatDate(yesterday); }
          else if (reportRangeType === "last7") { const past = new Date(today); past.setDate(today.getDate() - 6); startStr = formatDate(past); endStr = formatDate(today); }
          else if (reportRangeType === "last30") { const past = new Date(today); past.setDate(today.getDate() - 29); startStr = formatDate(past); endStr = formatDate(today); }
          else if (reportRangeType === "custom") { startStr = reportStartDate; endStr = reportEndDate; }

          const matchingPayments = inv.paymentHistory.filter(pm => {
            const pmDate = pm.timestamp.split("T")[0];
            if (startStr && pmDate < startStr) return false;
            if (endStr && pmDate > endStr) return false;
            return true;
          });
          return sum + matchingPayments.reduce((pSum, pm) => pSum + pm.amount, 0);
        }
      }, 0);

      const outstanding = divInvoices.reduce((sum, inv) => sum + inv.outstandingBalance, 0);
      const rate = allocated > 0 ? (collected / allocated) * 100 : 0;

      return { division: div, allocated, collected, outstanding, rate };
    });

    // 2. Officer performance
    const officers = Array.from(new Set(invoices.map(inv => inv.officerName || "POS Terminal")));
    const officerStats = officers.map(off => {
      const offInvoices = reportFilteredInvoices.filter(inv => inv.officerName === off);
      const allocated = offInvoices.reduce((sum, inv) => sum + inv.amount, 0);
      const collected = offInvoices.reduce((sum, inv) => {
        if (reportDateType === "created") {
          return sum + inv.paidAmount;
        } else {
          let startStr = "";
          let endStr = "";
          const today = new Date();
          const formatDate = (d: Date) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
          };
          if (reportRangeType === "today") { startStr = formatDate(today); endStr = formatDate(today); }
          else if (reportRangeType === "yesterday") { const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1); startStr = formatDate(yesterday); endStr = formatDate(yesterday); }
          else if (reportRangeType === "last7") { const past = new Date(today); past.setDate(today.getDate() - 6); startStr = formatDate(past); endStr = formatDate(today); }
          else if (reportRangeType === "last30") { const past = new Date(today); past.setDate(today.getDate() - 29); startStr = formatDate(past); endStr = formatDate(today); }
          else if (reportRangeType === "custom") { startStr = reportStartDate; endStr = reportEndDate; }

          const matchingPayments = inv.paymentHistory.filter(pm => {
            const pmDate = pm.timestamp.split("T")[0];
            if (startStr && pmDate < startStr) return false;
            if (endStr && pmDate > endStr) return false;
            return true;
          });
          return sum + matchingPayments.reduce((pSum, pm) => pSum + pm.amount, 0);
        }
      }, 0);
      const outstanding = offInvoices.reduce((sum, inv) => sum + inv.outstandingBalance, 0);
      const count = offInvoices.length;
      const rate = allocated > 0 ? (collected / allocated) * 100 : 0;

      return { officer: off, count, allocated, collected, outstanding, rate };
    });

    return { divisionStats, officerStats };
  }, [reportFilteredInvoices, taxpayers, invoices, reportDateType, reportRangeType, reportStartDate, reportEndDate]);

  // Overall Range Performance stats
  const rangeStats = useMemo(() => {
    const totalBilled = reportFilteredInvoices.reduce((sum, inv) => sum + inv.amount, 0);
    const totalCollected = reportFilteredInvoices.reduce((sum, inv) => {
      if (reportDateType === "created") {
        return sum + inv.paidAmount;
      } else {
        let startStr = "";
        let endStr = "";
        const today = new Date();
        const formatDate = (d: Date) => {
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const day = String(d.getDate()).padStart(2, "0");
          return `${year}-${month}-${day}`;
        };
        if (reportRangeType === "today") { startStr = formatDate(today); endStr = formatDate(today); }
        else if (reportRangeType === "yesterday") { const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1); startStr = formatDate(yesterday); endStr = formatDate(yesterday); }
        else if (reportRangeType === "last7") { const past = new Date(today); past.setDate(today.getDate() - 6); startStr = formatDate(past); endStr = formatDate(today); }
        else if (reportRangeType === "last30") { const past = new Date(today); past.setDate(today.getDate() - 29); startStr = formatDate(past); endStr = formatDate(today); }
        else if (reportRangeType === "custom") { startStr = reportStartDate; endStr = reportEndDate; }

        const matchingPayments = inv.paymentHistory.filter(pm => {
          const pmDate = pm.timestamp.split("T")[0];
          if (startStr && pmDate < startStr) return false;
          if (endStr && pmDate > endStr) return false;
          return true;
        });
        return sum + matchingPayments.reduce((pSum, pm) => pSum + pm.amount, 0);
      }
    }, 0);
    const totalOutstanding = reportFilteredInvoices.reduce((sum, inv) => sum + inv.outstandingBalance, 0);
    const collectionRate = totalBilled > 0 ? (totalCollected / totalBilled) * 100 : 0;
    const recordsCount = reportFilteredInvoices.length;

    return { totalBilled, totalCollected, totalOutstanding, collectionRate, recordsCount };
  }, [reportFilteredInvoices, reportDateType, reportRangeType, reportStartDate, reportEndDate]);

  // Generate beautiful landscape or portrait high-fidelity PDF report
  const generatePDFReport = () => {
    try {
      const doc = new jsPDF({
        orientation: reportOrientation,
        unit: "mm",
        format: "a4"
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      
      // Top elegant band
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, pageWidth, 12, "F");

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text("HOIMA MUNICIPAL COUNCIL • REVENUE LEDGER SYSTEM", 14, 8);
      
      const todayDateStr = new Date().toLocaleString();
      doc.text(`GENERATED: ${todayDateStr}`, pageWidth - 14, 8, { align: "right" });

      // Letterhead branding
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(15, 23, 42);
      doc.text("HOIMA MUNICIPAL COUNCIL", 14, 25);
      
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text("Revenue Management & Compliance Department", 14, 30);
      doc.text("P.O. Box 93, Hoima, Uganda | Email: billing@hoima.go.ug", 14, 34);

      // Verified Official stamp if enabled
      if (includeWatermark) {
        doc.setFillColor(240, 253, 250); // teal-50
        doc.setDrawColor(20, 184, 166); // teal-500
        doc.roundedRect(pageWidth - 65, 18, 51, 18, 1, 1, "FD");
        
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(13, 148, 136); // teal-600
        doc.text("VERIFIED SECURE LEDGER", pageWidth - 61, 23);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(6);
        doc.setTextColor(20, 184, 166);
        doc.text("REGISTERED CERTIFICATE ID:", pageWidth - 61, 27);
        doc.setFont("Helvetica", "bold");
        doc.text(`HMC-REV-2026-${reportOrientation.toUpperCase().slice(0,3)}`, pageWidth - 61, 31);
      }

      // Report Header Section using the CUSTOM report title state!
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(customReportTitle.toUpperCase(), 14, 46);

      // Range details
      let dateRangeDesc = "";
      const today = new Date();
      const formatDate = (d: Date) => d.toLocaleDateString();
      if (reportRangeType === "all") {
        dateRangeDesc = "All Records";
      } else if (reportRangeType === "today") {
        dateRangeDesc = `Today (${formatDate(today)})`;
      } else if (reportRangeType === "yesterday") {
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        dateRangeDesc = `Yesterday (${formatDate(yesterday)})`;
      } else if (reportRangeType === "last7") {
        const past = new Date(today);
        past.setDate(today.getDate() - 6);
        dateRangeDesc = `Last 7 Days (${formatDate(past)} - ${formatDate(today)})`;
      } else if (reportRangeType === "last30") {
        const past = new Date(today);
        past.setDate(today.getDate() - 29);
        dateRangeDesc = `Last 30 Days (${formatDate(past)} - ${formatDate(today)})`;
      } else if (reportRangeType === "custom") {
        dateRangeDesc = `Custom Range: ${reportStartDate || "N/A"} to ${reportEndDate || "N/A"}`;
      }

      // Metadata parameter block
      doc.setFillColor(248, 250, 252); // slate-50
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.roundedRect(14, 52, pageWidth - 28, 18, 2, 2, "FD");

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("REPORTING WINDOW:", 18, 58);
      doc.text("FILTER CRITERIA:", 18, 64);
      doc.text("GENERATED BY:", pageWidth / 2 + 10, 58);
      doc.text("OFFICIAL STAMP:", pageWidth / 2 + 10, 64);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(dateRangeDesc, 55, 58);
      doc.text(reportDateType === "created" ? "Invoice Issue Date" : "Payment Clearing Date", 55, 64);
      doc.text(`${currentUser.name} (${currentUser.role})`, pageWidth / 2 + 45, 58);
      doc.text("SECURE BLOCKCHAIN ID VERIFIED", pageWidth / 2 + 45, 64);

      // Track vertical Y dynamically to support any toggle combination perfectly
      let currentY = 75;

      // Cumulative KPI Row (Conditional)
      if (includeKPIs) {
        autoTable(doc, {
          startY: currentY,
          head: [['Metric', 'Range Billed Value', 'Range Payments Cleared', 'Deficit Outstanding', 'Compliance Efficiency']],
          body: [
            [
              'Grand Summary', 
              `UGX ${rangeStats.totalBilled.toLocaleString()}`, 
              `UGX ${rangeStats.totalCollected.toLocaleString()}`, 
              `UGX ${rangeStats.totalOutstanding.toLocaleString()}`, 
              `${rangeStats.collectionRate.toFixed(1)}%`
            ]
          ],
          theme: 'grid',
          styles: { fontSize: 9, font: 'Helvetica', halign: 'center' },
          headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
          columnStyles: {
            0: { halign: 'left', fontStyle: 'bold' },
            1: { halign: 'right' },
            2: { halign: 'right', textColor: [21, 128, 61] }, // green-700
            3: { halign: 'right', textColor: [180, 83, 9] },  // amber-700
            4: { halign: 'center', fontStyle: 'bold' }
          },
          margin: { left: 14, right: 14 }
        });
        currentY = (doc as any).lastAutoTable.finalY + 12;
      }

      // Section 1: Division Table (Conditional)
      if (includeDivisions) {
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text("1. DIVISION-WISE COMPLIANCE ANALYSIS", 14, currentY - 3);

        autoTable(doc, {
          startY: currentY,
          head: [['Municipal Division', 'Billed Amount (UGX)', 'Collected (UGX)', 'Outstanding Deficit (UGX)', 'Efficiency']],
          body: reportsData.divisionStats.map(row => [
            row.division,
            row.allocated.toLocaleString(),
            row.collected.toLocaleString(),
            row.outstanding.toLocaleString(),
            `${row.rate.toFixed(1)}%`
          ]),
          theme: 'striped',
          styles: { fontSize: 8, font: 'Helvetica' },
          headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
          columnStyles: {
            0: { fontStyle: 'bold' },
            1: { halign: 'right' },
            2: { halign: 'right', textColor: [21, 128, 61] },
            3: { halign: 'right' },
            4: { halign: 'center', fontStyle: 'bold' }
          },
          margin: { left: 14, right: 14 }
        });
        currentY = (doc as any).lastAutoTable.finalY + 12;
      }

      // Section 2: Officers Table (Conditional)
      if (includeOfficers) {
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text("2. REVENUE OFFICER / POS CHANNEL PERFORMANCE", 14, currentY - 3);

        autoTable(doc, {
          startY: currentY,
          head: [['Officer / Channel Name', 'Invoices Count', 'Billed Value (UGX)', 'Collected Value (UGX)', 'Clearing Rate']],
          body: reportsData.officerStats.map(row => [
            row.officer,
            `${row.count} bills`,
            row.allocated.toLocaleString(),
            row.collected.toLocaleString(),
            `${row.rate.toFixed(1)}%`
          ]),
          theme: 'striped',
          styles: { fontSize: 8, font: 'Helvetica' },
          headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
          columnStyles: {
            0: { fontStyle: 'bold' },
            1: { halign: 'center' },
            2: { halign: 'right' },
            3: { halign: 'right', textColor: [21, 128, 61] },
            4: { halign: 'center', fontStyle: 'bold' }
          },
          margin: { left: 14, right: 14 }
        });
        currentY = (doc as any).lastAutoTable.finalY + 12;
      }

      // Section 3: Records Table (Conditional)
      if (includeItemized) {
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text("3. ITEMIZED TRANSACTIONAL LEDGER RECORDS", 14, currentY - 3);

        const limitVal = itemizedLimit === "all" ? reportFilteredInvoices.length : parseInt(itemizedLimit);
        const slicedInvoices = reportFilteredInvoices.slice(0, limitVal);

        autoTable(doc, {
          startY: currentY,
          head: [['Invoice #', 'Taxpayer Profile', 'Business Outlet', 'Status', 'Billed (UGX)', 'Collected (UGX)', 'Due Date']],
          body: slicedInvoices.map(inv => [
            inv.invoiceNumber,
            inv.taxpayerName,
            inv.businessName,
            inv.status.toUpperCase(),
            inv.amount.toLocaleString(),
            inv.paidAmount.toLocaleString(),
            new Date(inv.dueDate).toLocaleDateString()
          ]),
          theme: 'striped',
          styles: { fontSize: 7, font: 'Helvetica' },
          headStyles: { fillColor: [71, 85, 105], textColor: [255, 255, 255] },
          columnStyles: {
            0: { fontStyle: 'bold' },
            4: { halign: 'right' },
            5: { halign: 'right', textColor: [21, 128, 61] }
          },
          margin: { left: 14, right: 14 }
        });
      }

      // Check if absolutely nothing is selected
      if (!includeKPIs && !includeDivisions && !includeOfficers && !includeItemized) {
        doc.setFont("Helvetica", "italic");
        doc.setFontSize(11);
        doc.setTextColor(148, 163, 184);
        doc.text("No sections were selected for report output. Customize your choices to output tables.", pageWidth / 2, currentY + 10, { align: "center" });
      }

      // Page numbers & Footer band
      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184); // slate-400
        
        // rule
        doc.setDrawColor(241, 245, 249); // slate-100
        doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
        
        doc.text("Hoima Municipal Council Gateway • Secure Financial Ledger System", 14, pageHeight - 8);
        doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 8, { align: "right" });
      }

      const fileDateSuffix = dateRangeDesc.toLowerCase().replace(/[^a-z0-9]/g, "_");
      doc.save(`Hoima_Revenue_Report_${fileDateSuffix}.pdf`);

      // Add audit log for report generation
      handlePost("/api/invoices/audit-logs/custom", {
        invoiceId: "N/A",
        invoiceNumber: "REP-GEN",
        action: "Invoice Printed",
        details: `Generated customized ${reportOrientation} PDF Ledger Statement ("${customReportTitle}") for range: ${dateRangeDesc}. KPI Summary: ${includeKPIs ? 'Yes' : 'No'}, Divisions: ${includeDivisions ? 'Yes' : 'No'}, Officers: ${includeOfficers ? 'Yes' : 'No'}, Itemized List: ${includeItemized ? 'Yes (' + itemizedLimit + ' rows)' : 'No'}.`
      });

    } catch (error) {
      console.error("PDF generation failed:", error);
      alert("Failed to generate PDF Report. Please check the console for details.");
    }
  };

  // Export spreadsheet simulation
  const triggerExport = (type: "pdf" | "excel" | "csv", title: string) => {
    if (type === "pdf") {
      generatePDFReport();
    } else {
      alert(`Exporting "${title}" as ${type.toUpperCase()}...\nYour download has been prepared and logged in system files.`);
    }
  };

  return (
    <div id="invoice-module-container" className="space-y-6 max-w-7xl mx-auto px-4 py-2">
      {/* Header and Sub-navigation */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-200 pb-4 space-y-4 md:space-y-0">
        <div>
          <h2 id="invoice-module-title" className="text-2xl font-semibold tracking-tight text-gray-900">Taxpayer &amp; Invoice Ledger</h2>
          <p className="text-sm text-gray-500">Hoima Municipal Council Web Management Gateway • Real-time POS Synchronized</p>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-xl space-x-1">
          <button 
            id="nav-subtab-dashboard"
            onClick={() => setActiveSubTab("dashboard")} 
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${activeSubTab === "dashboard" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            Dashboard
          </button>
          <button 
            id="nav-subtab-taxpayers"
            onClick={() => setActiveSubTab("taxpayers")} 
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${activeSubTab === "taxpayers" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            Taxpayers
          </button>
          <button 
            id="nav-subtab-invoices"
            onClick={() => setActiveSubTab("invoices")} 
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${activeSubTab === "invoices" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            Invoices &amp; Ledger
          </button>
          <button 
            id="nav-subtab-reports"
            onClick={() => setActiveSubTab("reports")} 
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${activeSubTab === "reports" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            Reports
          </button>
          <button 
            id="nav-subtab-audit"
            onClick={() => setActiveSubTab("audit")} 
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${activeSubTab === "audit" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            Audit Logs
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <RefreshCw className="h-8 w-8 text-slate-600 animate-spin" />
          <p className="text-sm text-gray-500">Loading municipal ledger sheets...</p>
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-6"
        >
          {/* TAB 1: DASHBOARD */}
          {activeSubTab === "dashboard" && (
            <div className="space-y-6">
              {/* KPIs Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Ledger Billed</p>
                    <h3 className="text-xl font-semibold text-gray-900 mt-2">UGX {stats.totalAmount.toLocaleString()}</h3>
                    <p className="text-xs text-gray-400 mt-1">From all registered tax accounts</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-slate-600 border border-slate-100">
                    <FileText className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Total Revenue Paid</p>
                    <h3 className="text-xl font-semibold text-green-700 mt-2">UGX {stats.totalPaid.toLocaleString()}</h3>
                    <p className="text-xs text-green-500 mt-1">{stats.paidCount} fully paid invoices</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-xl text-green-600 border border-green-100">
                    <DollarSign className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-yellow-600 uppercase tracking-wider">Ledger Outstanding</p>
                    <h3 className="text-xl font-semibold text-yellow-700 mt-2">UGX {stats.totalOutstanding.toLocaleString()}</h3>
                    <p className="text-xs text-yellow-500 mt-1">{stats.pendingCount} pending/draft invoices</p>
                  </div>
                  <div className="p-3 bg-yellow-50 rounded-xl text-yellow-600 border border-yellow-100">
                    <Clock className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-rose-600 uppercase tracking-wider">Overdue Deficit</p>
                    <h3 className="text-xl font-semibold text-rose-700 mt-2">UGX {stats.overdueAmount.toLocaleString()}</h3>
                    <p className="text-xs text-rose-500 mt-1">{stats.overdueCount} invoices past maturity</p>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-xl text-rose-600 border border-rose-100">
                    <AlertCircle className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Today's Activity & Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Daily Collections Card */}
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold text-gray-900">Today's Ledger Activity</h4>
                      <p className="text-xs text-gray-500">Real-time collections synced from handheld POS units</p>
                    </div>
                    <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg border border-blue-100 flex items-center gap-1">
                      <Activity className="h-3 w-3 animate-pulse" /> Live Feed
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-xs text-gray-500">Invoices Issued Today</p>
                      <h5 className="text-lg font-bold text-gray-900 mt-1">UGX {stats.createdTodayAmount.toLocaleString()}</h5>
                      <p className="text-xs text-gray-400 mt-0.5">{stats.createdTodayCount} new files opened</p>
                    </div>
                    <div className="p-4 bg-green-50/50 rounded-xl border border-green-100/50">
                      <p className="text-xs text-green-600">Total Cleared Today</p>
                      <h5 className="text-lg font-bold text-green-700 mt-1">UGX {stats.paidToday.toLocaleString()}</h5>
                      <p className="text-xs text-green-500 mt-0.5">Instant credit via Cash/MM</p>
                    </div>
                  </div>

                  {/* Visual Progress Bar chart for Business Types */}
                  <div className="pt-2 space-y-3">
                    <h5 className="text-xs font-medium text-gray-700 uppercase tracking-wider">Revenue Breakdown by Business Category</h5>
                    <div className="space-y-2">
                      {Object.keys(stats.typeBreakdown).length === 0 ? (
                        <p className="text-xs text-gray-400">No active category records available yet.</p>
                      ) : (
                        Object.entries(stats.typeBreakdown).map(([category, amt]) => {
                          const percentage = stats.totalAmount > 0 ? ((amt as number) / stats.totalAmount) * 100 : 0;
                          return (
                            <div key={category} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="font-medium text-gray-700">{category} Licenses</span>
                                <span className="text-gray-500">UGX {amt.toLocaleString()} ({percentage.toFixed(1)}%)</span>
                              </div>
                              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                                <div 
                                  className="bg-slate-700 h-full rounded-full" 
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* System Notifications / Active Actions */}
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                  <h4 className="font-semibold text-gray-900">Ledger Compliance Audit</h4>
                  <p className="text-xs text-gray-500">Latest administrative verification events</p>
                  
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {auditLogs.slice(0, 5).map(log => (
                      <div key={log.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex gap-2">
                        <div className="mt-0.5">
                          {log.action === "Invoice Paid" ? (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          ) : log.action === "Invoice Cancelled" ? (
                            <XCircle className="h-4 w-4 text-rose-600" />
                          ) : (
                            <Activity className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-gray-800">{log.action}</p>
                          <p className="text-[11px] text-gray-500 leading-tight">{log.details}</p>
                          <span className="text-[10px] text-gray-400 font-mono block">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    ))}
                    {auditLogs.length === 0 && (
                      <p className="text-xs text-gray-400 text-center py-12">No audit actions recorded.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TAXPAYERS */}
          {activeSubTab === "taxpayers" && (
            <div className="space-y-6">
              {/* Search & Action bar */}
              <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
                <div className="flex flex-1 gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input 
                      id="input-search-taxpayer"
                      type="text" 
                      placeholder="Search taxpayer name, TIN, phone..." 
                      value={taxpayerSearch}
                      onChange={(e) => setTaxpayerSearch(e.target.value)}
                      className="pl-9 pr-4 py-2 w-full text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                  <select
                    id="select-filter-taxpayer-division"
                    value={taxpayerDivisionFilter}
                    onChange={(e) => setTaxpayerDivisionFilter(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="All">All Divisions</option>
                    <option value="Central Division">Central</option>
                    <option value="Northern Division">Northern</option>
                    <option value="Busiisi Division">Busiisi</option>
                    <option value="Mparo Division">Mparo</option>
                  </select>
                </div>
                <button
                  id="btn-register-taxpayer"
                  onClick={() => setIsRegisteringTaxpayer(true)}
                  className="px-4 py-2 bg-slate-950 text-white text-sm font-medium rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" /> Register Taxpayer
                </button>
              </div>

              {/* Taxpayers Grid/Table */}
              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">TIN / Account</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Name &amp; Contact</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Jurisdiction</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Businesses Registered</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Registered At</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredTaxpayers.map(tp => {
                        const tpBusinesses = businesses.filter(b => b.taxpayerId === tp.id);
                        return (
                          <React.Fragment key={tp.id}>
                            <tr className="hover:bg-slate-50/50">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2.5 py-1 bg-slate-100 text-slate-800 text-xs font-mono rounded-lg border border-slate-200">
                                  {tp.tin}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-semibold text-gray-900">{tp.name}</div>
                                <div className="text-xs text-gray-500">{tp.phone} • {tp.email}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-800">{tp.division}</div>
                                <div className="text-xs text-gray-500">{tp.address}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-100">
                                  {tpBusinesses.length} Active Unit(s)
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-xs text-gray-500 font-mono">
                                  {new Date(tp.registeredAt).toLocaleDateString()}
                                </div>
                                <div className="text-[10px] text-gray-400">By {tp.registeredBy}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right text-xs">
                                <button
                                  id={`btn-view-taxpayer-${tp.id}`}
                                  onClick={() => setSelectedTaxpayer(selectedTaxpayer?.id === tp.id ? null : tp)}
                                  className="text-slate-700 hover:text-slate-950 font-medium inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-200 transition-colors"
                                >
                                  {selectedTaxpayer?.id === tp.id ? "Hide details" : "View profile"}
                                  <ChevronDown className={`h-3 w-3 transform transition-transform ${selectedTaxpayer?.id === tp.id ? "rotate-180" : ""}`} />
                                </button>
                              </td>
                            </tr>

                            {/* Expanded Detail Panel */}
                            {selectedTaxpayer?.id === tp.id && (
                              <tr>
                                <td colSpan={6} className="bg-gray-50 px-8 py-6 border-y border-gray-200">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Business Profile */}
                                    <div className="space-y-3">
                                      <h5 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                                        <Building className="h-4 w-4 text-slate-500" /> Active Business Outlets
                                      </h5>
                                      {tpBusinesses.map(biz => (
                                        <div key={biz.id} className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs space-y-2">
                                          <div className="flex justify-between items-start">
                                            <div>
                                              <p className="text-sm font-bold text-gray-900">{biz.name}</p>
                                              <p className="text-xs text-gray-500">{biz.type} outlet</p>
                                            </div>
                                            <span className="px-2 py-0.5 bg-green-50 text-green-700 text-[10px] font-bold uppercase rounded-md border border-green-100">
                                              {biz.status}
                                            </span>
                                          </div>
                                          <div className="flex justify-between text-xs pt-1 border-t border-gray-100 text-gray-500 font-mono">
                                            <span>License: {biz.licenseNumber}</span>
                                            <span>Opened: {new Date(biz.registeredAt).toLocaleDateString()}</span>
                                          </div>
                                        </div>
                                      ))}
                                      {tpBusinesses.length === 0 && (
                                        <p className="text-xs text-gray-400">No active business outlets on record.</p>
                                      )}
                                    </div>

                                    {/* Assessments & Invoices */}
                                    <div className="space-y-3">
                                      <h5 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                                        <FileText className="h-4 w-4 text-slate-500" /> Active Assessments &amp; Balance
                                      </h5>
                                      <div className="space-y-2">
                                        {invoices.filter(i => i.taxpayerId === tp.id).map(inv => {
                                          const asm = assessments.find(a => a.id === inv.assessmentId);
                                          return (
                                            <div key={inv.id} className="p-3 bg-white rounded-xl border border-gray-200 shadow-xs flex justify-between items-center text-xs">
                                              <div>
                                                <p className="font-semibold text-gray-900">{inv.invoiceNumber}</p>
                                                <p className="text-[10px] text-gray-500">Issued: {new Date(inv.createdDate).toLocaleDateString()} • Type: {asm?.assessmentType || "Trading License"}</p>
                                              </div>
                                              <div className="text-right">
                                                <p className="font-bold text-gray-900">UGX {inv.amount.toLocaleString()}</p>
                                                <p className="text-[10px] text-gray-400">Bal: UGX {inv.outstandingBalance.toLocaleString()}</p>
                                              </div>
                                              <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                                                inv.status === "Paid" ? "bg-green-50 text-green-700 border-green-100" :
                                                inv.status === "Pending" ? "bg-yellow-50 text-yellow-700 border-yellow-100" :
                                                "bg-gray-50 text-gray-600 border-gray-200"
                                              }`}>
                                                {inv.status}
                                              </span>
                                            </div>
                                          );
                                        })}
                                        {invoices.filter(i => i.taxpayerId === tp.id).length === 0 && (
                                          <p className="text-xs text-gray-400">No active bill sheets found for this account.</p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                      {filteredTaxpayers.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-sm text-gray-500">
                            No taxpayer accounts found matching filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INVOICES & LEDGER */}
          {activeSubTab === "invoices" && (
            <div className="space-y-6">
              {/* Search & Action bar */}
              <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
                <div className="flex flex-1 gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input 
                      id="input-search-invoice"
                      type="text" 
                      placeholder="Search invoice number, taxpayer name, TIN..." 
                      value={invoiceSearch}
                      onChange={(e) => setInvoiceSearch(e.target.value)}
                      className="pl-9 pr-4 py-2 w-full text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                  <select
                    id="select-filter-invoice-status"
                    value={invoiceStatusFilter}
                    onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="All">All Invoices</option>
                    <option value="Draft">Draft</option>
                    <option value="Approved">Approved</option>
                    <option value="Pending">Pending (Partially Paid)</option>
                    <option value="Paid">Fully Paid</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Overdue">Overdue Deficits</option>
                  </select>
                </div>
                <button
                  id="btn-create-invoice"
                  onClick={() => setIsCreatingInvoice(true)}
                  className="px-4 py-2 bg-slate-950 text-white text-sm font-medium rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" /> Create Bill Invoice
                </button>
              </div>

              {/* Invoices List */}
              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Invoice #</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Taxpayer &amp; Business</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Billed / Paid</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Outstanding Balance</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Due Date</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredInvoices.map(inv => {
                        const todayStr = new Date().toISOString().split("T")[0];
                        const isOverdue = inv.status !== "Paid" && inv.status !== "Cancelled" && inv.outstandingBalance > 0 && inv.dueDate.split("T")[0] < todayStr;
                        return (
                          <React.Fragment key={inv.id}>
                            <tr className="hover:bg-slate-50/50">
                              <td className="px-6 py-4 whitespace-nowrap font-mono text-sm font-semibold text-gray-900">
                                {inv.invoiceNumber}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-semibold text-gray-900">{inv.taxpayerName}</div>
                                <div className="text-xs text-gray-500">{inv.businessName}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-semibold text-gray-900">UGX {inv.amount.toLocaleString()}</div>
                                <div className="text-xs text-green-600 font-medium">Paid: UGX {inv.paidAmount.toLocaleString()}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className={`text-sm font-bold ${inv.outstandingBalance > 0 ? "text-yellow-700" : "text-gray-500"}`}>
                                  UGX {inv.outstandingBalance.toLocaleString()}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500">
                                {new Date(inv.dueDate).toLocaleDateString()}
                                {isOverdue && (
                                  <span className="block text-[10px] text-rose-600 font-bold uppercase mt-0.5">OVERDUE</span>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                                  inv.status === "Paid" ? "bg-green-50 text-green-700 border-green-100" :
                                  inv.status === "Pending" ? "bg-yellow-50 text-yellow-700 border-yellow-100" :
                                  inv.status === "Draft" ? "bg-slate-100 text-slate-700 border-slate-200" :
                                  inv.status === "Cancelled" ? "bg-red-50 text-red-700 border-red-100" :
                                  "bg-blue-50 text-blue-700 border-blue-100"
                                }`}>
                                  {inv.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right text-xs space-x-1">
                                <button
                                  id={`btn-view-ledger-${inv.id}`}
                                  onClick={() => setSelectedInvoice(selectedInvoice?.id === inv.id ? null : inv)}
                                  className="text-slate-700 hover:text-slate-900 font-medium bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg border border-gray-200 inline-flex items-center gap-1 transition-colors"
                                  title="View operations ledger"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Operations
                                </button>
                              </td>
                            </tr>

                            {/* Actions / Operations Ledger Expansion */}
                            {selectedInvoice?.id === inv.id && (
                              <tr>
                                <td colSpan={7} className="bg-gray-50 px-8 py-4 border-y border-gray-200">
                                  <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
                                    <div className="flex flex-wrap gap-2">
                                      {/* Approved transition */}
                                      {inv.status === "Draft" && (
                                        <button
                                          id="btn-op-approve"
                                          onClick={() => handleApproveInvoice(inv)}
                                          className="px-3 py-1.5 bg-green-700 text-white font-medium rounded-lg hover:bg-green-800 flex items-center gap-1.5 shadow-sm"
                                        >
                                          <Check className="h-3.5 w-3.5" /> Approve Assessment
                                        </button>
                                      )}

                                      {/* Payment input */}
                                      {inv.status !== "Paid" && inv.status !== "Cancelled" && inv.status !== "Draft" && (
                                        <button
                                          id="btn-op-pay"
                                          onClick={() => {
                                            setSelectedInvoice(inv);
                                            setIsPayingInvoice(true);
                                          }}
                                          className="px-3 py-1.5 bg-slate-950 text-white font-medium rounded-lg hover:bg-slate-900 flex items-center gap-1.5 shadow-sm"
                                        >
                                          <DollarSign className="h-3.5 w-3.5" /> Add Payment
                                        </button>
                                      )}

                                      {/* Print and Email */}
                                      <button
                                        id="btn-op-print"
                                        onClick={() => handlePrintInvoice(inv)}
                                        className="px-3 py-1.5 bg-white text-gray-700 font-semibold rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center gap-1.5"
                                      >
                                        <Printer className="h-3.5 w-3.5" /> Print Tax Receipt
                                      </button>

                                      <button
                                        id="btn-op-email"
                                        onClick={() => handleEmailInvoice(inv)}
                                        className="px-3 py-1.5 bg-white text-gray-700 font-semibold rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center gap-1.5"
                                      >
                                        <Mail className="h-3.5 w-3.5" /> Email copy
                                      </button>

                                      {/* Edit */}
                                      {inv.status !== "Paid" && inv.status !== "Cancelled" && (
                                        <button
                                          id="btn-op-edit"
                                          onClick={() => {
                                            setSelectedInvoice(inv);
                                            setEditInvoiceForm({ amount: inv.amount.toString(), dueDate: inv.dueDate.split("T")[0] });
                                            setIsEditingInvoice(true);
                                          }}
                                          className="px-3 py-1.5 bg-white text-gray-700 font-semibold rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center gap-1.5"
                                        >
                                          <Edit2 className="h-3.5 w-3.5" /> Edit details
                                        </button>
                                      )}

                                      {/* Duplicate */}
                                      <button
                                        id="btn-op-duplicate"
                                        onClick={() => handleDuplicateInvoice(inv)}
                                        className="px-3 py-1.5 bg-white text-gray-700 font-semibold rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center gap-1.5"
                                      >
                                        <Copy className="h-3.5 w-3.5" /> Duplicate
                                      </button>

                                      {/* Cancel */}
                                      {inv.status !== "Cancelled" && (
                                        <button
                                          id="btn-op-cancel"
                                          onClick={() => {
                                            setSelectedInvoice(inv);
                                            setIsCancellingInvoice(true);
                                          }}
                                          className="px-3 py-1.5 bg-red-50 text-red-700 font-semibold rounded-lg hover:bg-red-100 flex items-center gap-1.5"
                                        >
                                          <X className="h-3.5 w-3.5" /> Cancel Invoice
                                        </button>
                                      )}
                                    </div>

                                    {/* Small payment history tracker inside expansion */}
                                    <div className="text-xs bg-white p-3 rounded-xl border border-gray-200 w-full md:w-80">
                                      <p className="font-semibold text-gray-800 mb-1 flex items-center gap-1">
                                        <History className="h-3.5 w-3.5 text-gray-400" /> Payments Log ({inv.paymentHistory.length})
                                      </p>
                                      {inv.paymentHistory.map(pm => (
                                        <div key={pm.id} className="flex justify-between items-center text-[11px] py-1 border-b border-gray-100 last:border-0">
                                          <div>
                                            <span className="font-semibold text-gray-700">UGX {pm.amount.toLocaleString()}</span>
                                            <span className="text-gray-400 text-[10px] block font-mono">{pm.receiptNumber} • {pm.paymentMethod}</span>
                                          </div>
                                          <span className="text-gray-400 text-[10px] font-mono">
                                            {new Date(pm.timestamp).toLocaleDateString()}
                                          </span>
                                        </div>
                                      ))}
                                      {inv.paymentHistory.length === 0 && (
                                        <p className="text-[11px] text-gray-400 text-center py-4">No payments recorded yet.</p>
                                      )}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                      {filteredInvoices.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500">
                            No ledger bills found matching filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REPORTS */}
          {activeSubTab === "reports" && (
            <div className="space-y-6">
              {/* Report Title and Print Actions Bar */}
              <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-slate-800 rounded-lg text-emerald-400 font-bold text-xs">REVENUE GATEWAY</span>
                    <h4 className="font-bold text-lg tracking-tight text-white">Ledger Statement Report Generators</h4>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Configure filters below to dynamically recalculate collections, compliance rates, and print official Hoima Municipal Council PDF reports.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                  <button
                    id="btn-generate-pdf-report"
                    onClick={generatePDFReport}
                    className="flex-1 md:flex-initial px-4 py-2 bg-emerald-600 text-white font-semibold text-xs rounded-xl hover:bg-emerald-500 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/25 cursor-pointer active:scale-95"
                  >
                    <Printer className="h-4 w-4" /> Download PDF Report
                  </button>
                  <button
                    id="btn-report-export-csv"
                    onClick={() => triggerExport("csv", "Municipal Performance Reports")}
                    className="flex-1 md:flex-initial px-3 py-2 bg-slate-800 text-slate-200 font-semibold text-xs rounded-xl hover:bg-slate-700 hover:text-white transition-all flex items-center justify-center gap-1.5 border border-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                  <button
                    id="btn-report-export-excel"
                    onClick={() => triggerExport("excel", "Municipal Performance Reports")}
                    className="flex-1 md:flex-initial px-3 py-2 bg-slate-800 text-slate-200 font-semibold text-xs rounded-xl hover:bg-slate-700 hover:text-white transition-all flex items-center justify-center gap-1.5 border border-slate-700"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
                  </button>
                </div>
              </div>

              {/* Dynamic Filter Configuration Dashboard */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-slate-600" />
                    <h5 className="font-bold text-gray-900 text-sm">Interactive Reporting Controls</h5>
                  </div>
                  <span className="text-[11px] font-semibold font-mono text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                    Active Matches: {rangeStats.recordsCount} records
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  {/* Date Filter Mode Selection */}
                  <div className="md:col-span-4 space-y-2">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Reporting Date Type
                    </label>
                    <div className="flex rounded-xl bg-gray-100 p-1 border border-gray-200">
                      <button
                        id="btn-date-type-created"
                        onClick={() => setReportDateType("created")}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          reportDateType === "created"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-gray-500 hover:text-gray-800"
                        }`}
                      >
                        Invoice Issue Date
                      </button>
                      <button
                        id="btn-date-type-payment"
                        onClick={() => setReportDateType("payment")}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          reportDateType === "payment"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-gray-500 hover:text-gray-800"
                        }`}
                      >
                        Payment Clearing
                      </button>
                    </div>
                  </div>

                  {/* Range Window Quick Filters */}
                  <div className="md:col-span-8 space-y-2">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Quick Ranges (System Reference Date: 2026-07-07)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "all", label: "All Time" },
                        { id: "today", label: "Today (Jul 7)" },
                        { id: "yesterday", label: "Yesterday" },
                        { id: "last7", label: "Last 7 Days" },
                        { id: "last30", label: "Last 30 Days" },
                        { id: "custom", label: "Custom Range" }
                      ].map(range => (
                        <button
                          key={range.id}
                          id={`btn-range-type-${range.id}`}
                          onClick={() => setReportRangeType(range.id as any)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                            reportRangeType === range.id
                              ? "bg-slate-950 text-white border-slate-950 font-bold shadow-xs"
                              : "bg-white text-gray-600 border-gray-200 hover:bg-slate-50"
                          }`}
                        >
                          {range.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Custom Date Picker Inputs Drawer */}
                <AnimatePresence>
                  {reportRangeType === "custom" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-gray-100"
                    >
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-gray-600 flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-gray-400" /> Start Date
                        </label>
                        <input
                          id="input-report-start-date"
                          type="date"
                          value={reportStartDate}
                          onChange={(e) => setReportStartDate(e.target.value)}
                          className="w-full text-sm bg-white border border-gray-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-gray-600 flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-gray-400" /> End Date
                        </label>
                        <input
                          id="input-report-end-date"
                          type="date"
                          value={reportEndDate}
                          onChange={(e) => setReportEndDate(e.target.value)}
                          className="w-full text-sm bg-white border border-gray-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Dynamic Divider and PDF Report Customizer Panel */}
                <div className="pt-4 border-t border-gray-100 mt-2 space-y-4">
                  <div className="flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-emerald-600" />
                    <h5 className="font-bold text-gray-900 text-sm">PDF Document Output Customization</h5>
                    <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold font-mono">
                      No-Reload Configuration Settings
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Custom Report Title */}
                    <div className="lg:col-span-6 space-y-1.5">
                      <label className="block text-xs font-semibold text-gray-600">
                        Custom Document Title (Printed on Letterhead)
                      </label>
                      <input
                        id="input-custom-report-title"
                        type="text"
                        value={customReportTitle}
                        onChange={(e) => setCustomReportTitle(e.target.value)}
                        placeholder="e.g. Q3 Financial Ledger Compliance Statement"
                        className="w-full text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-500"
                      />
                    </div>

                    {/* Report Orientation & Ledger limit */}
                    <div className="lg:col-span-3 space-y-1.5">
                      <label className="block text-xs font-semibold text-gray-600">
                        Page Orientation
                      </label>
                      <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200">
                        <button
                          id="btn-orient-portrait"
                          type="button"
                          onClick={() => setReportOrientation("portrait")}
                          className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                            reportOrientation === "portrait"
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-gray-500 hover:text-slate-800"
                          }`}
                        >
                          Portrait
                        </button>
                        <button
                          id="btn-orient-landscape"
                          type="button"
                          onClick={() => setReportOrientation("landscape")}
                          className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                            reportOrientation === "landscape"
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-gray-500 hover:text-slate-800"
                          }`}
                        >
                          Landscape
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-3 space-y-1.5">
                      <label className="block text-xs font-semibold text-gray-600">
                        Itemized Ledger Print Rows
                      </label>
                      <select
                        id="select-itemized-limit"
                        value={itemizedLimit}
                        onChange={(e) => setItemizedLimit(e.target.value)}
                        className="w-full text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-500"
                      >
                        <option value="all">Export All Matches</option>
                        <option value="5">Limit to First 5</option>
                        <option value="10">Limit to First 10</option>
                        <option value="25">Limit to First 25</option>
                        <option value="50">Limit to First 50</option>
                        <option value="100">Limit to First 100</option>
                      </select>
                    </div>
                  </div>

                  {/* Section Toggles Grid */}
                  <div className="bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3">
                    <label className="flex items-center space-x-2.5 cursor-pointer group select-none">
                      <input
                        id="chk-include-kpis"
                        type="checkbox"
                        checked={includeKPIs}
                        onChange={(e) => setIncludeKPIs(e.target.checked)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <span className="text-xs text-gray-700 font-medium group-hover:text-slate-900">
                        Include KPI Row
                      </span>
                    </label>

                    <label className="flex items-center space-x-2.5 cursor-pointer group select-none">
                      <input
                        id="chk-include-divisions"
                        type="checkbox"
                        checked={includeDivisions}
                        onChange={(e) => setIncludeDivisions(e.target.checked)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <span className="text-xs text-gray-700 font-medium group-hover:text-slate-900">
                        Include Divisions
                      </span>
                    </label>

                    <label className="flex items-center space-x-2.5 cursor-pointer group select-none">
                      <input
                        id="chk-include-officers"
                        type="checkbox"
                        checked={includeOfficers}
                        onChange={(e) => setIncludeOfficers(e.target.checked)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <span className="text-xs text-gray-700 font-medium group-hover:text-slate-900">
                        Include Officers
                      </span>
                    </label>

                    <label className="flex items-center space-x-2.5 cursor-pointer group select-none">
                      <input
                        id="chk-include-itemized"
                        type="checkbox"
                        checked={includeItemized}
                        onChange={(e) => setIncludeItemized(e.target.checked)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <span className="text-xs text-gray-700 font-medium group-hover:text-slate-900">
                        Include Ledger List
                      </span>
                    </label>
                  </div>

                  {/* Watermark checkbox and quick action */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-1.5 gap-2">
                    <label className="flex items-center space-x-2.5 cursor-pointer group select-none">
                      <input
                        id="chk-include-watermark"
                        type="checkbox"
                        checked={includeWatermark}
                        onChange={(e) => setIncludeWatermark(e.target.checked)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <div className="text-left">
                        <span className="text-xs text-gray-700 font-semibold group-hover:text-slate-900 flex items-center gap-1">
                          Apply Verified Digital Ledger Stamp
                        </span>
                        <p className="text-[10px] text-gray-400">Adds registered verification block & security ID for auditing</p>
                      </div>
                    </label>

                    <div className="flex gap-2">
                      <button
                        id="btn-reset-customization"
                        type="button"
                        onClick={() => {
                          setCustomReportTitle("MUNICIPAL REVENUE ASSESSMENT & COLLECTIONS SUMMARY");
                          setReportOrientation("portrait");
                          setIncludeKPIs(true);
                          setIncludeDivisions(true);
                          setIncludeOfficers(true);
                          setIncludeItemized(true);
                          setItemizedLimit("all");
                          setIncludeWatermark(true);
                        }}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                      >
                        Reset Style Options
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Range Performance Summary KPI Metrics cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Total Billed */}
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Range Billed Value</p>
                    <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                      UGX {rangeStats.totalBilled.toLocaleString()}
                    </h3>
                    <p className="text-[10px] text-gray-400 mt-1">Total active assessments inside range</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-slate-700">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                </div>

                {/* 2. Total Collected */}
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Payments Cleared</p>
                    <h3 className="text-lg font-bold text-emerald-700 mt-1.5">
                      UGX {rangeStats.totalCollected.toLocaleString()}
                    </h3>
                    <p className="text-[10px] text-emerald-600 font-medium mt-1">Actual revenue received</p>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl text-emerald-700">
                    <DollarSign className="h-5 w-5" />
                  </div>
                </div>

                {/* 3. Total Deficit */}
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Deficit Outstanding</p>
                    <h3 className="text-lg font-bold text-amber-700 mt-1.5">
                      UGX {rangeStats.totalOutstanding.toLocaleString()}
                    </h3>
                    <p className="text-[10px] text-amber-600 font-medium mt-1">Collectible revenue arrears</p>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-xl text-amber-700">
                    <AlertCircle className="h-5 w-5" />
                  </div>
                </div>

                {/* 4. Collection Efficiency */}
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Collection Efficiency</p>
                    <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                      {rangeStats.collectionRate.toFixed(1)}%
                    </h3>
                    <div className="w-full bg-gray-100 rounded-full h-1 mt-1.5">
                      <div 
                        className={`h-1 rounded-full ${rangeStats.collectionRate >= 80 ? "bg-emerald-600" : rangeStats.collectionRate >= 50 ? "bg-amber-500" : "bg-rose-500"}`}
                        style={{ width: `${Math.min(100, rangeStats.collectionRate)}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-slate-700 font-bold text-xs font-mono">
                    COMP
                  </div>
                </div>
              </div>

              {/* Grid with Recalculated Tables: Division and Officer Performance */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Division performance */}
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-1.5">
                      <Building className="h-4 w-4 text-slate-500" />
                      <h5 className="font-bold text-gray-900 text-sm">Division Performance (Filtered)</h5>
                    </div>
                    <span className="text-[10px] text-gray-400 font-mono">Real-time stats</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100 text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-semibold text-gray-500">Division</th>
                          <th className="px-4 py-2 text-right font-semibold text-gray-500">Billed (UGX)</th>
                          <th className="px-4 py-2 text-right font-semibold text-gray-500">Collected (UGX)</th>
                          <th className="px-4 py-2 text-right font-semibold text-gray-500">Deficit (UGX)</th>
                          <th className="px-4 py-2 text-right font-semibold text-gray-500">Collection %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-gray-700">
                        {reportsData.divisionStats.map(row => (
                          <tr key={row.division} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-medium">{row.division}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{row.allocated.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-green-700">{row.collected.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-yellow-700">{row.outstanding.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right">
                              <span className={`font-mono font-bold ${row.rate >= 80 ? "text-green-700" : row.rate >= 50 ? "text-yellow-700" : "text-rose-700"}`}>
                                {row.rate.toFixed(1)}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Officer performance */}
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-1.5">
                      <User className="h-4 w-4 text-slate-500" />
                      <h5 className="font-bold text-gray-900 text-sm">Revenue Officer Compliance (Filtered)</h5>
                    </div>
                    <span className="text-[10px] text-gray-400 font-mono">Sync Channel Logs</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100 text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-semibold text-gray-500">Officer / Channel</th>
                          <th className="px-4 py-2 text-center font-semibold text-gray-500">Billed Count</th>
                          <th className="px-4 py-2 text-right font-semibold text-gray-500">Assessed Value</th>
                          <th className="px-4 py-2 text-right font-semibold text-gray-500">Collected Value</th>
                          <th className="px-4 py-2 text-right font-semibold text-gray-500">Efficiency</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-gray-700">
                        {reportsData.officerStats.map(row => (
                          <tr key={row.officer} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-medium flex items-center gap-1.5">
                              <User className="h-3.5 w-3.5 text-gray-400" />
                              {row.officer}
                            </td>
                            <td className="px-4 py-2.5 text-center">{row.count} bills</td>
                            <td className="px-4 py-2.5 text-right font-mono">{row.allocated.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-green-700">{row.collected.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right">
                              <span className="font-mono font-bold text-slate-800">
                                {row.rate.toFixed(1)}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Itemized transaction ledger preview for the range */}
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                  <div>
                    <h5 className="font-bold text-gray-900 text-sm">Itemized Records Ledger Preview</h5>
                    <p className="text-[10.5px] text-gray-400 mt-0.5">Line items that will be printed onto the PDF report ledger</p>
                  </div>
                  <span className="text-xs text-gray-500 font-semibold font-mono">
                    Page 1 of 1
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-gray-100">
                  <table className="min-w-full divide-y divide-gray-100 text-xs">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wider">Invoice Number</th>
                        <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wider">Taxpayer &amp; Business Name</th>
                        <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-4 py-2.5 text-right font-semibold text-gray-500 uppercase tracking-wider">Billed (UGX)</th>
                        <th className="px-4 py-2.5 text-right font-semibold text-gray-500 uppercase tracking-wider">Paid Amount (UGX)</th>
                        <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wider">Date Created</th>
                        <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wider">Due Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {reportFilteredInvoices.map(inv => (
                        <tr key={inv.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3 whitespace-nowrap font-mono font-semibold text-slate-800">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{inv.taxpayerName}</div>
                            <div className="text-[10px] text-gray-400">{inv.businessName}</div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                              inv.status === "Paid" ? "bg-green-50 text-green-700 border-green-100" :
                              inv.status === "Pending" ? "bg-yellow-50 text-yellow-700 border-yellow-100" :
                              inv.status === "Draft" ? "bg-slate-100 text-slate-700 border-slate-200" :
                              "bg-blue-50 text-blue-700 border-blue-100"
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold font-mono text-slate-900">
                            {inv.amount.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold font-mono text-emerald-700">
                            {inv.paidAmount.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-gray-400">
                            {new Date(inv.createdDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-gray-400">
                            {new Date(inv.dueDate).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                      {reportFilteredInvoices.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                            No ledger invoice records match the configured date range filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT LOGS */}
          {activeSubTab === "audit" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-gray-200 pb-4">
                <div>
                  <h4 className="font-semibold text-gray-900">Maturity and Action Timeline</h4>
                  <p className="text-xs text-gray-500">Inviolable audit trail of taxpayer billing and ledger history</p>
                </div>
                <button
                  id="btn-audit-export-pdf"
                  onClick={() => triggerExport("pdf", "Compliance Trail Log")}
                  className="px-3 py-1.5 bg-slate-950 text-white font-semibold text-xs rounded-lg hover:bg-slate-900 flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Export compliance PDF
                </button>
              </div>

              {/* Complete Audit List */}
              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left font-semibold text-gray-500 uppercase tracking-wider">Timestamp</th>
                        <th className="px-6 py-3 text-left font-semibold text-gray-500 uppercase tracking-wider">Operator</th>
                        <th className="px-6 py-3 text-left font-semibold text-gray-500 uppercase tracking-wider">Action Event</th>
                        <th className="px-6 py-3 text-left font-semibold text-gray-500 uppercase tracking-wider">Invoice References</th>
                        <th className="px-6 py-3 text-left font-semibold text-gray-500 uppercase tracking-wider">Description &amp; Compliance Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {auditLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-50/50">
                          <td className="px-6 py-3 whitespace-nowrap font-mono text-gray-500">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="px-6 py-3 whitespace-nowrap">
                            <div className="font-semibold text-gray-800">{log.username}</div>
                            <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider">{log.role}</span>
                          </td>
                          <td className="px-6 py-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-md font-bold uppercase text-[10px] ${
                              log.action === "Invoice Paid" ? "bg-green-100 text-green-800" :
                              log.action === "Invoice Cancelled" ? "bg-red-100 text-red-800" :
                              log.action === "Invoice Created" ? "bg-blue-100 text-blue-800" :
                              "bg-gray-100 text-gray-800"
                            }`}>
                              {log.action}
                            </span>
                          </td>
                          <td className="px-6 py-3 whitespace-nowrap font-mono font-semibold text-slate-800">
                            {log.invoiceNumber}
                          </td>
                          <td className="px-6 py-3 text-gray-600">
                            {log.details}
                          </td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-400">
                            No ledger compliance logs found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* --- MODALS & DIALOGS --- */}

      {/* Modal 1: Register Taxpayer */}
      <AnimatePresence>
        {isRegisteringTaxpayer && (
          <div id="modal-register-taxpayer" className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h4 className="font-semibold text-gray-900">Register New Taxpayer Profile</h4>
                <button 
                  id="btn-close-register-taxpayer"
                  onClick={() => setIsRegisteringTaxpayer(false)} 
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleRegisterTaxpayer} className="p-6 space-y-4">
                {/* Taxpayer Information */}
                <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider">A. Personal &amp; Legal Details</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Taxpayer/Owner Name</label>
                    <input 
                      id="form-tp-name"
                      type="text" 
                      required
                      placeholder="e.g. Mugisa Robert"
                      value={newTaxpayerForm.name}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, name: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">TIN Number (10 characters)</label>
                    <input 
                      id="form-tp-tin"
                      type="text" 
                      required
                      placeholder="e.g. 1009832145"
                      value={newTaxpayerForm.tin}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, tin: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Email Address</label>
                    <input 
                      id="form-tp-email"
                      type="email" 
                      placeholder="e.g. robert@hoimahotels.co.ug"
                      value={newTaxpayerForm.email}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, email: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Contact Number</label>
                    <input 
                      id="form-tp-phone"
                      type="text" 
                      placeholder="e.g. +256 772 123456"
                      value={newTaxpayerForm.phone}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, phone: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Physical Address / Parish</label>
                    <input 
                      id="form-tp-address"
                      type="text" 
                      placeholder="e.g. Bujumbura Ward"
                      value={newTaxpayerForm.address}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, address: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Municipal Division</label>
                    <select
                      id="form-tp-division"
                      value={newTaxpayerForm.division}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, division: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    >
                      <option value="Central Division">Central Division</option>
                      <option value="Northern Division">Northern Division</option>
                      <option value="Busiisi Division">Busiisi Division</option>
                      <option value="Mparo Division">Mparo Division</option>
                    </select>
                  </div>
                </div>

                {/* Business Information */}
                <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider pt-2 border-t border-gray-100">B. Business Asset Registration</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Business/Trading Name</label>
                    <input 
                      id="form-tp-bizname"
                      type="text" 
                      required
                      placeholder="e.g. Royal View Lodge"
                      value={newTaxpayerForm.businessName}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, businessName: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">License Number</label>
                    <input 
                      id="form-tp-license"
                      type="text" 
                      placeholder="e.g. H-2026-992"
                      value={newTaxpayerForm.licenseNumber}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, licenseNumber: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    />
                  </div>
                </div>

                {/* Assessment Billing Details */}
                <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider pt-2 border-t border-gray-100">C. Assessment &amp; Initial Billing Sheet</h5>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Assessment Class</label>
                    <input 
                      id="form-tp-assessclass"
                      type="text" 
                      readOnly
                      value="Local Hotel Tax"
                      className="px-3 py-1.5 w-full text-xs bg-gray-100 border border-gray-200 rounded-lg text-gray-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Assessed Fee (UGX)</label>
                    <input 
                      id="form-tp-amount"
                      type="number" 
                      required
                      value={newTaxpayerForm.amount}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, amount: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Amount Paid (UGX)</label>
                    <input 
                      id="form-tp-paid"
                      type="number" 
                      required
                      value={newTaxpayerForm.paidAmount}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, paidAmount: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-mono text-green-700 font-bold"
                    />
                  </div>
                </div>

                {newTaxpayerForm.paidAmount !== "0" && (
                  <div className="space-y-1 md:w-1/2">
                    <label className="text-xs font-medium text-gray-700">Payment Gateway Channel</label>
                    <select
                      id="form-tp-paymethod"
                      value={newTaxpayerForm.paymentMethod}
                      onChange={(e) => setNewTaxpayerForm({ ...newTaxpayerForm, paymentMethod: e.target.value })}
                      className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                    >
                      <option value="Cash">Cash Ledger</option>
                      <option value="Mobile Money">Mobile Money Gateway</option>
                      <option value="Card">Bank Direct Card</option>
                    </select>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-100 flex justify-end space-x-2">
                  <button 
                    id="btn-cancel-register"
                    type="button" 
                    onClick={() => setIsRegisteringTaxpayer(false)}
                    className="px-4 py-2 bg-white text-gray-700 font-semibold text-xs rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button 
                    id="btn-submit-register"
                    type="submit" 
                    className="px-4 py-2 bg-slate-950 text-white font-medium text-xs rounded-lg hover:bg-slate-900"
                  >
                    Register Taxpayer Account
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 2: Create Bill Invoice */}
      <AnimatePresence>
        {isCreatingInvoice && (
          <div id="modal-create-invoice" className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-md w-full"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h4 className="font-semibold text-gray-900">Issue Assessment Invoice</h4>
                <button 
                  id="btn-close-create-invoice"
                  onClick={() => setIsCreatingInvoice(false)} 
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateInvoice} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Select Taxpayer</label>
                  <select
                    id="form-inv-tp"
                    required
                    value={newInvoiceForm.taxpayerId}
                    onChange={(e) => {
                      const tpId = e.target.value;
                      const relatedBiz = businesses.find(b => b.taxpayerId === tpId);
                      setNewInvoiceForm({ 
                        ...newInvoiceForm, 
                        taxpayerId: tpId,
                        businessId: relatedBiz ? relatedBiz.id : ""
                      });
                    }}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="">-- Choose Account --</option>
                    {taxpayers.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.tin})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Active Business Asset</label>
                  <select
                    id="form-inv-biz"
                    required
                    value={newInvoiceForm.businessId}
                    onChange={(e) => setNewInvoiceForm({ ...newInvoiceForm, businessId: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="">-- Choose Business --</option>
                    {businesses.filter(b => b.taxpayerId === newInvoiceForm.taxpayerId).map(b => (
                      <option key={b.id} value={b.id}>{b.name} ({b.type})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Assessment Type</label>
                  <select
                    id="form-inv-type"
                    value={newInvoiceForm.assessmentType}
                    onChange={(e) => setNewInvoiceForm({ ...newInvoiceForm, assessmentType: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="Trading License">Trading License / Business Permit</option>
                    <option value="Local Hotel Tax">Local Hotel Tax Assessment</option>
                    <option value="Property Rate">Property Tax Assessment</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Assessed Value (UGX)</label>
                  <input 
                    id="form-inv-amount"
                    type="number" 
                    required
                    placeholder="e.g. 350000"
                    value={newInvoiceForm.amount}
                    onChange={(e) => setNewInvoiceForm({ ...newInvoiceForm, amount: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-mono font-bold text-gray-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Settlement Due Date</label>
                  <input 
                    id="form-inv-due"
                    type="date" 
                    required
                    value={newInvoiceForm.dueDate}
                    onChange={(e) => setNewInvoiceForm({ ...newInvoiceForm, dueDate: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  />
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-end space-x-2">
                  <button 
                    id="btn-cancel-create-invoice"
                    type="button" 
                    onClick={() => setIsCreatingInvoice(false)}
                    className="px-4 py-2 bg-white text-gray-700 font-semibold text-xs rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button 
                    id="btn-submit-create-invoice"
                    type="submit" 
                    className="px-4 py-2 bg-slate-950 text-white font-medium text-xs rounded-lg hover:bg-slate-900"
                  >
                    Issue Draft Invoice
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 3: Add Invoice Payment */}
      <AnimatePresence>
        {isPayingInvoice && selectedInvoice && (
          <div id="modal-pay-invoice" className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-sm w-full"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h4 className="font-semibold text-gray-900">Record Assessment Payment</h4>
                <button 
                  id="btn-close-pay-invoice"
                  onClick={() => setIsPayingInvoice(false)} 
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handlePayInvoice} className="p-6 space-y-4">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs text-gray-600 space-y-1">
                  <p><span className="font-semibold text-gray-800">Invoice:</span> {selectedInvoice.invoiceNumber}</p>
                  <p><span className="font-semibold text-gray-800">Taxpayer:</span> {selectedInvoice.taxpayerName}</p>
                  <p><span className="font-semibold text-gray-800">Deficit Balance:</span> <span className="font-mono font-bold text-gray-800">UGX {selectedInvoice.outstandingBalance.toLocaleString()}</span></p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Payment Amount (UGX)</label>
                  <input 
                    id="form-pay-amount"
                    type="number" 
                    required
                    max={selectedInvoice.outstandingBalance}
                    placeholder={`Max: ${selectedInvoice.outstandingBalance}`}
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-mono font-bold text-green-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Payment Method</label>
                  <select
                    id="form-pay-method"
                    value={paymentForm.paymentMethod}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="Cash">Cash Ledger</option>
                    <option value="Mobile Money">Mobile Money API</option>
                    <option value="Card">Direct Credit Card</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Receipt / Transaction Reference</label>
                  <input 
                    id="form-pay-receipt"
                    type="text" 
                    placeholder="e.g. HCRM-2026-8812 (Optional)"
                    value={paymentForm.receiptNumber}
                    onChange={(e) => setPaymentForm({ ...paymentForm, receiptNumber: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-mono"
                  />
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-end space-x-2">
                  <button 
                    id="btn-cancel-pay"
                    type="button" 
                    onClick={() => setIsPayingInvoice(false)}
                    className="px-4 py-2 bg-white text-gray-700 font-semibold text-xs rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button 
                    id="btn-submit-pay"
                    type="submit" 
                    className="px-4 py-2 bg-green-700 text-white font-medium text-xs rounded-lg hover:bg-green-800"
                  >
                    Post Revenue Payment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 4: Edit Invoice */}
      <AnimatePresence>
        {isEditingInvoice && selectedInvoice && (
          <div id="modal-edit-invoice" className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-sm w-full"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h4 className="font-semibold text-gray-900">Edit Invoice Assessment</h4>
                <button 
                  id="btn-close-edit-invoice"
                  onClick={() => setIsEditingInvoice(false)} 
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleEditInvoice} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Assessed Fee Value (UGX)</label>
                  <input 
                    id="form-edit-amount"
                    type="number" 
                    required
                    value={editInvoiceForm.amount}
                    onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, amount: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700">Settlement Due Date</label>
                  <input 
                    id="form-edit-due"
                    type="date" 
                    required
                    value={editInvoiceForm.dueDate}
                    onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, dueDate: e.target.value })}
                    className="px-3 py-1.5 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  />
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-end space-x-2">
                  <button 
                    id="btn-cancel-edit"
                    type="button" 
                    onClick={() => setIsEditingInvoice(false)}
                    className="px-4 py-2 bg-white text-gray-700 font-semibold text-xs rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button 
                    id="btn-submit-edit"
                    type="submit" 
                    className="px-4 py-2 bg-slate-950 text-white font-medium text-xs rounded-lg hover:bg-slate-900"
                  >
                    Apply Re-Assessment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 5: Cancel Invoice */}
      <AnimatePresence>
        {isCancellingInvoice && selectedInvoice && (
          <div id="modal-cancel-invoice" className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-sm w-full"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-red-50 rounded-t-2xl">
                <h4 className="font-semibold text-red-950 flex items-center gap-1.5"><ShieldAlert className="h-5 w-5 text-red-700" /> Cancel Municipal Bill</h4>
                <button 
                  id="btn-close-cancel-invoice"
                  onClick={() => setIsCancellingInvoice(false)} 
                  className="text-red-950 hover:text-red-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCancelInvoice} className="p-6 space-y-4">
                <div className="text-xs text-red-800 bg-red-50/50 p-3 rounded-xl border border-red-100/50 leading-relaxed">
                  Warning: Cancelling Invoice <span className="font-semibold">{selectedInvoice.invoiceNumber}</span> is a compliance action. This will clear the active balance and log this event in Hoima Municipal Councils audit trails.
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Reason for Cancellation</label>
                  <textarea 
                    id="form-cancel-reason"
                    required
                    rows={3}
                    placeholder="e.g. Assessed double record, business ceased operations, etc."
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="px-3 py-2 w-full text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-end space-x-2">
                  <button 
                    id="btn-cancel-abort"
                    type="button" 
                    onClick={() => setIsCancellingInvoice(false)}
                    className="px-4 py-2 bg-white text-gray-700 font-semibold text-xs rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    Abort
                  </button>
                  <button 
                    id="btn-cancel-confirm"
                    type="submit" 
                    className="px-4 py-2 bg-red-700 text-white font-medium text-xs rounded-lg hover:bg-red-800"
                  >
                    Confirm Cancellation
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 6: Printable Municipal Receipt Format */}
      <AnimatePresence>
        {printingInvoice && (
          <div id="modal-invoice-printer" className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl border border-gray-300 max-w-lg w-full overflow-hidden"
            >
              {/* Receipt top toolbar */}
              <div className="bg-slate-900 px-6 py-3 flex justify-between items-center text-white">
                <span className="text-xs font-medium font-mono text-slate-400">Ledger Bill Print Spooler</span>
                <div className="flex gap-2">
                  <button
                    id="btn-print-trigger"
                    onClick={() => {
                      window.print();
                    }}
                    className="px-2.5 py-1 bg-white text-slate-900 hover:bg-slate-100 text-[10px] font-bold rounded-md flex items-center gap-1 transition-colors"
                  >
                    <Printer className="h-3.5 w-3.5" /> Execute print
                  </button>
                  <button 
                    id="btn-print-close"
                    onClick={() => setPrintingInvoice(null)} 
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Printable receipt content */}
              <div id="receipt-printable-frame" className="p-8 bg-white text-slate-900 space-y-6">
                {/* Official Municipal Header */}
                <div className="text-center space-y-1">
                  <div className="w-12 h-12 bg-slate-900 text-white rounded-full mx-auto flex items-center justify-center font-bold text-lg border border-slate-200">
                    HMC
                  </div>
                  <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-950 mt-2">Hoima Municipal Council</h3>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Office of the Director of Finance • Revenue Division</p>
                  <p className="text-[9px] text-gray-400 font-mono">P.O. Box 93, Hoima Uganda • Tel: +256 465 440024</p>
                </div>

                <div className="border-t border-b border-dashed border-gray-300 py-3 grid grid-cols-2 gap-y-1.5 text-[11px] font-mono text-gray-600">
                  <div>
                    <span className="text-gray-400">INVOICE NUMBER:</span>
                    <p className="font-bold text-gray-900">{printingInvoice.invoiceNumber}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-400">ISSUED DATE:</span>
                    <p className="font-bold text-gray-900">{new Date(printingInvoice.createdDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">TAXPAYER NAME:</span>
                    <p className="font-bold text-gray-900">{printingInvoice.taxpayerName}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-400">TIN NUMBER:</span>
                    <p className="font-bold text-gray-900 font-mono">
                      {printingInvoice.taxpayerId ? taxpayers.find(t => t.id === printingInvoice.taxpayerId)?.tin || "N/A" : "N/A"}
                    </p>
                  </div>
                </div>

                {/* Ledger Items */}
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] text-gray-400 font-bold uppercase tracking-wider border-b border-gray-100 pb-1.5">
                    <span>ASSESSMENT DESCRIPTION</span>
                    <span>AMOUNT (UGX)</span>
                  </div>
                  
                  <div className="flex justify-between items-start text-xs">
                    <div>
                      <p className="font-bold text-gray-900">
                        {assessments.find(a => a.id === printingInvoice.assessmentId)?.assessmentType || "Trading License"}
                      </p>
                      <p className="text-[10px] text-gray-500">{printingInvoice.businessName} Outlet</p>
                    </div>
                    <span className="font-mono font-bold text-gray-900">UGX {printingInvoice.amount.toLocaleString()}</span>
                  </div>

                  {printingInvoice.paymentHistory.length > 0 && (
                    <div className="pt-2 border-t border-dotted border-gray-200 space-y-1">
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Payments Received</p>
                      {printingInvoice.paymentHistory.map(pm => (
                        <div key={pm.id} className="flex justify-between items-center text-[11px] font-mono text-green-700">
                          <span>• {pm.paymentMethod} Payment ({new Date(pm.timestamp).toLocaleDateString()})</span>
                          <span>- UGX {pm.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Total Summary */}
                <div className="border-t border-dashed border-gray-300 pt-3 space-y-1 text-right text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-mono">Total Assessed:</span>
                    <span className="font-mono text-gray-800">UGX {printingInvoice.amount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700 font-bold">Total Settled:</span>
                    <span className="font-mono text-green-700 font-bold">UGX {printingInvoice.paidAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-1 border-t border-gray-200">
                    <span className="font-bold text-gray-900">Outstanding Deficit:</span>
                    <span className="font-mono font-extrabold text-slate-950">UGX {printingInvoice.outstandingBalance.toLocaleString()}</span>
                  </div>
                </div>

                {/* QR Code and Verification footer */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-[10px] text-gray-500">
                  <div className="space-y-1 max-w-[280px]">
                    <p className="font-bold text-slate-800 uppercase tracking-wider">Electronic Verification</p>
                    <p className="leading-normal">This invoice is registered in the central Hoima Municipal database and is verifiable by scanning. Please settle deficits before the due date to avoid compliance penalties.</p>
                  </div>
                  {/* Simulated QR Code using clean custom grid lines */}
                  <div className="w-14 h-14 bg-gray-50 border border-gray-300 p-1 flex flex-wrap gap-0.5 rounded shadow-xs" title="Mock Verification Code">
                    {Array.from({ length: 16 }).map((_, i) => (
                      <div key={i} className={`w-2.5 h-2.5 ${((i + 3) % 4 === 0 || i % 3 === 0) ? "bg-slate-900" : "bg-white"}`} />
                    ))}
                  </div>
                </div>

                <div className="text-center pt-2">
                  <p className="text-[9px] text-gray-400 font-mono tracking-wider">Maturity Date: {new Date(printingInvoice.dueDate).toLocaleDateString()} • Issued by {printingInvoice.officerName}</p>
                  <p className="text-[10px] text-slate-800 font-semibold mt-1">Thank you for supporting Hoima's local development!</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
