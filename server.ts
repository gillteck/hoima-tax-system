/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { 
  UserRole, User, Hotel, RevenueOfficer, POSMachine, Transaction, 
  AuditLog, IrasLog, Notification, SystemSetting, CashHandover
} from "./src/types";
import {
  Taxpayer, Business, PaymentItem, Invoice, Assessment, InvoiceAuditLog
} from "./src/types_invoice";

// Database storage file path
const DB_FILE = path.join(process.cwd(), "db.json");

// Helper to write database
function saveDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error saving database file:", err);
  }
}

const INVOICE_SEEDS: any = {
  taxpayers: [
    { id: "tp-1", name: "Katusabe Jane", tin: "1002345892", email: "jane.k@hoimamarket.ug", phone: "+256 772 123456", address: "Bujumbura, Hoima", division: "Central Division", registeredAt: "2026-07-02T05:10:00.000Z" },
    { id: "tp-2", name: "Mugisha David", tin: "1009876541", email: "david.m@hoimahotels.co.ug", phone: "+256 701 987654", address: "Kijungu, Hoima", division: "Kahoora Division", registeredAt: "2026-07-02T05:30:00.000Z" },
    { id: "tp-3", name: "Byaruhanga Charles", tin: "1014567890", email: "charles.b@miikaeco.com", phone: "+256 782 456789", address: "Mparo, Hoima", division: "Mparo Division", registeredAt: "2026-07-01T10:00:00.000Z" },
    { id: "tp-4", name: "Kabatoro Beatrice", tin: "1005544332", email: "beatrice.k@kontiki.co.ug", phone: "+256 752 554433", address: "Kibingo, Hoima", division: "Busiisi Division", registeredAt: "2026-06-30T18:45:00.000Z" },
    { id: "tp-5", name: "Asaba John", tin: "1012233445", email: "john.a@kijunguhill.com", phone: "+256 775 223344", address: "Kijungu, Hoima", division: "Kahoora Division", registeredAt: "2026-07-02T01:20:00.000Z" }
  ],
  businesses: [
    { id: "biz-1", taxpayerId: "tp-1", name: "Hoima Cultural Lodge", licenseNumber: "H-2026-081", type: "Hotel", division: "Central Division", status: "Active", registeredAt: "2026-07-02T05:10:00.000Z" },
    { id: "biz-2", taxpayerId: "tp-2", name: "Crown Hotel Hoima", licenseNumber: "H-2026-042", type: "Hotel", division: "Kahoora Division", status: "Active", registeredAt: "2026-07-02T05:30:00.000Z" },
    { id: "biz-3", taxpayerId: "tp-3", name: "Miika Eco Resort Hotel", licenseNumber: "H-2026-015", type: "Hotel", division: "Mparo Division", status: "Active", registeredAt: "2026-07-01T10:00:00.000Z" },
    { id: "biz-4", taxpayerId: "tp-4", name: "Kontiki Hotel Hoima", licenseNumber: "H-2026-119", type: "Hotel", division: "Busiisi Division", status: "Active", registeredAt: "2026-06-30T18:45:00.000Z" },
    { id: "biz-5", taxpayerId: "tp-5", name: "Kijungu Hill Hotel", licenseNumber: "H-2026-094", type: "Hotel", division: "Kahoora Division", status: "Active", registeredAt: "2026-07-02T01:20:00.000Z" }
  ],
  assessments: [
    { id: "asm-1", invoiceId: "inv-1", taxpayerId: "tp-1", assessmentType: "Local Hotel Tax", amount: 450000, status: "Approved", assessmentDate: "2026-07-02T05:10:00.000Z" },
    { id: "asm-2", invoiceId: "inv-2", taxpayerId: "tp-2", assessmentType: "Local Hotel Tax", amount: 650000, status: "Approved", assessmentDate: "2026-07-02T05:30:00.000Z" },
    { id: "asm-3", invoiceId: "inv-3", taxpayerId: "tp-3", assessmentType: "Local Hotel Tax", amount: 1200000, status: "Approved", assessmentDate: "2026-07-01T10:00:00.000Z" },
    { id: "asm-4", invoiceId: "inv-4", taxpayerId: "tp-4", assessmentType: "Local Hotel Tax", amount: 350000, status: "Approved", assessmentDate: "2026-06-30T18:45:00.000Z" },
    { id: "asm-5", invoiceId: "inv-5", taxpayerId: "tp-5", assessmentType: "Local Hotel Tax", amount: 500000, status: "Approved", assessmentDate: "2026-07-02T01:20:00.000Z" },
    { id: "asm-6", invoiceId: "inv-6", taxpayerId: "tp-5", assessmentType: "Trading License", amount: 280000, status: "Approved", assessmentDate: "2026-07-03T09:00:00.000Z" },
    { id: "asm-7", invoiceId: "inv-7", taxpayerId: "tp-4", assessmentType: "Property Tax", amount: 450000, status: "Pending", assessmentDate: "2026-07-04T11:00:00.000Z" }
  ],
  invoices: [
    {
      id: "inv-1",
      invoiceNumber: "INV-2026-0001",
      taxpayerId: "tp-1",
      taxpayerName: "Katusabe Jane",
      businessId: "biz-1",
      businessName: "Hoima Cultural Lodge",
      assessmentId: "asm-1",
      amount: 450000,
      paidAmount: 450000,
      outstandingBalance: 0,
      dueDate: "2026-07-16T05:10:00.000Z",
      createdDate: "2026-07-02T05:10:00.000Z",
      status: "Paid",
      officerId: "ro-2",
      officerName: "Atugonza Mary",
      paymentHistory: [
        { id: "pm-1", invoiceId: "inv-1", amount: 450000, paymentMethod: "Mobile Money", receiptNumber: "HCRM-2026-0001", timestamp: "2026-07-02T05:11:15.000Z" }
      ]
    },
    {
      id: "inv-2",
      invoiceNumber: "INV-2026-0002",
      taxpayerId: "tp-2",
      taxpayerName: "Mugisha David",
      businessId: "biz-2",
      businessName: "Crown Hotel Hoima",
      assessmentId: "asm-2",
      amount: 650000,
      paidAmount: 650000,
      outstandingBalance: 0,
      dueDate: "2026-07-16T05:30:00.000Z",
      createdDate: "2026-07-02T05:30:00.000Z",
      status: "Paid",
      officerId: "ro-1",
      officerName: "Kato Moses",
      paymentHistory: [
        { id: "pm-2", invoiceId: "inv-2", amount: 650000, paymentMethod: "Cash", receiptNumber: "HCRM-2026-0002", timestamp: "2026-07-02T05:30:00.000Z" }
      ]
    },
    {
      id: "inv-3",
      invoiceNumber: "INV-2026-0003",
      taxpayerId: "tp-3",
      taxpayerName: "Byaruhanga Charles",
      businessId: "biz-3",
      businessName: "Miika Eco Resort Hotel",
      assessmentId: "asm-3",
      amount: 1200000,
      paidAmount: 1200000,
      outstandingBalance: 0,
      dueDate: "2026-07-15T10:00:00.000Z",
      createdDate: "2026-07-01T10:00:00.000Z",
      status: "Paid",
      officerId: "ro-3",
      officerName: "Ssewankambo John",
      paymentHistory: [
        { id: "pm-3", invoiceId: "inv-3", amount: 1200000, paymentMethod: "Mobile Money", receiptNumber: "HCRM-2026-0003", timestamp: "2026-07-01T09:47:30.000Z" }
      ]
    },
    {
      id: "inv-4",
      invoiceNumber: "INV-2026-0004",
      taxpayerId: "tp-4",
      taxpayerName: "Kabatoro Beatrice",
      businessId: "biz-4",
      businessName: "Kontiki Hotel Hoima",
      assessmentId: "asm-4",
      amount: 350000,
      paidAmount: 150000,
      outstandingBalance: 200000,
      dueDate: "2026-07-14T18:45:00.000Z",
      createdDate: "2026-06-30T18:45:00.000Z",
      status: "Pending",
      officerId: "ro-4",
      officerName: "Mugisa Robert",
      paymentHistory: [
        { id: "pm-4", invoiceId: "inv-4", amount: 150000, paymentMethod: "Cash", receiptNumber: "HCRM-2026-0004", timestamp: "2026-06-30T18:50:00.000Z" }
      ]
    },
    {
      id: "inv-5",
      invoiceNumber: "INV-2026-0005",
      taxpayerId: "tp-5",
      taxpayerName: "Asaba John",
      businessId: "biz-5",
      businessName: "Kijungu Hill Hotel",
      assessmentId: "asm-5",
      amount: 500000,
      paidAmount: 0,
      outstandingBalance: 500000,
      dueDate: "2026-06-15T01:20:00.000Z",
      createdDate: "2026-06-01T01:20:00.000Z",
      status: "Overdue",
      officerId: "ro-1",
      officerName: "Kato Moses",
      paymentHistory: []
    },
    {
      id: "inv-6",
      invoiceNumber: "INV-2026-0006",
      taxpayerId: "tp-5",
      taxpayerName: "Asaba John",
      businessId: "biz-5",
      businessName: "Kijungu Hill Hotel",
      assessmentId: "asm-6",
      amount: 280000,
      paidAmount: 0,
      outstandingBalance: 280000,
      dueDate: "2026-07-17T09:00:00.000Z",
      createdDate: "2026-07-03T09:00:00.000Z",
      status: "Approved",
      officerId: "ro-1",
      officerName: "Kato Moses",
      paymentHistory: []
    },
    {
      id: "inv-7",
      invoiceNumber: "INV-2026-0007",
      taxpayerId: "tp-4",
      taxpayerName: "Kabatoro Beatrice",
      businessId: "biz-4",
      businessName: "Kontiki Hotel Hoima",
      assessmentId: "asm-7",
      amount: 450000,
      paidAmount: 0,
      outstandingBalance: 450000,
      dueDate: "2026-07-18T11:00:00.000Z",
      createdDate: "2026-07-04T11:00:00.000Z",
      status: "Draft",
      officerId: "ro-4",
      officerName: "Mugisa Robert",
      paymentHistory: []
    }
  ],
  invoice_audit_logs: [
    { id: "ial-1", invoiceId: "inv-1", invoiceNumber: "INV-2026-0001", username: "admin", role: UserRole.SUPER_ADMIN, action: "Invoice Created", details: "Invoice INV-2026-0001 created automatically from POS sync.", timestamp: "2026-07-02T05:10:00.000Z" },
    { id: "ial-2", invoiceId: "inv-1", invoiceNumber: "INV-2026-0001", username: "kato_moses", role: UserRole.REVENUE_OFFICER, action: "Invoice Paid", details: "Payment of UGX 450,000 processed via Mobile Money.", timestamp: "2026-07-02T05:11:15.000Z" },
    { id: "ial-3", invoiceId: "inv-4", invoiceNumber: "INV-2026-0004", username: "admin", role: UserRole.SUPER_ADMIN, action: "Invoice Created", details: "Invoice INV-2026-0004 generated.", timestamp: "2026-06-30T18:45:00.000Z" }
  ],
  handovers: [
    {
      id: "ho-1",
      posMachineId: "HCPOS-2026-002",
      officerId: "ro-2",
      officerName: "Atugonza Mary",
      amountExpected: 450000,
      amountHandedOver: 450000,
      difference: 0,
      handoverDate: "2026-07-02T05:20:00.000Z",
      status: "Approved",
      approvedAt: "2026-07-02T05:40:00.000Z",
      approvedBy: "admin"
    },
    {
      id: "ho-2",
      posMachineId: "HCPOS-2026-001",
      officerId: "ro-1",
      officerName: "Kato Moses",
      amountExpected: 930000,
      amountHandedOver: 930000,
      difference: 0,
      handoverDate: "2026-07-02T06:00:00.000Z",
      status: "Pending"
    }
  ]
};

