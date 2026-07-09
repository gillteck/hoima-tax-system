import { getSupabaseErrorMessage, isSupabaseConfigured, supabase } from "../lib/supabase";

export async function getNotifications() {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from("notifications").select("*").order("timestamp", { ascending: false });
      if (!error && data) return data;
      throw error ?? new Error("Unable to load notifications.");
    } catch (error) {
      console.warn("Notifications fallback enabled", getSupabaseErrorMessage(error));
    }
  }
  return [];
}

export async function markNotificationsRead() {
  if (isSupabaseConfigured) {
    try {
      await supabase.from("notifications").update({ read: true }).eq("read", false);
    } catch (error) {
      console.warn("Notification mark read failed", getSupabaseErrorMessage(error));
    }
  }
}
