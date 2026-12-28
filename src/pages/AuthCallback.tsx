import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import AuthLayout from "../components/auth/AuthLayout";
import AuthFormMessage from "../components/auth/AuthFormMessage";
export default function AuthCallback() {
  const { loading, user, recoveryReady } = useAuth();
  if (loading)
    return (
      <AuthLayout
        title="One little moment."
        subtitle="Checking your email verification link."
      >
        <p role="status">Finishing verification…</p>
      </AuthLayout>
    );
  if (recoveryReady) return <Navigate to="/reset-password" replace />;
  if (user) return <Navigate to="/account" replace />;
  return (
    <AuthLayout
      title="Let’s get you signed in."
      subtitle="Email links can expire or only be used once."
    >
      <AuthFormMessage
        kind="info"
        message="If your email was verified, you can sign in now. If the link expired or you opened it in another browser, try signing in to check or request a new verification email from your project administrator."
      />
      <Link to="/sign-in" className="button dark">
        Go to Sign In
      </Link>
    </AuthLayout>
  );
}
