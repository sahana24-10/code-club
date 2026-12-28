import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { friendlyAuthError } from "../../features/auth/validation";
export default function AccountMenu() {
  const { user, signOut, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const group = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!group.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  if (loading)
    return <span className="account-loading">Checking session…</span>;
  if (!user)
    return (
      <Link className="sign-in-link" to="/sign-in">
        Sign In ↗
      </Link>
    );
  const name =
    typeof user.user_metadata.full_name === "string"
      ? user.user_metadata.full_name
      : "My Account";
  async function logout() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await signOut();
      setOpen(false);
      navigate("/sign-in", { replace: true });
    } catch (e) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="account-menu"
      ref={group}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          group.current?.querySelector("button")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        className="sign-in-link account-trigger"
        aria-expanded={open}
        aria-controls="account-dropdown"
        onClick={() => setOpen(!open)}
      >
        <span className="account-initials">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="account-name">{name}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="account-dropdown" id="account-dropdown">
          <Link to="/account">My Account</Link>
          <button type="button" disabled={busy} onClick={() => void logout()}>
            {busy ? "Signing out…" : "Sign Out"}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
