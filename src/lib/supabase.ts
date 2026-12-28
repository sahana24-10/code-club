import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const rememberKey = "code-club-remember";
// Only the preference and Supabase-managed tokens are persisted, never passwords.
export function rememberSession(remember: boolean) {
  window.localStorage.setItem(rememberKey, remember ? "yes" : "no");
}
const storage = {
  getItem(name: string) {
    return (
      window.localStorage.getItem(name) ?? window.sessionStorage.getItem(name)
    );
  },
  setItem(name: string, value: string) {
    // PKCE verifiers must survive an email link opening in another tab. They are not passwords.
    const persistent =
      name.endsWith("-code-verifier") ||
      window.localStorage.getItem(rememberKey) === "yes";
    const target = persistent ? window.localStorage : window.sessionStorage;
    const other = persistent ? window.sessionStorage : window.localStorage;
    other.removeItem(name);
    target.setItem(name, value);
  },
  removeItem(name: string) {
    window.localStorage.removeItem(name);
    window.sessionStorage.removeItem(name);
  },
};
let secretKey = key?.startsWith("sb_secret_") ?? false;
if (key?.startsWith("eyJ")) {
  try {
    secretKey ||=
      JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))
        .role === "service_role";
  } catch {
    /* Malformed keys will be rejected by Supabase. */
  }
}
const valid =
  !secretKey &&
  !!url &&
  /^https?:\/\//.test(url) &&
  !!key &&
  !url.includes("your_supabase") &&
  !key.includes("your_supabase");
export const supabase = valid
  ? createClient(url!, key!, {
      auth: {
        storage,
        storageKey: "code-club-auth",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    })
  : null;
export const authConfigured = !!supabase;
export function requireSupabase() {
  if (!supabase)
    throw new Error(
      "Authentication is not configured. Add the public Supabase settings from .env.example, then restart the development server.",
    );
  return supabase;
}
