export const validEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export function passwordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^a-zA-Z0-9]/.test(password)) score++;
  return { score, label: score < 2 ? "Weak" : score < 3 ? "Fair" : "Strong" };
}
export function friendlyAuthError(error: unknown) {
  const e = error as { code?: string; message?: string; status?: number };
  switch (e.code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "email_not_confirmed":
      return "Please verify your email before signing in.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try signing in or resetting your password.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Please wait a little before trying again.";
    case "weak_password":
      return "Choose a stronger password with at least 8 characters and a mix of letters, numbers and symbols.";
    case "same_password":
      return "Choose a password you haven’t used for this account before.";
    case "otp_expired":
    case "flow_state_expired":
    case "flow_state_not_found":
      return "This link has expired or has already been used. Please request a new one.";
    default:
      if (e.message?.includes("Authentication is not configured"))
        return e.message;
      if (e.status === 429)
        return "Too many attempts. Please wait before trying again.";
      if (
        e.message?.toLowerCase().includes("fetch") ||
        e.message?.toLowerCase().includes("network")
      )
        return "We couldn’t reach the sign-in service. Check your connection and try again.";
      return "We couldn’t complete that request. Please try again. If it continues, check the Supabase configuration.";
  }
}
export function safeReturnTo(value: unknown) {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/^\/(sign-in|sign-up|create-account|forgot-password|reset-password|auth)(\/|\?|$)/.test(
      value,
    )
    ? value
    : "/account";
}