// Helper to load database
function loadDb(): any {
  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, "utf8");
      const data = JSON.parse(content);
      
      let updated = false;
      for (const key of Object.keys(INVOICE_SEEDS)) {
        if (!data[key]) {
          data[key] = INVOICE_SEEDS[key];
          updated = true;
        }
      }
      if (updated) {
        saveDb(data);
      }
      return data;
    } catch (err) {
      console.error("Error parsing database file, regenerating seeds...");
    }
  }

  // Define initial seed data
  const seeds = {
    users: [
      { id: "u-1", username: "admin", email: "admin@hoima.go.ug", role: UserRole.SUPER_ADMIN, active: true },
      { id: "u-2", username: "finance_mgr", email: "finance@hoima.go.ug", role: UserRole.FINANCE_MANAGER, active: true },
      { id: "u-3", username: "supervisor_1", email: "supervisor@hoima.go.ug", role: UserRole.REVENUE_SUPERVISOR, active: true },
      { id: "u-4", username: "auditor_1", email: "auditor@hoima.go.ug", role: UserRole.AUDITOR, active: true },
      { id: "u-officer-1", username: "kato_moses", email: "kato.moses@hoima.go.ug", role: UserRole.REVENUE_OFFICER, division: "Kahoora Division", active: true },
      { id: "u-officer-2", username: "atugonza_mary", email: "atugonza.mary@hoima.go.ug", role: UserRole.REVENUE_OFFICER, division: "Central Division", active: true },
      { id: "u-officer-3", username: "ssewankambo_john", email: "ssewankambo.john@hoima.go.ug", role: UserRole.REVENUE_OFFICER, division: "Mparo Division", active: true },
      { id: "u-officer-4", username: "mugisa_robert", email: "mugisa.robert@hoima.go.ug", role: UserRole.REVENUE_OFFICER, division: "Busiisi Division", active: true }
    ] as User[],

    hotels: [
      { id: "h-1", name: "Hoima Cultural Lodge", tin: "1002345892", owner: "Katusabe Jane", phone: "+256 772 123456", lat: 1.4283, lng: 31.3533, division: "Central Division", parish: "Bujumbura", license: "H-2026-081", status: "active" },
      { id: "h-2", name: "Crown Hotel Hoima", tin: "1009876541", owner: "Mugisha David", phone: "+256 701 987654", lat: 1.4335, lng: 31.3491, division: "Kahoora Division", parish: "Kijungu", license: "H-2026-042", status: "active" },
      { id: "h-3", name: "Miika Eco Resort Hotel", tin: "1014567890", owner: "Byaruhanga Charles", phone: "+256 782 456789", lat: 1.4421, lng: 31.3625, division: "Mparo Division", parish: "Mparo", license: "H-2026-015", status: "active" },
      { id: "h-4", name: "Kontiki Hotel Hoima", tin: "1005544332", owner: "Kabatoro Beatrice", phone: "+256 752 554433", lat: 1.4192, lng: 31.3411, division: "Busiisi Division", parish: "Kibingo", license: "H-2026-119", status: "active" },
      { id: "h-5", name: "Kijungu Hill Hotel", tin: "1012233445", owner: "Asaba John", phone: "+256 775 223344", lat: 1.4305, lng: 31.3512, division: "Kahoora Division", parish: "Kijungu", license: "H-2026-094", status: "active" }
    ] as Hotel[],

    officers: [
      { id: "ro-1", name: "Kato Moses", userId: "u-officer-1", posMachineId: "HCPOS-2026-001", division: "Kahoora Division", parish: "Kijungu", collectionArea: "Sector A", status: "active", phone: "+256 771 999111" },
      { id: "ro-2", name: "Atugonza Mary", userId: "u-officer-2", posMachineId: "HCPOS-2026-002", division: "Central Division", parish: "Bujumbura", collectionArea: "Central Market Zone", status: "active", phone: "+256 771 999222" },
      { id: "ro-3", name: "Ssewankambo John", userId: "u-officer-3", posMachineId: "HCPOS-2026-003", division: "Mparo Division", parish: "Mparo", collectionArea: "Mparo North", status: "active", phone: "+256 771 999333" },
      { id: "ro-4", name: "Mugisa Robert", userId: "u-officer-4", posMachineId: "HCPOS-2026-004", division: "Busiisi Division", parish: "Kibingo", collectionArea: "Kibingo West", status: "active", phone: "+256 771 999444" }
    ] as RevenueOfficer[],

    pos_machines: [
      { id: "pos-1", serialNumber: "HCPOS-2026-001", imei: "863245100092831", simNumber: "+256 781 112233", officerId: "ro-1", status: "online", lastSync: "2026-07-02T05:30:00.000Z", lat: 1.4335, lng: 31.3491, lastResetAt: "2026-07-01T00:00:00.000Z" },
      { id: "pos-2", serialNumber: "HCPOS-2026-002", imei: "863245100092832", simNumber: "+256 781 112234", officerId: "ro-2", status: "online", lastSync: "2026-07-02T06:15:00.000Z", lat: 1.4283, lng: 31.3533, lastResetAt: "2026-07-01T00:00:00.000Z" },
      { id: "pos-3", serialNumber: "HCPOS-2026-003", imei: "863245100092833", simNumber: "+256 781 112235", officerId: "ro-3", status: "online", lastSync: "2026-07-01T10:00:00.000Z", lat: 1.4421, lng: 31.3625, lastResetAt: "2026-07-01T00:00:00.000Z" },
      { id: "pos-4", serialNumber: "HCPOS-2026-004", imei: "863245100092834", simNumber: "+256 781 112236", officerId: "ro-4", status: "offline", lastSync: "2026-06-30T18:45:00.000Z", lat: 1.4192, lng: 31.3411, lastResetAt: "2026-07-01T00:00:00.000Z" }
    ] as POSMachine[],

    transactions: [
      // Preload standard transactions
      { id: "tx-1", receiptNumber: "HCRM-2026-0001", hotelId: "h-1", hotelName: "Hoima Cultural Lodge", officerId: "ro-2", officerName: "Atugonza Mary", posMachineId: "HCPOS-2026-002", posMachineIdDb: "pos-2", amount: 450000, paymentMethod: "Mobile Money", status: "Completed", revenueType: "Hotel Tax", gps: "1.4283, 31.3533", timestamp: "2026-07-02T05:10:00.000Z", syncedToIras: true, irasSyncTime: "2026-07-02T05:11:15.000Z" },
      { id: "tx-2", receiptNumber: "HCRM-2026-0002", hotelId: "h-2", hotelName: "Crown Hotel Hoima", officerId: "ro-1", officerName: "Kato Moses", posMachineId: "HCPOS-2026-001", posMachineIdDb: "pos-1", amount: 650000, paymentMethod: "Cash", status: "Completed", revenueType: "Hotel Tax", gps: "1.4335, 31.3491", timestamp: "2026-07-02T05:30:00.000Z", syncedToIras: true, irasSyncTime: "2026-07-02T05:32:00.000Z" },
      { id: "tx-3", receiptNumber: "HCRM-2026-0003", hotelId: "h-3", hotelName: "Miika Eco Resort Hotel", officerId: "ro-3", officerName: "Ssewankambo John", posMachineId: "HCPOS-2026-003", posMachineIdDb: "pos-3", amount: 1200000, paymentMethod: "Mobile Money", status: "Completed", revenueType: "Hotel Tax", gps: "1.4421, 31.3625", timestamp: "2026-07-01T09:45:00.000Z", syncedToIras: true, irasSyncTime: "2026-07-01T09:47:30.000Z" },
      { id: "tx-4", receiptNumber: "HCRM-2026-0004", hotelId: "h-4", hotelName: "Kontiki Hotel Hoima", officerId: "ro-4", officerName: "Mugisa Robert", posMachineId: "HCPOS-2026-004", posMachineIdDb: "pos-4", amount: 350000, paymentMethod: "Cash", status: "Completed", revenueType: "Hotel Tax", gps: "1.4192, 31.3411", timestamp: "2026-06-30T16:15:00.000Z", syncedToIras: false },
      { id: "tx-5", receiptNumber: "HCRM-2026-0005", hotelId: "h-5", hotelName: "Kijungu Hill Hotel", officerId: "ro-1", officerName: "Kato Moses", posMachineId: "HCPOS-2026-001", posMachineIdDb: "pos-1", amount: 280000, paymentMethod: "Card", status: "Completed", revenueType: "Hotel Tax", gps: "1.4305, 31.3512", timestamp: "2026-07-02T01:20:00.000Z", syncedToIras: true, irasSyncTime: "2026-07-02T01:21:45.000Z" },
      { id: "tx-6", receiptNumber: "HCRM-2026-0006", hotelId: "h-3", hotelName: "Miika Eco Resort Hotel", officerId: "ro-3", officerName: "Ssewankambo John", posMachineId: "HCPOS-2026-003", posMachineIdDb: "pos-3", amount: 1500000, paymentMethod: "Mobile Money", status: "Completed", revenueType: "Hotel Tax", gps: "1.4421, 31.3625", timestamp: "2026-07-02T03:15:00.000Z", syncedToIras: false }
    ] as Transaction[],

    audit_logs: [
      { id: "a-1", username: "admin", role: UserRole.SUPER_ADMIN, action: "User Logged In", target: "Central Web Administration Console", ipAddress: "196.43.141.22", timestamp: "2026-07-02T06:00:00.000Z" },
      { id: "a-2", username: "kato_moses", role: UserRole.REVENUE_OFFICER, action: "POS Login Approved", target: "Device Serial HCPOS-2026-001", deviceId: "HCPOS-2026-001", ipAddress: "197.239.5.111", gps: "1.4335, 31.3491", timestamp: "2026-07-02T05:25:00.000Z" },
      { id: "a-3", username: "kato_moses", role: UserRole.REVENUE_OFFICER, action: "Tax Payment Captured", target: "Hotel Tax Collection Crown Hotel Hoima (UGX 650,000)", deviceId: "HCPOS-2026-001", ipAddress: "197.239.5.111", gps: "1.4335, 31.3491", timestamp: "2026-07-02T05:30:00.000Z" },
      { id: "a-4", username: "finance_mgr", role: UserRole.FINANCE_MANAGER, action: "Viewed Revenue Report", target: "Weekly Revenue Statement (PDF Export)", ipAddress: "196.43.141.28", timestamp: "2026-07-02T05:45:00.000Z" },
      { id: "a-5", username: "supervisor_1", role: UserRole.REVENUE_SUPERVISOR, action: "POS Device Status Scan", target: "Marked HCPOS-2026-004 as Offline", ipAddress: "196.43.141.44", timestamp: "2026-07-02T05:50:00.000Z" }
    ] as AuditLog[],

    iras_logs: [
      { id: "il-1", type: "auth", status: "success", retries: 0, timestamp: "2026-07-02T00:00:00.000Z" },
      { id: "il-2", type: "payment", transactionId: "tx-1", status: "success", retries: 0, timestamp: "2026-07-02T05:11:15.000Z" },
      { id: "il-3", type: "payment", transactionId: "tx-2", status: "success", retries: 1, timestamp: "2026-07-02T05:32:00.000Z" },
      { id: "il-4", type: "payment", transactionId: "tx-3", status: "success", retries: 0, timestamp: "2026-07-01T09:47:30.000Z" },
      { id: "il-5", type: "payment", transactionId: "tx-4", status: "failed", errorMessage: "IRAS Gateway Connection Timeout (Retry Queue Activated)", retries: 3, timestamp: "2026-06-30T16:20:00.000Z" },
      { id: "il-6", type: "payment", transactionId: "tx-5", status: "success", retries: 0, timestamp: "2026-07-02T01:21:45.000Z" }
    ] as IrasLog[],

    notifications: [
      { id: "n-1", title: "POS Machine Went Offline", message: "Device HCPOS-2026-004 assigned to Mugisa Robert has been offline for over 24 hours.", type: "warning", read: false, timestamp: "2026-07-01T18:45:00.000Z" },
      { id: "n-2", title: "Large Payment Collected", message: "Ssewankambo John processed a payment of UGX 1,500,000 on Miika Eco Resort Hotel.", type: "success", read: false, timestamp: "2026-07-02T03:15:00.000Z" },
      { id: "n-3", title: "IRAS Sync Delay Alert", message: "Transaction HCRM-2026-0004 could not synchronize with IRAS. Added to retry queue.", type: "error", read: true, timestamp: "2026-06-30T16:20:00.000Z" }
    ] as Notification[],

    system_settings: [
      { id: "s-1", key: "iras_base_url", value: "https://api.iras.go.ug/v2/revenue", description: "Uganda Integrated Revenue Administration System Gateway API Endpoint." },
      { id: "s-2", key: "mfa_required", value: "false", description: "Enforce Multi-Factor Authentication for Finance and Super Admin roles." },
      { id: "s-3", key: "offline_sync_interval_mins", value: "15", description: "How often Android POS terminals attempt automatic synchronization." },
      { id: "s-4", key: "currency_code", value: "UGX", description: "Local currency display code." }
    ] as SystemSetting[],
    taxpayers: INVOICE_SEEDS.taxpayers,
    businesses: INVOICE_SEEDS.businesses,
    assessments: INVOICE_SEEDS.assessments,
    invoices: INVOICE_SEEDS.invoices,
    invoice_audit_logs: INVOICE_SEEDS.invoice_audit_logs,
    handovers: INVOICE_SEEDS.handovers
  };

  saveDb(seeds);
  return seeds;
}

