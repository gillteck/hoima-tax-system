import type { Transaction } from "../types";
import { getSupabaseErrorMessage, isSupabaseConfigured, supabase } from "../lib/supabase";

const fallbackTransactions: Transaction[] = [
  { id: "tx-1", receiptNumber: "HCRM-2026-0001", hotelId: "h-1", hotelName: "Hoima Cultural Lodge", officerId: "ro-2", officerName: "Atugonza Mary", posMachineId: "HCPOS-2026-002", posMachineIdDb: "pos-2", amount: 450000, paymentMethod: "Mobile Money", status: "Completed", revenueType: "Hotel Tax", gps: "1.4283, 31.3533", timestamp: "2026-07-02T05:10:00.000Z", syncedToIras: true, irasSyncTime: "2026-07-02T05:11:15.000Z" },
  { id: "tx-2", receiptNumber: "HCRM-2026-0002", hotelId: "h-2", hotelName: "Crown Hotel Hoima", officerId: "ro-1", officerName: "Kato Moses", posMachineId: "HCPOS-2026-001", posMachineIdDb: "pos-1", amount: 650000, paymentMethod: "Cash", status: "Completed", revenueType: "Hotel Tax", gps: "1.4335, 31.3491", timestamp: "2026-07-02T05:30:00.000Z", syncedToIras: true, irasSyncTime: "2026-07-02T05:32:00.000Z" },
];

export async function getTransactions(): Promise<Transaction[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("transactions").select("*").order("timestamp", { ascending: false });
      if (!error && data) return data as Transaction[];
      throw error ?? new Error("Unable to load transactions.");
    } catch (error) {
      console.warn("Falling back to local transactions", getSupabaseErrorMessage(error));
    }
  }
  return fallbackTransactions;
}

export async function createTransaction(payload: Omit<Transaction, "id">): Promise<Transaction> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("transactions").insert(payload).select().single();
      if (!error && data) return data as Transaction;
      throw error ?? new Error("Unable to create transaction.");
    } catch (error) {
      console.warn("Transaction insert using local fallback", getSupabaseErrorMessage(error));
    }
  }
  return { ...payload, id: `tx-${Date.now()}` } as Transaction;
}

export async function voidTransaction(id: string, reason: string): Promise<Transaction | null> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("transactions").update({ status: "Cancelled" }).eq("id", id).select().single();
      if (!error && data) return data as Transaction;
      throw error ?? new Error("Unable to void transaction.");
    } catch (error) {
      console.warn("Transaction void using local fallback", getSupabaseErrorMessage(error));
    }
  }
  return fallbackTransactions.find((candidate) => candidate.id === id) ? { ...fallbackTransactions.find((candidate) => candidate.id === id)!, status: "Cancelled" } : null;
}
