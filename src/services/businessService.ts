import type { Hotel } from "../types";
import { getSupabaseErrorMessage, isSupabaseConfigured, supabase } from "../lib/supabase";

const fallbackBusinesses: Hotel[] = [
  { id: "h-1", name: "Hoima Cultural Lodge", tin: "1002345892", owner: "Katusabe Jane", phone: "+256 772 123456", lat: 1.4283, lng: 31.3533, division: "Central Division", parish: "Bujumbura", license: "H-2026-081", status: "active" },
  { id: "h-2", name: "Crown Hotel Hoima", tin: "1009876541", owner: "Mugisha David", phone: "+256 701 987654", lat: 1.4335, lng: 31.3491, division: "Kahoora Division", parish: "Kijungu", license: "H-2026-042", status: "active" },
  { id: "h-3", name: "Miika Eco Resort Hotel", tin: "1014567890", owner: "Byaruhanga Charles", phone: "+256 782 456789", lat: 1.4421, lng: 31.3625, division: "Mparo Division", parish: "Mparo", license: "H-2026-015", status: "active" },
  { id: "h-4", name: "Kontiki Hotel Hoima", tin: "1005544332", owner: "Kabatoro Beatrice", phone: "+256 752 554433", lat: 1.4192, lng: 31.3411, division: "Busiisi Division", parish: "Kibingo", license: "H-2026-119", status: "active" },
];

export async function getBusinesses(): Promise<Hotel[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("businesses").select("*").order("name");
      if (!error && data) return data as Hotel[];
      throw error ?? new Error("Unable to load businesses.");
    } catch (error) {
      console.warn("Falling back to local businesses", getSupabaseErrorMessage(error));
    }
  }
  return fallbackBusinesses;
}

export async function createBusiness(payload: Omit<Hotel, "id">): Promise<Hotel> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("businesses").insert(payload).select().single();
      if (!error && data) return data as Hotel;
      throw error ?? new Error("Unable to create business.");
    } catch (error) {
      console.warn("Business create using local fallback", getSupabaseErrorMessage(error));
    }
  }
  return { ...payload, id: `h-${Date.now()}` } as Hotel;
}

export async function updateBusinessStatus(id: string, status: Hotel["status"]): Promise<Hotel | null> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("businesses").update({ status }).eq("id", id).select().single();
      if (!error && data) return data as Hotel;
      throw error ?? new Error("Unable to update business status.");
    } catch (error) {
      console.warn("Business status update using local fallback", getSupabaseErrorMessage(error));
    }
  }

  return fallbackBusinesses.find((candidate) => candidate.id === id) ? { ...fallbackBusinesses.find((candidate) => candidate.id === id)!, status } : null;
}
