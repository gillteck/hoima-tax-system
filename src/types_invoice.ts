import { UserRole } from "./types";

export interface Taxpayer {
  id: string;
  name: string;
  tin: string;
  email: string;
  phone: string;
  address: string;
  division: string;
  registeredAt: string;
  registeredBy?: string; // Officer Name / POS Serial
}

export interface Business {
  id: string;
  taxpayerId: string;
  name: string;
  licenseNumber: string;
  type: string; // e.g. "Hotel", "Retail", "Restaurant"
  division: string;
  status: "Active" | "Inactive";
  registeredAt: string;
}

export interface PaymentItem {
  id: string;
  invoiceId: string;
  amount: number;
  paymentMethod: "Cash" | "Mobile Money" | "Card";
  receiptNumber: string;
  timestamp: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  taxpayerId: string;
  taxpayerName: string;
  businessId: string;
  businessName: string;
  assessmentId: string;
  amount: number;
  paidAmount: number;
  outstandingBalance: number;
  dueDate: string;
  createdDate: string;
  status: "Draft" | "Approved" | "Paid" | "Pending" | "Overdue" | "Cancelled";
  officerId: string;
  officerName: string;
  paymentHistory: PaymentItem[];
}

export interface Assessment {
  id: string;
  invoiceId: string;
  taxpayerId: string;
  assessmentType: string; // e.g., "Local Hotel Tax", "Trading License", "Property Tax"
  amount: number;
  status: "Approved" | "Pending" | "Cancelled";
  assessmentDate: string;
}

export interface InvoiceAuditLog {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  username: string;
  role: UserRole;
  action: "Invoice Created" | "Invoice Printed" | "Invoice Paid" | "Invoice Cancelled" | "Invoice Approved" | "Invoice Edited";
  details: string;
  timestamp: string;
}
