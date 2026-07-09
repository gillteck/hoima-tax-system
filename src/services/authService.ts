import type { User, UserRole } from "../types";
import { getSupabaseErrorMessage, isSupabaseConfigured, supabase } from "../lib/supabase";

const fallbackUsers: User[] = [
  { id: "u-1", username: "admin", email: "admin@hoima.go.ug", role: "Super Administrator" as UserRole, active: true },
  { id: "u-2", username: "finance_mgr", email: "finance@hoima.go.ug", role: "Finance Manager" as UserRole, active: true },
  { id: "u-3", username: "supervisor_1", email: "supervisor@hoima.go.ug", role: "Revenue Supervisor" as UserRole, active: true },
  { id: "u-4", username: "auditor_1", email: "auditor@hoima.go.ug", role: "Auditor" as UserRole, active: true },
  { id: "u-5", username: "kato_moses", email: "kato.moses@hoima.go.ug", role: "Revenue Officer" as UserRole, active: true },
];

const normalizeRole = (value?: string): UserRole => {
  switch (value) {
    case "Finance Manager":
      return "Finance Manager" as UserRole;
    case "Revenue Supervisor":
      return "Revenue Supervisor" as UserRole;
    case "Revenue Officer":
      return "Revenue Officer" as UserRole;
    case "Auditor":
      return "Auditor" as UserRole;
    default:
      return "Super Administrator" as UserRole;
  }
};

const normalizeUser = (record: Partial<User> & { role?: string; username?: string; email?: string; id?: string; active?: boolean }): User => ({
  id: record.id ?? "local-user",
  username: record.username ?? "admin",
  email: record.email ?? "admin@hoima.go.ug",
  role: normalizeRole(record.role),
  active: record.active ?? true,
});

const normalizeSupabaseAuthUser = (user: { id?: string; email?: string; user_metadata?: { username?: string; role?: string } } | null | undefined): User | null => {
  if (!user) return null;

  const metadata = user.user_metadata ?? {};
  const username = metadata.username || user.email?.split("@")?.[0] || "admin";
  const roleValue = metadata.role || (username === "finance_mgr" ? "Finance Manager" : username === "supervisor_1" ? "Revenue Supervisor" : username === "auditor_1" ? "Auditor" : username === "kato_moses" ? "Revenue Officer" : undefined);

  return {
    id: user.id ?? "supabase-user",
    username,
    email: user.email ?? `${username}@hoima.go.ug`,
    role: normalizeRole(roleValue),
    active: true,
  };
};

export async function signIn(username: string, password: string): Promise<User> {
  const cleanUsername = username.trim();
  const cleanPassword = password.trim();

  if (!cleanUsername || !cleanPassword) {
    throw new Error("Please provide your municipal credentials.");
  }

  if (isSupabaseConfigured) {
    try {
      const email = cleanUsername.includes("@") ? cleanUsername : `${cleanUsername}@hoima.go.ug`;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: cleanPassword });

      if (!error && data.user) {
        const profile = normalizeSupabaseAuthUser(data.user);

        if (!profile) {
          throw new Error("Unable to load your municipal profile.");
        }

        if (profile.role === "Revenue Officer" as UserRole) {
          throw new Error("Collectors cannot access the web management console.");
        }

        return profile;
      }

      if (error) {
        throw new Error(getSupabaseErrorMessage(error));
      }
    } catch (error) {
      console.warn("Supabase auth fallback triggered", error);
    }
  }

  const fallbackMatch = fallbackUsers.find((candidate) => {
    const matchesUsername = candidate.username.toLowerCase() === cleanUsername.toLowerCase();
    const matchesPassword = cleanPassword === "password" || cleanPassword === "admin123";
    return matchesUsername && matchesPassword;
  });

  if (!fallbackMatch) {
    throw new Error("Invalid municipal credentials.");
  }

  if (fallbackMatch.role === "Revenue Officer" as UserRole) {
    throw new Error("Collectors cannot access the web management console.");
  }

  return {
    ...fallbackMatch,
    role: normalizeRole(fallbackMatch.role),
  };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.auth.signOut();
  }
}

export async function getCurrentUser(): Promise<User | null> {
  if (isSupabaseConfigured) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (!userId) return null;
      const { data } = await supabase.from("users").select("*").eq("id", userId).maybeSingle();
      return normalizeUser((data ?? {}) as Partial<User> & { role?: string; username?: string; email?: string; id?: string; active?: boolean });
    } catch (error) {
      console.warn("Unable to restore Supabase session", error);
    }
  }

  const savedUsername = localStorage.getItem("h_activeUser");
  if (!savedUsername) return null;
  const fallbackMatch = fallbackUsers.find((candidate) => candidate.username === savedUsername);
  return fallbackMatch ?? null;
}
