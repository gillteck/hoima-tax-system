/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  SUPER_ADMIN = "Super Administrator",
  FINANCE_MANAGER = "Finance Manager",
  REVENUE_SUPERVISOR = "Revenue Supervisor",
  REVENUE_OFFICER = "Revenue Officer",
  AUDITOR = "Auditor"
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  division?: string;
  active: boolean;
}

export interface Hotel {
  id: string;
  name: string;
  tin: string;
  owner: string;
  phone: string;
  lat: number;
  lng: number;
  division: string;
  parish: string;
  license: string;
  status: "active" | "suspended";
}

export interface RevenueOfficer {
  id: string;
  name: string;
  userId: string;
  posMachineId?: string; // Currently assigned POS serial
  division: string;
  parish: string;
  collectionArea: string;
  status: "active" | "suspended";
  phone: string;
}

export interface POSMachine {
  id: string;
  serialNumber: string;
  imei: string;
  simNumber: string;
  officerId?: string; // Assigned Officer ID
  status: "online" | "offline" | "lost" | "maintenance";
  lastSync?: string;
  lat?: number;
  lng?: number;
  lastResetAt?: string; // Timestamp of the last day's closing / machine reset
}

export interface CashHandover {
  id: string;
  posMachineId: string; // Serial number of the POS machine
  officerId: string; // Collector Officer ID
  officerName: string; // Collector Officer Name
  amountExpected: number; // Calculated total cash collected since lastResetAt
  amountHandedOver: number; // Cash physically handed over by collector
  difference: number; // Discrepancy between handed over and expected
  handoverDate: string; // Timestamp of handover submission
  status: "Pending" | "Approved";
  approvedAt?: string; // Timestamp of admin approval
  approvedBy?: string; // Admin user who approved
}

export interface Transaction {
  id: string;
  receiptNumber: string;
  hotelId: string;
  hotelName: string; // denormalized for easy rendering
  officerId: string;
  officerName: string; // denormalized
  posMachineId: string; // serial number
  posMachineIdDb: string; // db id
  amount: number;
  paymentMethod: "Cash" | "Mobile Money" | "Card";
  status: "Pending" | "Completed" | "Cancelled" | "Refunded" | "Failed";
  revenueType: "Hotel Tax";
  gps: string;
  timestamp: string;
  syncedToIras: boolean;
  irasSyncTime?: string;
}

export interface AuditLog {
  id: string;
  username: string;
  role: UserRole;
  action: string;
  target: string;
  deviceId?: string;
  ipAddress: string;
  gps?: string;
  timestamp: string;
}

export interface IrasLog {
  id: string;
  type: "auth" | "payment" | "assessment" | "verification";
  transactionId?: string;
  status: "success" | "failed" | "retrying";
  errorMessage?: string;
  retries: number;
  timestamp: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "success" | "error";
  read: boolean;
  timestamp: string;
}

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  description: string;
}
