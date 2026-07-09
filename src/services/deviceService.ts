import type { CashHandover, POSMachine, RevenueOfficer, Transaction } from "../types";
import { getSupabaseErrorMessage, isSupabaseConfigured, supabase } from "../lib/supabase";

const fallbackDevices: POSMachine[] = [
  { id: "pos-1", serialNumber: "HCPOS-2026-001", imei: "863245100092831", simNumber: "+256 781 112233", officerId: "ro-1", status: "online", lastSync: "2026-07-02T05:30:00.000Z", lat: 1.4335, lng: 31.3491 },
  { id: "pos-2", serialNumber: "HCPOS-2026-002", imei: "863245100092832", simNumber: "+256 781 112234", officerId: "ro-2", status: "online", lastSync: "2026-07-02T06:15:00.000Z", lat: 1.4283, lng: 31.3533 },
  { id: "pos-3", serialNumber: "HCPOS-2026-003", imei: "863245100092833", simNumber: "+256 781 112235", officerId: "ro-3", status: "online", lastSync: "2026-07-01T10:00:00.000Z", lat: 1.4421, lng: 31.3625 },
  { id: "pos-4", serialNumber: "HCPOS-2026-004", imei: "863245100092834", simNumber: "+256 781 112236", officerId: "ro-4", status: "offline", lastSync: "2026-06-30T18:45:00.000Z", lat: 1.4192, lng: 31.3411 },
];

const fallbackHandovers: CashHandover[] = [];

export async function getDevices(): Promise<POSMachine[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("pos_devices").select("*").order("serialNumber");
      if (!error && data) return data as POSMachine[];
      throw error ?? new Error("Unable to load devices.");
    } catch (error) {
      console.warn("Falling back to local devices", getSupabaseErrorMessage(error));
    }
  }
  return fallbackDevices;
}

export async function getHandovers(): Promise<CashHandover[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("cash_handovers").select("*").order("handoverDate", { ascending: false });
      if (!error && data) return data as CashHandover[];
      throw error ?? new Error("Unable to load handovers.");
    } catch (error) {
      console.warn("Falling back to local handovers", getSupabaseErrorMessage(error));
    }
  }
  return fallbackHandovers;
}

export async function createDevice(payload: Omit<POSMachine, "id">): Promise<POSMachine> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("pos_devices").insert(payload).select().single();
      if (!error && data) return data as POSMachine;
      throw error ?? new Error("Unable to register device.");
    } catch (error) {
      console.warn("Device insert using local fallback", getSupabaseErrorMessage(error));
    }
  }
  return { ...payload, id: `pos-${Date.now()}` } as POSMachine;
}

export async function createHandover(payload: Omit<CashHandover, "id">): Promise<CashHandover> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("cash_handovers").insert(payload).select().single();
      if (!error && data) return data as CashHandover;
      throw error ?? new Error("Unable to create handover.");
    } catch (error) {
      console.warn("Handover insert using local fallback", getSupabaseErrorMessage(error));
    }
  }
  return { ...payload, id: `ho-${Date.now()}` } as CashHandover;
}

export async function approveHandover(id: string): Promise<CashHandover | null> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("cash_handovers").update({ status: "Approved", approvedAt: new Date().toISOString() }).eq("id", id).select().single();
      if (!error && data) return data as CashHandover;
      throw error ?? new Error("Unable to approve handover.");
    } catch (error) {
      console.warn("Handover approval using local fallback", getSupabaseErrorMessage(error));
    }
  }
  return fallbackHandovers.find((candidate) => candidate.id === id) ? { ...fallbackHandovers.find((candidate) => candidate.id === id)!, status: "Approved" } : null;
}
