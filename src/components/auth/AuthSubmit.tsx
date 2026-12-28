import { ArrowUpRight, LoaderCircle } from "lucide-react";
export default function AuthSubmit({
  busy,
  label,
  busyLabel,
}: {
  busy: boolean;
  label: string;
  busyLabel: string;
}) {
  return (
    <button
      type="submit"
      className="button dark submit-button"
      disabled={busy}
      aria-busy={busy}
    >
      {busy ? busyLabel : label}
      {busy ? (
        <LoaderCircle className="auth-spinner" size={19} />
      ) : (
        <ArrowUpRight size={19} />
      )}
    </button>
  );
}
