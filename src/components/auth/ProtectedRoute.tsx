import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
export function AuthChecking() {
  return (
    <main id="main" tabIndex={-1} className="auth-checking" role="status">
      Checking your session…
    </main>
  );
}
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, recoveryReady } = useAuth();
  const location = useLocation();
  if (loading) return <AuthChecking />;
  if (recoveryReady) return <Navigate to="/reset-password" replace />;
  if (!user)
    return (
      <Navigate
        to="/sign-in"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  return children;
}
export function GuestRoute({ children }: { children: ReactNode }) {
  const { user, loading, recoveryReady } = useAuth();
  if (loading) return <AuthChecking />;
  if (recoveryReady) return <Navigate to="/reset-password" replace />;
  if (user) return <Navigate to="/account" replace />;
  return children;
}
