import { requireSupabase, rememberSession } from "../../lib/supabase";
export async function signIn(
  email: string,
  password: string,
  remember: boolean,
) {
  rememberSession(remember);
  const { data, error } = await requireSupabase().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  return data;
}
export async function signUp(
  fullName: string,
  email: string,
  password: string,
) {
  rememberSession(false);
  const { data, error } = await requireSupabase().auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim() },
      emailRedirectTo: window.location.origin + "/auth/callback",
    },
  });
  if (error) throw error;
  return data;
}
export async function requestReset(email: string) {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(
    email.trim(),
    { redirectTo: window.location.origin + "/reset-password" },
  );
  if (error && error.code !== "user_not_found") throw error;
}
export async function changePassword(password: string) {
  const { error } = await requireSupabase().auth.updateUser({ password });
  if (error) throw error;
  const { error: signOutError } = await requireSupabase().auth.signOut({
    scope: "local",
  });
  if (!signOutError) sessionStorage.removeItem("code-club-recovery-user");
  return !signOutError;
}
