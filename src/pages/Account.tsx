import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { friendlyAuthError } from "../features/auth/validation";
import AuthFormMessage from "../components/auth/AuthFormMessage";
export default function Account() {
  const { user, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const name =
    typeof user?.user_metadata.full_name === "string"
      ? user.user_metadata.full_name
      : "Curious mind";
  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
      navigate("/sign-in", { replace: true });
    } catch (e) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main" tabIndex={-1} className="account-page">
      <span className="eyebrow">YOUR LITTLE CORNER OF CODE CLUB</span>
      <h1>
        Welcome, {name}
        <span>.</span>
      </h1>
      <p>You’re signed in. Your next idea is waiting.</p>
      <div className="account-details">
        <h2>My Account</h2>
        <p>
          <strong>Name</strong> {name}
        </p>
        <p>
          <strong>Email</strong> {user?.email}
        </p>
        <p className="privacy-note">
          Your name is stored in your Supabase user metadata. Learning features
          are still coming soon.
        </p>
      </div>
      <AuthFormMessage message={error} />
      <div className="button-row">
        <Link className="button dark" to="/">
          Explore the spaces
        </Link>
        <button
          className="button"
          type="button"
          disabled={busy}
          onClick={() => void logout()}
        >
          {busy ? "Signing out…" : "Sign Out"}
        </button>
      </div>
    </main>
  );
}
