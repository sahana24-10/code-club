import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import AuthField from "../components/auth/AuthField";
import PasswordInput from "../components/auth/PasswordInput";
import AuthSubmit from "../components/auth/AuthSubmit";
import AuthFormMessage from "../components/auth/AuthFormMessage";
import { useAuthForm } from "../hooks/useAuthForm";
import { validEmail, safeReturnTo } from "../features/auth/validation";
import { signIn } from "../features/auth/api";
export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useAuthForm();
  const navigate = useNavigate();
  const location = useLocation();
  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!validEmail(email)) next.email = "Please enter a valid email address.";
    if (!password) next.password = "Please enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;
    void form.run(async () => {
      await signIn(email, password, remember);
      setPassword("");
      navigate(safeReturnTo(location.state?.from), { replace: true });
    });
  }
  return (
    <AuthLayout
      title="Right where you left off."
      subtitle="Sign in to keep your ideas growing."
      attempt={form.attempt}
    >
      <form onSubmit={submit} noValidate>
        <fieldset disabled={form.busy}>
          <AuthField
            id="email"
            label="Email address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            error={errors.email}
          />
          <PasswordInput
            id="password"
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            error={errors.password}
          />
          <div className="form-options">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me
            </label>
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          <AuthFormMessage message={form.message} />
          <AuthSubmit
            busy={form.busy}
            label="Sign In"
            busyLabel="Signing in…"
          />
        </fieldset>
      </form>
      <p className="signup-note">
        New around here? <Link to="/create-account">Create an account ↗</Link>
      </p>
      <p className="privacy-note">
        Your password is handled by Supabase Authentication. “Remember me” keeps
        your session across browser visits; leave it unchecked on shared
        devices.
      </p>
    </AuthLayout>
  );
}
