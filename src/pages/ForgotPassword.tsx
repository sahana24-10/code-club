import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import AuthField from "../components/auth/AuthField";
import AuthSubmit from "../components/auth/AuthSubmit";
import AuthFormMessage from "../components/auth/AuthFormMessage";
import { useAuthForm } from "../hooks/useAuthForm";
import { validEmail } from "../features/auth/validation";
import { requestReset } from "../features/auth/api";
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const form = useAuthForm();
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!validEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    void form.run(async () => {
      await requestReset(email);
      setSent(true);
    });
  }
  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="It happens. Let’s get you back to your ideas."
      attempt={form.attempt}
    >
      {sent ? (
        <AuthFormMessage
          kind="success"
          message="If an account exists for that email, you’ll receive a reset link shortly. Check your inbox and spam folder. Open the link in the same browser where you requested it."
        />
      ) : (
        <form onSubmit={submit} noValidate>
          <fieldset disabled={form.busy}>
            <AuthField
              id="email"
              label="Email address"
              type="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
              error={error}
            />
            <AuthFormMessage message={form.message} />
            <AuthSubmit
              busy={form.busy}
              label="Send Reset Link"
              busyLabel="Sending link…"
            />
          </fieldset>
        </form>
      )}
      <p className="signup-note">
        <Link to="/sign-in">← Back to Sign In</Link>
      </p>
    </AuthLayout>
  );
}