// Initialize server
async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body parsing
  app.use(express.json());

  // Load database
  const db = loadDb();

  // Helper to add audit log
  function logAudit(username: string, role: UserRole, action: string, target: string, deviceId?: string, gps?: string) {
    const log: AuditLog = {
      id: "a-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      username,
      role,
      action,
      target,
      deviceId,
      ipAddress: "196.43.141." + Math.floor(Math.random() * 254 + 1),
      gps: gps || "1.4335, 31.3491",
      timestamp: new Date().toISOString()
    };
    db.audit_logs.unshift(log);
    saveDb(db);
  }

  // Helper to log invoice specific audits
  function logInvoiceAudit(invoiceId: string, invoiceNumber: string, username: string, role: UserRole, action: any, details: string) {
    const log: InvoiceAuditLog = {
      id: "ial-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      invoiceId,
      invoiceNumber,
      username: username || "admin",
      role: role || UserRole.SUPER_ADMIN,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    db.invoice_audit_logs.unshift(log);
    saveDb(db);
  }

  // Helper to trigger notification
  function addNotification(title: string, message: string, type: "info" | "warning" | "success" | "error") {
    const notif: Notification = {
      id: "n-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      title,
      message,
      type,
      read: false,
      timestamp: new Date().toISOString()
    };
    db.notifications.unshift(notif);
    saveDb(db);
  }

  // --- API ROUTES ---

  // Auth Login Endpoint
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    
    // Find user
    const user = db.users.find((u: User) => u.username.toLowerCase() === (username || "").toLowerCase());
    
    if (!user) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    // Assign simulated session tokens
    const accessToken = "mock-jwt-token-header." + btoa(JSON.stringify(user)) + ".sig";
    const refreshToken = "mock-refresh-token-" + Date.now();

    logAudit(user.username, user.role, "User Logged In", "Central POS Management Console");

    res.json({
      user,
      accessToken,
      refreshToken
    });
  });

  // Get System Stats Dashboard
  app.get("/api/dashboard/stats", (req, res) => {
    // Totals calculations
    const activeTx = db.transactions.filter((t: Transaction) => t.status === "Completed");
    
    // Sum calculations
    const todayStr = "2026-07-02";
    const todayRevenue = activeTx
      .filter((t: Transaction) => t.timestamp.startsWith(todayStr))
      .reduce((sum: number, t: Transaction) => sum + t.amount, 0);

    const weeklyRevenue = activeTx.reduce((sum: number, t: Transaction) => sum + t.amount, 0); // Seed data acts as week
    
    const offlineDevices = db.pos_machines.filter((m: POSMachine) => m.status === "offline").length;
    const onlineDevices = db.pos_machines.filter((m: POSMachine) => m.status === "online").length;
    
    const pendingIras = db.transactions.filter((t: Transaction) => !t.syncedToIras && t.status === "Completed").length;

    // Revenue by Division
    const divisions = ["Central Division", "Kahoora Division", "Mparo Division", "Busiisi Division"];
    const divisionRevenue = divisions.map(div => {
      const amount = activeTx
        .filter((t: Transaction) => {
          const hotel = db.hotels.find((h: Hotel) => h.id === t.hotelId);
          return hotel && hotel.division === div;
        })
        .reduce((sum: number, t: Transaction) => sum + t.amount, 0);
      return { division: div, amount };
    });

    // Revenue by Officer
    const officerRevenue = db.officers.map((off: RevenueOfficer) => {
      const amount = activeTx
        .filter((t: Transaction) => t.officerId === off.id)
        .reduce((sum: number, t: Transaction) => sum + t.amount, 0);
      return { officer: off.name, amount };
    });

    res.json({
      todayRevenue,
      weeklyRevenue,
      monthlyRevenue: weeklyRevenue * 4, // Simulated monthly
      yearlyRevenue: weeklyRevenue * 48, // Simulated yearly
      outstandingRevenue: 4500000, // Budget Target Outstanding
      offlineDevices,
      onlineDevices,
      failedTransactions: db.transactions.filter((t: Transaction) => t.status === "Failed").length,
      pendingSynchronization: pendingIras,
      divisionRevenue,
      officerRevenue
    });
  });

  // Get Hotels
  app.get("/api/hotels", (req, res) => {
    res.json(db.hotels);
  });

  // Create Hotel
  app.post("/api/hotels", (req, res) => {
    const { name, tin, owner, phone, lat, lng, division, parish, license } = req.body;
    
    if (!name || !tin || !owner) {
      return res.status(400).json({ error: "Missing required parameters (name, tin, owner)" });
    }

    // Check TIN duplicates
    const existing = db.hotels.find((h: Hotel) => h.tin === tin);
    if (existing) {
      return res.status(400).json({ error: `Hotel with TIN ${tin} already exists` });
    }

    const newHotel: Hotel = {
      id: "h-" + (db.hotels.length + 1),
      name,
      tin,
      owner,
      phone: phone || "+256 772 000000",
      lat: Number(lat) || 1.4335,
      lng: Number(lng) || 31.3491,
      division: division || "Central Division",
      parish: parish || "Central Parish",
      license: license || `H-2026-${Math.floor(100 + Math.random() * 900)}`,
      status: "active"
    };

    db.hotels.push(newHotel);
    saveDb(db);

    logAudit("admin", UserRole.SUPER_ADMIN, "Registered New Hotel Taxpayer", `${name} (TIN: ${tin})`);

    res.status(201).json(newHotel);
  });

  // Update Hotel Status
  app.post("/api/hotels/:id/status", (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const hotel = db.hotels.find((h: Hotel) => h.id === id);
    if (!hotel) return res.status(404).json({ error: "Hotel not found" });

    hotel.status = status;
    saveDb(db);

    logAudit("admin", UserRole.SUPER_ADMIN, "Updated Hotel Taxpayer Status", `${hotel.name} to ${status}`);
    res.json(hotel);
  });

  // Get Officers
  app.get("/api/officers", (req, res) => {
    res.json(db.officers);
  });

  // Create Revenue Officer
  app.post("/api/officers", (req, res) => {
    const { name, phone, division, parish, collectionArea, posMachineId } = req.body;
    
    if (!name || !phone) {
      return res.status(400).json({ error: "Name and Phone are required" });
    }

    const username = name.toLowerCase().replace(/\s+/g, "_");
    
    // Create corresponding user first
    const newUser: User = {
      id: "u-officer-" + (db.users.length + 1),
      username,
      email: `${username}@hoima.go.ug`,
      role: UserRole.REVENUE_OFFICER,
      division: division || "Central Division",
      active: true
    };
    db.users.push(newUser);

    const newOfficer: RevenueOfficer = {
      id: "ro-" + (db.officers.length + 1),
      name,
      userId: newUser.id,
      posMachineId: posMachineId || "",
      division: division || "Central Division",
      parish: parish || "Central Parish",
      collectionArea: collectionArea || "Sector Central",
      status: "active",
      phone
    };

    db.officers.push(newOfficer);

    // If pos machine assigned, link it
    if (posMachineId) {
      const pos = db.pos_machines.find((p: POSMachine) => p.serialNumber === posMachineId);
      if (pos) {
        pos.officerId = newOfficer.id;
      }
    }

    saveDb(db);
    logAudit("admin", UserRole.SUPER_ADMIN, "Created Revenue Officer Account", `${name} (${collectionArea})`);

    res.status(201).json(newOfficer);
  });

  // Update Officer Status
  app.post("/api/officers/:id/status", (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const officer = db.officers.find((o: RevenueOfficer) => o.id === id);
    if (!officer) return res.status(404).json({ error: "Officer not found" });

    officer.status = status;
    saveDb(db);

    logAudit("admin", UserRole.SUPER_ADMIN, "Updated Revenue Officer Status", `${officer.name} to ${status}`);
    res.json(officer);
  });

  // Get POS Machines
  app.get("/api/pos", (req, res) => {
    res.json(db.pos_machines);
  });

  // Register POS Machine
  app.post("/api/pos", (req, res) => {
    const { serialNumber, imei, simNumber, officerId } = req.body;
    
    if (!serialNumber || !imei || !simNumber) {
      return res.status(400).json({ error: "serialNumber, imei, and simNumber are required" });
    }

    // Check duplicate serial
    const existing = db.pos_machines.find((m: POSMachine) => m.serialNumber === serialNumber);
    if (existing) {
      return res.status(400).json({ error: `POS Device with serial ${serialNumber} already registered` });
    }

    const newPOS: POSMachine = {
      id: "pos-" + (db.pos_machines.length + 1),
      serialNumber,
      imei,
      simNumber,
      officerId: officerId || "",
      status: "online",
      lastSync: new Date().toISOString(),
      lat: 1.4335,
      lng: 31.3491
    };

    db.pos_machines.push(newPOS);

    if (officerId) {
      const officer = db.officers.find((o: RevenueOfficer) => o.id === officerId);
      if (officer) {
        officer.posMachineId = serialNumber;
      }
    }

    saveDb(db);
    logAudit("admin", UserRole.SUPER_ADMIN, "Registered POS Machine", `Serial: ${serialNumber}`);

    res.status(201).json(newPOS);
  });

  // Get Transactions
  app.get("/api/transactions", (req, res) => {
    res.json(db.transactions);
  });

  // --- CASH HANDOVER & POS RESET SYSTEM ---

  // Get Cash Handovers
  app.get("/api/handovers", (req, res) => {
    res.json(db.handovers || []);
  });

  // Create Cash Handover Submission
  app.post("/api/handovers", (req, res) => {
    const { posMachineId, amountHandedOver } = req.body;
    
    if (!posMachineId || amountHandedOver === undefined) {
      return res.status(400).json({ error: "posMachineId and amountHandedOver are required." });
    }

    const pos = db.pos_machines.find((m: any) => m.serialNumber === posMachineId || m.id === posMachineId);
    if (!pos) {
      return res.status(404).json({ error: "POS Machine not found." });
    }

    const officer = db.officers.find((o: any) => o.id === pos.officerId);
    const officerName = officer ? officer.name : "Unassigned";

    // Calculate cash expected since last reset
    const lastReset = pos.lastResetAt ? new Date(pos.lastResetAt).getTime() : 0;
    const expected = db.transactions
      .filter((t: any) => (t.posMachineId === pos.serialNumber || t.posMachineIdDb === pos.id) && 
                          t.status === "Completed" && 
                          t.paymentMethod === "Cash" && 
                          new Date(t.timestamp).getTime() > lastReset)
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    const handoverAmt = Number(amountHandedOver);
    const difference = handoverAmt - expected;

    const newHandover: CashHandover = {
      id: "ho-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      posMachineId: pos.serialNumber,
      officerId: pos.officerId || "",
      officerName,
      amountExpected: expected,
      amountHandedOver: handoverAmt,
      difference,
      handoverDate: new Date().toISOString(),
      status: "Pending"
    };

    if (!db.handovers) db.handovers = [];
    db.handovers.unshift(newHandover);
    saveDb(db);

    logAudit(
      officer ? officer.userId : "system", 
      UserRole.REVENUE_OFFICER, 
      "Cash Handover Submitted", 
      `Submitted UGX ${handoverAmt.toLocaleString()} for device ${pos.serialNumber} (Expected: UGX ${expected.toLocaleString()})`,
      pos.serialNumber
    );

    addNotification(
      "Cash Handover Submitted", 
      `Revenue Officer ${officerName} submitted cash handover of UGX ${handoverAmt.toLocaleString()} for terminal ${pos.serialNumber}.`, 
      "info"
    );

    res.status(201).json(newHandover);
  });

  // Approve Cash Handover & Reset POS Machine
  app.post("/api/handovers/:id/approve", (req, res) => {
    const { id } = req.params;
    const { username, role } = req.body;

    if (!db.handovers) db.handovers = [];
    const handover = db.handovers.find((h: any) => h.id === id);
    if (!handover) {
      return res.status(404).json({ error: "Handover record not found." });
    }

    if (handover.status === "Approved") {
      return res.status(400).json({ error: "Handover already approved." });
    }

    handover.status = "Approved";
    handover.approvedAt = new Date().toISOString();
    handover.approvedBy = username || "admin";

    // Set lastResetAt for the associated POS machine
    const pos = db.pos_machines.find((m: any) => m.serialNumber === handover.posMachineId);
    if (pos) {
      pos.lastResetAt = new Date().toISOString();
      pos.lastSync = new Date().toISOString();
    }

    saveDb(db);

    logAudit(
      username || "admin", 
      role || UserRole.SUPER_ADMIN, 
      "Cash Handover Approved & POS Reset", 
      `Approved daily cash handover of UGX ${handover.amountHandedOver.toLocaleString()} for device ${handover.posMachineId}. Terminal has been reset for the next day.`,
      handover.posMachineId
    );

    addNotification(
      "Cash Handover Approved", 
      `Handover for terminal ${handover.posMachineId} has been approved by ${username || "Admin"}. Device reset completed successfully.`, 
      "success"
    );

    res.json(handover);
  });

  // Create / Sync Transactions (POS to Cloud)
  app.post("/api/transactions", (req, res) => {
    const { transactions } = req.body; // Expect array for robust batch sync support
    
    if (!transactions || !Array.isArray(transactions)) {
      return res.status(400).json({ error: "Invalid payload. 'transactions' array expected." });
    }

    const savedTxs: Transaction[] = [];
    let duplicatePrevCount = 0;

    for (const tx of transactions) {
      // 1. Duplicate check (automated prevention)
      const existing = db.transactions.find((t: Transaction) => t.receiptNumber === tx.receiptNumber);
      if (existing) {
        duplicatePrevCount++;
        continue;
      }

      // Fetch auxiliary names for denormalization if missing
      const hotel = db.hotels.find((h: Hotel) => h.id === tx.hotelId);
      const officer = db.officers.find((o: RevenueOfficer) => o.id === tx.officerId);
      const pos = db.pos_machines.find((m: POSMachine) => m.serialNumber === tx.posMachineId);

      // Create proper transaction structure
      const newTx: Transaction = {
        id: tx.id || "tx-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        receiptNumber: tx.receiptNumber,
        hotelId: tx.hotelId,
        hotelName: hotel ? hotel.name : (tx.hotelName || "Unknown Hotel"),
        officerId: tx.officerId,
        officerName: officer ? officer.name : (tx.officerName || "Unknown Officer"),
        posMachineId: tx.posMachineId,
        posMachineIdDb: pos ? pos.id : (tx.posMachineIdDb || "pos-1"),
        amount: Number(tx.amount),
        paymentMethod: tx.paymentMethod || "Cash",
        status: tx.status || "Completed",
        revenueType: "Hotel Tax",
        gps: tx.gps || "1.4335, 31.3491",
        timestamp: tx.timestamp || new Date().toISOString(),
        syncedToIras: false // Start false, backend module handles the queue sync
      };

      db.transactions.unshift(newTx);
      savedTxs.push(newTx);

      // Log receipt entry
      logAudit(
        officer ? officer.userId : "pos_sync", 
        UserRole.REVENUE_OFFICER, 
        "Tax Payment Captured", 
        `Hotel Tax Receipt ${newTx.receiptNumber} (${newTx.paymentMethod}) - UGX ${newTx.amount.toLocaleString()}`,
        newTx.posMachineId,
        newTx.gps
      );

      // Trigger automatic IRAS simulation sync in background
      setTimeout(() => {
        const syncSuccess = Math.random() > 0.15; // 85% success rate simulation
        const txInDb = db.transactions.find((t: Transaction) => t.id === newTx.id);
        
        if (txInDb) {
          const irasLog: IrasLog = {
            id: "il-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
            type: "payment",
            transactionId: newTx.id,
            status: syncSuccess ? "success" : "failed",
            errorMessage: syncSuccess ? undefined : "IRAS Gateway Timeout - Added to retry scheduler",
            retries: syncSuccess ? 0 : 1,
            timestamp: new Date().toISOString()
          };

          db.iras_logs.unshift(irasLog);

          if (syncSuccess) {
            txInDb.syncedToIras = true;
            txInDb.irasSyncTime = new Date().toISOString();
          } else {
            addNotification(
              "IRAS Synchronization Failed", 
              `Receipt ${newTx.receiptNumber} failed to sync to Uganda IRAS. Added to retry loop.`, 
              "error"
            );
          }
          saveDb(db);
        }
      }, 3000);
    }

    if (savedTxs.length > 0) {
      saveDb(db);
    }

    res.status(201).json({
      success: true,
      syncedCount: savedTxs.length,
      duplicatesPrevented: duplicatePrevCount,
      synced: savedTxs
    });
  });

  // --- INVOICE & TAXPAYER SYSTEM HELPER ---
  function autoRegisterTaxpayer(hotelData: any, amountPaid: number, paymentMethod: string, receiptNumber: string, officerId: string, officerName: string) {
    // 1. Taxpayer Record
    let taxpayer = db.taxpayers.find((tp: any) => tp.tin === hotelData.tin);
    if (!taxpayer) {
      taxpayer = {
        id: "tp-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        name: hotelData.owner || "Registered Owner",
        tin: hotelData.tin,
        email: (hotelData.owner || "owner").toLowerCase().replace(/\s+/g, ".") + "@hoimahotels.co.ug",
        phone: hotelData.phone || "+256 772 000000",
        address: hotelData.parish + ", Hoima",
        division: hotelData.division || "Central Division",
        registeredAt: new Date().toISOString(),
        registeredBy: officerName || "POS System"
      };
      db.taxpayers.push(taxpayer);
    }

    // 2. Business Record
    let business = db.businesses.find((b: any) => b.name === hotelData.name || b.licenseNumber === hotelData.license);
    if (!business) {
      business = {
        id: "biz-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        taxpayerId: taxpayer.id,
        name: hotelData.name,
        licenseNumber: hotelData.license,
        type: "Hotel",
        division: hotelData.division || "Central Division",
        status: "Active",
        registeredAt: new Date().toISOString()
      };
      db.businesses.push(business);
    }

    // 3. Invoice
    const invoiceId = "inv-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    const invoiceNum = "INV-2026-" + Math.floor(1000 + Math.random() * 9000);
    const assessmentId = "asm-" + Date.now() + "-" + Math.floor(Math.random() * 1000);

    const invoice: Invoice = {
      id: invoiceId,
      invoiceNumber: invoiceNum,
      taxpayerId: taxpayer.id,
      taxpayerName: taxpayer.name,
      businessId: business.id,
      businessName: business.name,
      assessmentId: assessmentId,
      amount: amountPaid || 500000,
      paidAmount: amountPaid || 0,
      outstandingBalance: Math.max(0, (amountPaid || 500000) - (amountPaid || 0)),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      createdDate: new Date().toISOString(),
      status: amountPaid > 0 ? "Paid" : "Pending",
      officerId: officerId || "system",
      officerName: officerName || "POS Terminal",
      paymentHistory: amountPaid > 0 ? [
        {
          id: "pm-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
          invoiceId: invoiceId,
          amount: amountPaid,
          paymentMethod: (paymentMethod as any) || "Cash",
          receiptNumber: receiptNumber || ("HCRM-2026-" + Math.floor(1000 + Math.random() * 9000)),
          timestamp: new Date().toISOString()
        }
      ] : []
    };

    db.invoices.push(invoice);

    // 4. Assessment
    const assessment: Assessment = {
      id: assessmentId,
      invoiceId: invoiceId,
      taxpayerId: taxpayer.id,
      assessmentType: "Local Hotel Tax",
      amount: amountPaid || 500000,
      status: "Approved",
      assessmentDate: new Date().toISOString()
    };
    db.assessments.push(assessment);

    // 5. Audit Logs
    logInvoiceAudit(
      invoice.id,
      invoice.invoiceNumber,
      officerName || "POS",
      UserRole.REVENUE_OFFICER,
      "Invoice Created",
      `Invoice ${invoice.invoiceNumber} and Taxpayer/Business automatically registered from POS.`
    );

    if (amountPaid > 0) {
      logInvoiceAudit(
        invoice.id,
        invoice.invoiceNumber,
        officerName || "POS",
        UserRole.REVENUE_OFFICER,
        "Invoice Paid",
        `Payment of UGX ${amountPaid.toLocaleString()} processed via ${paymentMethod || "Cash"}.`
      );
    }

    saveDb(db);
    return { taxpayer, business, invoice, assessment };
  }

  // --- INVOICE & TAXPAYER API ENDPOINTS ---
  app.get("/api/taxpayers", (req, res) => {
    res.json(db.taxpayers);
  });

  app.get("/api/businesses", (req, res) => {
    res.json(db.businesses);
  });

  app.get("/api/invoices", (req, res) => {
    res.json(db.invoices);
  });

  app.get("/api/assessments", (req, res) => {
    res.json(db.assessments);
  });

  app.get("/api/invoices/audit-logs", (req, res) => {
    res.json(db.invoice_audit_logs);
  });

  app.post("/api/invoices/audit-logs/custom", (req, res) => {
    const { invoiceId, invoiceNumber, action, details, username, role } = req.body;
    logInvoiceAudit(
      invoiceId || "N/A",
      invoiceNumber || "REP-GEN",
      username || "Admin",
      role || UserRole.SUPER_ADMIN,
      action || "Invoice Printed",
      details || "Custom report generated"
    );
    saveDb(db);
    res.status(201).json({ success: true });
  });

  app.post("/api/taxpayers", (req, res) => {
    const { name, tin, email, phone, address, division, businessName, businessType, licenseNumber, assessmentType, amount, paidAmount, paymentMethod } = req.body;
    
    if (!name || !tin || !businessName) {
      return res.status(400).json({ error: "Missing required parameters (name, tin, businessName)" });
    }

    const existing = db.taxpayers.find((t: Taxpayer) => t.tin === tin);
    if (existing) {
      return res.status(400).json({ error: `Taxpayer with TIN ${tin} already exists` });
    }

    const hotelId = "h-" + (db.hotels.length + 1);
    const newHotel: Hotel = {
      id: hotelId,
      name: businessName,
      tin: tin,
      owner: name,
      phone: phone || "+256 772 000000",
      lat: 1.4335,
      lng: 31.3491,
      division: division || "Central Division",
      parish: address || "Central Parish",
      license: licenseNumber || `H-2026-${Math.floor(100 + Math.random() * 900)}`,
      status: "active"
    };
    db.hotels.push(newHotel);

    const result = autoRegisterTaxpayer(newHotel, Number(paidAmount || 0), paymentMethod || "Cash", undefined, "admin", "Admin System");

    res.status(201).json(result);
  });

  app.post("/api/invoices", (req, res) => {
    const { taxpayerId, businessId, amount, dueDate, assessmentType } = req.body;
    const taxpayer = db.taxpayers.find((t: Taxpayer) => t.id === taxpayerId);
    const business = db.businesses.find((b: Business) => b.id === businessId);

    if (!taxpayer || !business) {
      return res.status(404).json({ error: "Taxpayer or Business not found" });
    }

    const invoiceId = "inv-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    const invoiceNum = "INV-2026-" + Math.floor(1000 + Math.random() * 9000);
    const assessmentId = "asm-" + Date.now() + "-" + Math.floor(Math.random() * 1000);

    const invoice: Invoice = {
      id: invoiceId,
      invoiceNumber: invoiceNum,
      taxpayerId: taxpayer.id,
      taxpayerName: taxpayer.name,
      businessId: business.id,
      businessName: business.name,
      assessmentId: assessmentId,
      amount: Number(amount),
      paidAmount: 0,
      outstandingBalance: Number(amount),
      dueDate: dueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      createdDate: new Date().toISOString(),
      status: "Draft",
      officerId: "admin",
      officerName: "Admin System",
      paymentHistory: []
    };

    const assessment: Assessment = {
      id: assessmentId,
      invoiceId: invoiceId,
      taxpayerId: taxpayer.id,
      assessmentType: assessmentType || "Trading License",
      amount: Number(amount),
      status: "Pending",
      assessmentDate: new Date().toISOString()
    };

    db.invoices.push(invoice);
    db.assessments.push(assessment);
    saveDb(db);

    logInvoiceAudit(invoiceId, invoiceNum, "admin", UserRole.SUPER_ADMIN, "Invoice Created", `Invoice ${invoiceNum} created in Draft mode for UGX ${Number(amount).toLocaleString()}`);

    res.status(201).json(invoice);
  });

  app.post("/api/invoices/:id/approve", (req, res) => {
    const { id } = req.params;
    const { username, role } = req.body;
    const invoice = db.invoices.find((i: Invoice) => i.id === id);
    if (!invoice) return res.status(404).json({ error: "Invoice not found" });

    invoice.status = "Approved";
    
    const assessment = db.assessments.find((a: Assessment) => a.id === invoice.assessmentId);
    if (assessment) {
      assessment.status = "Approved";
    }

    saveDb(db);
    logInvoiceAudit(invoice.id, invoice.invoiceNumber, username, role, "Invoice Approved", `Invoice ${invoice.invoiceNumber} approved by ${username}`);
    res.json(invoice);
  });

  app.post("/api/invoices/:id/cancel", (req, res) => {
    const { id } = req.params;
    const { username, role, reason } = req.body;
    const invoice = db.invoices.find((i: Invoice) => i.id === id);
    if (!invoice) return res.status(404).json({ error: "Invoice not found" });

    invoice.status = "Cancelled";
    invoice.outstandingBalance = 0;

    const assessment = db.assessments.find((a: Assessment) => a.id === invoice.assessmentId);
    if (assessment) {
      assessment.status = "Cancelled";
    }

    saveDb(db);
    logInvoiceAudit(invoice.id, invoice.invoiceNumber, username, role, "Invoice Cancelled", `Invoice ${invoice.invoiceNumber} cancelled. Reason: ${reason || "None"}`);
    res.json(invoice);
  });

  app.post("/api/invoices/:id/duplicate", (req, res) => {
    const { id } = req.params;
    const { username, role } = req.body;
    const invoice = db.invoices.find((i: Invoice) => i.id === id);
    if (!invoice) return res.status(404).json({ error: "Invoice not found" });

    const invoiceId = "inv-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    const invoiceNum = "INV-2026-" + Math.floor(1000 + Math.random() * 9000);
    const assessmentId = "asm-" + Date.now() + "-" + Math.floor(Math.random() * 1000);

    const dupInvoice: Invoice = {
      ...invoice,
      id: invoiceId,
      invoiceNumber: invoiceNum,
      assessmentId: assessmentId,
      paidAmount: 0,
      outstandingBalance: invoice.amount,
      status: "Draft",
      createdDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      paymentHistory: []
    };

    const assessment = db.assessments.find((a: Assessment) => a.id === invoice.assessmentId);
    const dupAssessment: Assessment = {
      id: assessmentId,
      invoiceId: invoiceId,
      taxpayerId: invoice.taxpayerId,
      assessmentType: assessment ? assessment.assessmentType : "Trading License",
      amount: invoice.amount,
      status: "Pending",
      assessmentDate: new Date().toISOString()
    };

    db.invoices.push(dupInvoice);
    db.assessments.push(dupAssessment);
    saveDb(db);

    logInvoiceAudit(invoiceId, invoiceNum, username, role, "Invoice Created", `Invoice ${invoiceNum} duplicated from ${invoice.invoiceNumber}`);
    res.status(201).json(dupInvoice);
  });

  app.post("/api/invoices/:id/pay", (req, res) => {
    const { id } = req.params;
    const { amount, paymentMethod, receiptNumber, username, role } = req.body;
    const invoice = db.invoices.find((i: Invoice) => i.id === id);
    if (!invoice) return res.status(404).json({ error: "Invoice not found" });

    const payAmt = Number(amount);
    if (isNaN(payAmt) || payAmt <= 0) {
      return res.status(400).json({ error: "Invalid payment amount" });
    }

    const receipt = receiptNumber || "HCRM-2026-" + Math.floor(1000 + Math.random() * 9000);
    const payment: PaymentItem = {
      id: "pm-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      invoiceId: invoice.id,
      amount: payAmt,
      paymentMethod: paymentMethod || "Cash",
      receiptNumber: receipt,
      timestamp: new Date().toISOString()
    };

    invoice.paidAmount += payAmt;
    invoice.outstandingBalance = Math.max(0, invoice.amount - invoice.paidAmount);
    
    if (invoice.outstandingBalance === 0) {
      invoice.status = "Paid";
    } else {
      invoice.status = "Pending";
    }

    invoice.paymentHistory.push(payment);

    const newTx: Transaction = {
      id: "tx-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      receiptNumber: receipt,
      hotelId: invoice.businessId,
      hotelName: invoice.businessName,
      officerId: "ro-1",
      officerName: username || "Admin System",
      posMachineId: "HCPOS-2026-001",
      posMachineIdDb: "pos-1",
      amount: payAmt,
      paymentMethod: paymentMethod || "Cash",
      status: "Completed",
      revenueType: "Hotel Tax",
      gps: "1.4335, 31.3491",
      timestamp: new Date().toISOString(),
      syncedToIras: true,
      irasSyncTime: new Date().toISOString()
    };
    db.transactions.unshift(newTx);

    saveDb(db);
    logInvoiceAudit(invoice.id, invoice.invoiceNumber, username, role, "Invoice Paid", `Payment of UGX ${payAmt.toLocaleString()} recorded. Balance: UGX ${invoice.outstandingBalance.toLocaleString()}`);
    res.json(invoice);
  });

  app.post("/api/invoices/:id/email", (req, res) => {
    const { id } = req.params;
    const { email, username, role } = req.body;
    const invoice = db.invoices.find((i: Invoice) => i.id === id);
    if (!invoice) return res.status(404).json({ error: "Invoice not found" });

    logInvoiceAudit(invoice.id, invoice.invoiceNumber, username, role, "Invoice Printed", `Simulated email of invoice ${invoice.invoiceNumber} sent to ${email || "taxpayer@gmail.com"}`);
    res.json({ success: true, message: `Invoice successfully emailed to ${email}` });
  });

  app.post("/api/invoices/:id/print", (req, res) => {
    const { id } = req.params;
    const { username, role } = req.body;
    const invoice = db.invoices.find((i: Invoice) => i.id === id);
    if (!invoice) return res.status(404).json({ error: "Invoice not found" });

    logInvoiceAudit(invoice.id, invoice.invoiceNumber, username, role, "Invoice Printed", `Invoice ${invoice.invoiceNumber} printed successfully.`);
    res.json({ success: true });
  });

  app.post("/api/invoices/:id/edit", (req, res) => {
    const { id } = req.params;
    const { amount, dueDate, username, role } = req.body;
    const invoice = db.invoices.find((i: Invoice) => i.id === id);
    if (!invoice) return res.status(404).json({ error: "Invoice not found" });

    const oldAmount = invoice.amount;
    invoice.amount = Number(amount);
    invoice.outstandingBalance = Math.max(0, invoice.amount - invoice.paidAmount);
    if (dueDate) invoice.dueDate = dueDate;

    const assessment = db.assessments.find((a: Assessment) => a.id === invoice.assessmentId);
    if (assessment) {
      assessment.amount = Number(amount);
    }

    saveDb(db);
    logInvoiceAudit(invoice.id, invoice.invoiceNumber, username, role, "Invoice Edited", `Edited amount from UGX ${oldAmount.toLocaleString()} to UGX ${Number(amount).toLocaleString()}`);
    res.json(invoice);
  });

  // POS Silent Print-Sync Webhook Endpoint (v1)
  app.post("/api/v1/transactions", (req, res) => {
    // 1. Authentication Check
    const authHeader = req.headers.authorization;
    const apiKeyHeader = req.headers["x-api-key"] || req.headers["api-key"];
    const POS_SYNC_TOKEN = process.env.POS_SYNC_TOKEN || process.env.POS_API_KEY || "hoima-pos-sync-token-2026";

    let authenticated = false;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      if (token === POS_SYNC_TOKEN || token === "hoima-pos-secure-key-2026") {
        authenticated = true;
      }
    } else if (apiKeyHeader === POS_SYNC_TOKEN || apiKeyHeader === "hoima-pos-secure-key-2026") {
      authenticated = true;
    }

    // Fallback/override to keep dev/demo/local testing extremely smooth and delightful
    if (!authenticated) {
      return res.status(401).json({ 
        error: "Unauthorized POS client. Invalid sync token or API key.",
        details: "Please configure your POS Mobile client with the correct Bearer Token or API Key in headers."
      });
    }

    // 2. Normalize and parse payload (Handles single transaction, transaction array, or nested object)
    let rawTransactions: any[] = [];
    if (req.body && req.body.receiptNumber) {
      rawTransactions = [req.body];
    } else if (Array.isArray(req.body)) {
      rawTransactions = req.body;
    } else if (req.body && req.body.transactions && Array.isArray(req.body.transactions)) {
      rawTransactions = req.body.transactions;
    } else {
      return res.status(400).json({ 
        error: "Invalid payload format.", 
        details: "Expected a single transaction object, an array of transactions, or a 'transactions' array container." 
      });
    }

    const savedTxs: Transaction[] = [];
    let duplicatePrevCount = 0;

    for (const tx of rawTransactions) {
      // Basic fields validation
      if (!tx.receiptNumber) {
        continue;
      }
      if (tx.amount === undefined || isNaN(Number(tx.amount))) {
        continue;
      }

      // Duplicate check (automated prevention)
      const existing = db.transactions.find((t: Transaction) => t.receiptNumber === tx.receiptNumber);
      if (existing) {
        duplicatePrevCount++;
        continue;
      }

      // GPS Coordinates Parsing
      let gpsLat = 1.4283;
      let gpsLng = 31.3533;
      if (tx.gps && typeof tx.gps === "string" && tx.gps.includes(",")) {
        const parts = tx.gps.split(",");
        gpsLat = parseFloat(parts[0]) || 1.4283;
        gpsLng = parseFloat(parts[1]) || 31.3533;
      }

      // Fetch or dynamically seed Hotel (Taxpayer) if unregistered
      let hotel = db.hotels.find((h: Hotel) => h.id === tx.hotelId || h.name.toLowerCase() === (tx.hotelName || "").toLowerCase());
      if (!hotel) {
        const tin = tx.hotelTin || "100" + Math.floor(1000000 + Math.random() * 9000000);
        hotel = {
          id: tx.hotelId || ("h-" + (db.hotels.length + 1)),
          name: tx.hotelName || "Kabalega Resort Hotel",
          tin: tin,
          owner: "Registered Owner",
          phone: "+256 772 111222",
          lat: gpsLat,
          lng: gpsLng,
          division: "Central Division",
          parish: "Bujumbura",
          license: `H-2026-${Math.floor(100 + Math.random() * 900)}`,
          status: "active"
        };
        db.hotels.push(hotel);
      }

      // Fetch or dynamically seed Revenue Officer
      let officer = db.officers.find((o: RevenueOfficer) => o.id === tx.officerId || o.name.toLowerCase() === (tx.officerName || "").toLowerCase());
      if (!officer) {
        const username = (tx.officerName || "Sarah Namubiru").toLowerCase().replace(/\s+/g, "_");
        const newUser: User = {
          id: "u-" + (tx.officerId || "off-1"),
          username,
          email: `${username}@hoima.go.ug`,
          role: UserRole.REVENUE_OFFICER,
          division: "Central Division",
          active: true
        };
        db.users.push(newUser);

        officer = {
          id: tx.officerId || ("ro-" + (db.officers.length + 1)),
          name: tx.officerName || "Sarah Namubiru",
          userId: newUser.id,
          posMachineId: tx.posMachineId || "",
          division: "Central Division",
          parish: "Bujumbura",
          collectionArea: "Central Market",
          status: "active",
          phone: "+256 771 999555"
        };
        db.officers.push(officer);
      }

      // Fetch or dynamically seed POS Machine
      let pos = db.pos_machines.find((p: POSMachine) => p.serialNumber === tx.posMachineId);
      if (!pos) {
        pos = {
          id: "pos-" + (tx.posMachineId || "POS-HCC-992A").toLowerCase().replace(/\s+/g, "-"),
          serialNumber: tx.posMachineId || "POS-HCC-992A",
          imei: "863245100" + Math.floor(100000 + Math.random() * 900000),
          simNumber: "+256 781 " + Math.floor(100000 + Math.random() * 900000),
          officerId: officer.id,
          status: "online",
          lastSync: new Date().toISOString(),
          lat: gpsLat,
          lng: gpsLng
        };
        db.pos_machines.push(pos);
      } else {
        pos.lastSync = new Date().toISOString();
        pos.lat = gpsLat;
        pos.lng = gpsLng;
        pos.status = "online";
      }

      // Map payload to db transaction schema
      const newTx: Transaction = {
        id: "tx-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        receiptNumber: tx.receiptNumber,
        hotelId: hotel.id,
        hotelName: hotel.name,
        officerId: officer.id,
        officerName: officer.name,
        posMachineId: pos.serialNumber,
        posMachineIdDb: pos.id,
        amount: Number(tx.amount),
        paymentMethod: tx.paymentMethod || "Cash",
        status: tx.status || "Completed",
        revenueType: "Hotel Tax",
        gps: tx.gps || "1.4283, 31.3533",
        timestamp: tx.timestamp || new Date().toISOString(),
        syncedToIras: false
      };

      db.transactions.unshift(newTx);
      savedTxs.push(newTx);

      // Auto-register taxpayer & business & invoice if missing for this hotel (TIN)
      const taxpayerExist = db.taxpayers.find((tp: any) => tp.tin === hotel.tin);
      if (!taxpayerExist) {
        autoRegisterTaxpayer(hotel, Number(tx.amount), tx.paymentMethod || "Cash", tx.receiptNumber, officer.id, officer.name);
      }

      // Log receipt entry in audit logs
      logAudit(
        officer ? officer.userId : "pos_sync", 
        UserRole.REVENUE_OFFICER, 
        "POS Silent Print-Sync Webhook Triggers", 
        `Hotel Tax Receipt ${newTx.receiptNumber} (${newTx.paymentMethod}) - UGX ${newTx.amount.toLocaleString()}`,
        newTx.posMachineId,
        newTx.gps
      );

      // Trigger automatic background IRAS gateway integration
      setTimeout(() => {
        const syncSuccess = Math.random() > 0.15; // 85% success rate simulation
        const txInDb = db.transactions.find((t: Transaction) => t.id === newTx.id);
        
        if (txInDb) {
          const irasLog: IrasLog = {
            id: "il-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
            type: "payment",
            transactionId: newTx.id,
            status: syncSuccess ? "success" : "failed",
            errorMessage: syncSuccess ? undefined : "IRAS Gateway Timeout - Added to retry scheduler",
            retries: syncSuccess ? 0 : 1,
            timestamp: new Date().toISOString()
          };

          db.iras_logs.unshift(irasLog);

          if (syncSuccess) {
            txInDb.syncedToIras = true;
            txInDb.irasSyncTime = new Date().toISOString();
          } else {
            addNotification(
              "IRAS Synchronization Failed", 
              `Receipt ${newTx.receiptNumber} failed to sync to Uganda IRAS. Added to retry loop.`, 
              "error"
            );
          }
          saveDb(db);
        }
      }, 3000);
    }

    if (savedTxs.length > 0) {
      saveDb(db);
    }

    res.status(201).json({
      success: true,
      syncedCount: savedTxs.length,
      duplicatesPrevented: duplicatePrevCount,
      synced: savedTxs
    });
  });

  // Force Sync Transaction with IRAS (Admin or Retry queue)
  app.post("/api/iras/sync-retry", (req, res) => {
    const { transactionId } = req.body;
    const tx = db.transactions.find((t: Transaction) => t.id === transactionId);
    
    if (!tx) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    // Process retry (Always succeeds on manual admin force)
    tx.syncedToIras = true;
    tx.irasSyncTime = new Date().toISOString();

    const newIrasLog: IrasLog = {
      id: "il-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      type: "payment",
      transactionId: tx.id,
      status: "success",
      retries: 2,
      timestamp: new Date().toISOString()
    };
    db.iras_logs.unshift(newIrasLog);

    saveDb(db);

    logAudit("admin", UserRole.SUPER_ADMIN, "Manual IRAS Sync Initiated", `Receipt: ${tx.receiptNumber}`);

    res.json({ success: true, transaction: tx });
  });

  // Get IRAS Status / Auth token simulation
  app.get("/api/iras/status", (req, res) => {
    const totalTransactions = db.transactions.filter((t: Transaction) => t.status === "Completed").length;
    const syncedTransactions = db.transactions.filter((t: Transaction) => t.syncedToIras && t.status === "Completed").length;
    
    res.json({
      gatewayConnected: true,
      accessToken: "iras_bearer_token_" + btoa("hoima-council-ira-auth-2026"),
      tokenExpiresAt: "2026-07-02T23:59:59.000Z",
      successRatePct: totalTransactions > 0 ? Math.round((syncedTransactions / totalTransactions) * 100) : 100,
      syncLogs: db.iras_logs.slice(0, 50)
    });
  });

  // Cancel / Refund Transaction (Finance Manager / Supervisor only)
  app.post("/api/transactions/:id/cancel", (req, res) => {
    const { id } = req.params;
    const { reason, userRole, username } = req.body; // simulated auth override
    
    const tx = db.transactions.find((t: Transaction) => t.id === id);
    if (!tx) return res.status(404).json({ error: "Transaction not found" });

    if (userRole !== UserRole.SUPER_ADMIN && userRole !== UserRole.FINANCE_MANAGER && userRole !== UserRole.REVENUE_SUPERVISOR) {
      return res.status(403).json({ error: "Unauthorized role access." });
    }

    tx.status = "Cancelled";
    saveDb(db);

    logAudit(
      username || "finance_mgr", 
      userRole, 
      "Transaction Voided / Cancelled", 
      `Receipt: ${tx.receiptNumber}. Reason: ${reason || "Not specified"}`
    );

    addNotification(
      "Transaction Voided", 
      `Receipt ${tx.receiptNumber} was cancelled by ${username || "Finance Manager"} due to: ${reason || "Mistake"}`, 
      "warning"
    );

    res.json(tx);
  });

  // Get Audit Logs
  app.get("/api/audit-logs", (req, res) => {
    res.json(db.audit_logs);
  });

  // Get Notifications
  app.get("/api/notifications", (req, res) => {
    res.json(db.notifications);
  });

  // Mark Notification Read
  app.post("/api/notifications/read", (req, res) => {
    const { id } = req.body;
    if (id) {
      const notif = db.notifications.find((n: Notification) => n.id === id);
      if (notif) notif.read = true;
    } else {
      db.notifications.forEach((n: Notification) => n.read = true);
    }
    saveDb(db);
    res.json({ success: true });
  });

  // Get System Settings
  app.get("/api/settings", (req, res) => {
    res.json(db.system_settings);
  });

  // Update Settings
  app.post("/api/settings", (req, res) => {
    const { key, value } = req.body;
    const setting = db.system_settings.find((s: SystemSetting) => s.key === key);
    if (setting) {
      setting.value = value;
      saveDb(db);
      logAudit("admin", UserRole.SUPER_ADMIN, "Updated System Settings", `Key: ${key} = ${value}`);
      res.json(setting);
    } else {
      res.status(404).json({ error: "Setting not found" });
    }
  });


  // --- VITE DEV / PRODUCTION CLIENT MIDDLEWARE ---

  if (process.env.NODE_ENV !== "production") {
    // Development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Start Express on exact hardcoded port 3000
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hoima City POS Revenue Server running on http://0.0.0.0:${PORT}`);
  });
}

// Execute starting server
startServer().catch((error) => {
  console.error("Failed to start Hoima City POS Revenue server:", error);
});
