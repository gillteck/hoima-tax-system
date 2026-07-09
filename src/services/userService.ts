import type { RevenueOfficer, User, UserRole } from "../types";
import { getSupabaseErrorMessage, isSupabaseConfigured, supabase } from "../lib/supabase";

const fallbackOfficers: RevenueOfficer[] = [
  { id: "ro-1", name: "Kato Moses", userId: "u-5", posMachineId: "HCPOS-2026-001", division: "Kahoora Division", parish: "Kijungu", collectionArea: "Sector A", status: "active", phone: "+256 771 999111" },
  { id: "ro-2", name: "Atugonza Mary", userId: "u-6", posMachineId: "HCPOS-2026-002", division: "Central Division", parish: "Bujumbura", collectionArea: "Central Market Zone", status: "active", phone: "+256 771 999222" },
  { id: "ro-3", name: "Ssewankambo John", userId: "u-7", posMachineId: "HCPOS-2026-003", division: "Mparo Division", parish: "Mparo", collectionArea: "Mparo North", status: "active", phone: "+256 771 999333" },
  { id: "ro-4", name: "Mugisa Robert", userId: "u-8", posMachineId: "HCPOS-2026-004", division: "Busiisi Division", parish: "Kibingo", collectionArea: "Kibingo West", status: "active", phone: "+256 771 999444" },
];

const fallbackUsers: User[] = [
  { id: "u-1", username: "admin", email: "admin@hoima.go.ug", role: "Super Administrator" as UserRole, active: true },
  { id: "u-2", username: "finance_mgr", email: "finance@hoima.go.ug", role: "Finance Manager" as UserRole, active: true },
  { id: "u-3", username: "supervisor_1", email: "supervisor@hoima.go.ug", role: "Revenue Supervisor" as UserRole, active: true },
  { id: "u-4", username: "auditor_1", email: "auditor@hoima.go.ug", role: "Auditor" as UserRole, active: true },
];

export async function getUsers(): Promise<User[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("users").select("*").order("username");
      if (!error && data) {
        return data as User[];
      }
      throw error ?? new Error("Unable to load users.");
    } catch (error) {
      console.warn("Falling back to local users", getSupabaseErrorMessage(error));
    }
  }
  return fallbackUsers;
}

export async function getOfficers(): Promise<RevenueOfficer[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("officers").select("*").order("name");
      if (!error && data) {
        return data as RevenueOfficer[];
      }
      throw error ?? new Error("Unable to load officers.");
    } catch (error) {
      console.warn("Falling back to local officers", getSupabaseErrorMessage(error));
    }
  }
  return fallbackOfficers;
}

export async function createOfficer(payload: Omit<RevenueOfficer, "id">): Promise<RevenueOfficer> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("officers").insert(payload).select().single();
      if (!error && data) return data as RevenueOfficer;
      throw error ?? new Error("Unable to create officer.");
    } catch (error) {
      console.warn("Officer insert using local fallback", getSupabaseErrorMessage(error));
    }
  }

  return { ...payload, id: `ro-${Date.now()}` } as RevenueOfficer;
}

export async function updateOfficerStatus(id: string, status: RevenueOfficer["status"]): Promise<RevenueOfficer | null> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("officers").update({ status }).eq("id", id).select().single();
      if (!error && data) return data as RevenueOfficer;
      throw error ?? new Error("Unable to update officer status.");
    } catch (error) {
      console.warn("Officer status update using local fallback", getSupabaseErrorMessage(error));
    }
  }

  return fallbackOfficers.find((candidate) => candidate.id === id) ? { ...fallbackOfficers.find((candidate) => candidate.id === id)!, status } : null;
}
