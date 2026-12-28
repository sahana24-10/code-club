import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordInput from "../components/auth/PasswordInput";
import PasswordStrength from "../components/auth/PasswordStrength";
import AuthSubmit from "../components/auth/AuthSubmit";
import AuthFormMessage from "../components/auth/AuthFormMessage";
import { useAuth } from "../hooks/useAuth";
import { useAuthForm } from "../hooks/useAuthForm";
import { changePassword } from "../features/auth/api";
export default function ResetPassword() {
  const { loading, recoveryReady, user } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [signedOut, setSignedOut] = useState(true);
  const form = useAuthForm();
  const navigate = useNavigate();
  const [linkError] = useState(
    () =>
      new URLSearchParams(window.location.search).has("error") ||
      new URLSearchParams(window.location.hash.slice(1)).has("error"),
  );
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (password.length < 8) next.password = "Use at least 8 characters.";
    if (confirm !== password || !confirm)
      next.confirm = "Your passwords must match.";
    setErrors(next);
    if (Object.keys(next).length || !recoveryReady || !user) return;
    void form.run(async () => {
      const ended = await changePassword(password);
      setSignedOut(ended);
      setPassword("");
      setConfirm("");
      setSuccess(true);
      if (ended)
        timer.current = setTimeout(
          () => navigate("/sign-in", { replace: true }),
          2200,
        );
    });
  }
  return (
    <AuthLayout
      title="A fresh start."
      subtitle="Choose a new password you haven’t used here before."
      attempt={form.attempt}
    >
      {success ? (
        <>
          <AuthFormMessage
            kind="success"
            message={
              signedOut
                ? "Password updated. You’ll be taken to Sign In to use your new password."
                : "Your password was updated, but we couldn’t finish signing out. Use Sign Out in the account menu before signing in again."
            }
          />
          <Link to="/sign-in" className="button dark">
            Go to Sign In
          </Link>
        </>
      ) : loading ? (
        <p role="status">Checking your recovery link…</p>
      ) : linkError || !recoveryReady || !user ? (
        <>
          <AuthFormMessage message="This reset link is invalid, expired, already used, or was opened in a different browser. Request a new link and open it in the same browser." />
          <Link className="button dark" to="/forgot-password">
            Request a new reset link
          </Link>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <fieldset disabled={form.busy}>
            <PasswordInput
              id="new-password"
              label="New password"
              value={password}
              onChange={setPassword}
              error={errors.password}
            />
            <PasswordStrength password={password} />
            <PasswordInput
              id="confirm-password"
              label="Confirm password"
              value={confirm}
              onChange={setConfirm}
              error={errors.confirm}
            />
            <AuthFormMessage message={form.message} />
            <AuthSubmit
              busy={form.busy}
              label="Update Password"
              busyLabel="Updating password…"
            />
          </fieldset>
        </form>
      )}
    </AuthLayout>
  );
}
