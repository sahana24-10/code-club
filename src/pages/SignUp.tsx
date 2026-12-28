import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import AuthField from "../components/auth/AuthField";
import PasswordInput from "../components/auth/PasswordInput";
import PasswordStrength from "../components/auth/PasswordStrength";
import AuthSubmit from "../components/auth/AuthSubmit";
import AuthFormMessage from "../components/auth/AuthFormMessage";
import { useAuthForm } from "../hooks/useAuthForm";
import { validEmail } from "../features/auth/validation";
import { signUp } from "../features/auth/api";
export default function SignUp() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState("");
  const form = useAuthForm();
  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Please enter your full name.";
    if (name.trim().length > 120)
      next.name = "Please use 120 characters or fewer.";
    if (!validEmail(email)) next.email = "Please enter a valid email address.";
    if (password.length < 8) next.password = "Use at least 8 characters.";
    if (confirm !== password || !confirm)
      next.confirm = "Your passwords must match.";
    if (!terms) next.terms = "Please read and accept the usage terms.";
    setErrors(next);
    if (Object.keys(next).length) return;
    void form.run(async () => {
      const data = await signUp(name, email, password);
      setPassword("");
      setConfirm("");
      setSuccess(
        data.session
          ? "Your account is ready. You can continue to your account."
          : "Check your inbox. If this email can be registered, you’ll receive a verification link. Already have an account? Sign in or reset your password.",
      );
    });
  }
  return (
    <AuthLayout
      title={success ? "Your next chapter." : "Make yourself at home."}
      subtitle="A name, a little curiosity, and you’re on your way."
      attempt={form.attempt}
    >
      {success ? (
        <div>
          <AuthFormMessage message={success} kind="success" />
          <Link to="/sign-in" className="button dark">
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <fieldset disabled={form.busy}>
            <AuthField
              id="full-name"
              label="Full name"
              autoComplete="name"
              value={name}
              onChange={setName}
              error={errors.name}
            />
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
            <label className="checkbox-label terms-checkbox">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                aria-invalid={!!errors.terms}
                aria-describedby={errors.terms ? "terms-error" : undefined}
              />
              <span>
                I agree to the{" "}
                <Link to="/terms" target="_blank" rel="noopener noreferrer">
                  project usage terms
                </Link>
                .
              </span>
            </label>
            {errors.terms && (
              <span id="terms-error" className="field-error" role="alert">
                {errors.terms}
              </span>
            )}
            <AuthFormMessage message={form.message} />
            <AuthSubmit
              busy={form.busy}
              label="Create Account"
              busyLabel="Creating account…"
            />
          </fieldset>
        </form>
      )}
      <p className="signup-note">
        Already have an account? <Link to="/sign-in">Sign In ↗</Link>
      </p>
    </AuthLayout>
  );
}
