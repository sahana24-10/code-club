import type { ReactNode } from "react";
import { Info, Loader2 } from "lucide-react";
import type { FlowState } from "../../lib/submission";

/** A label + control + hint + error, wired together for screen readers. */
export function FormField({ id, label, required, hint, error, children, counter }: { id: string; label: string; required?: boolean; hint?: string; error?: string; children: ReactNode; counter?: string }) {
  return (
    <div className={"pg-field" + (error ? " has-error" : "")}>
      <label htmlFor={id}>
        {label}
        {required ? <span className="pg-req" aria-hidden="true"> *</span> : <span className="pg-opt"> (optional)</span>}
      </label>
      {hint && <p className="pg-hint" id={`${id}-hint`}>{hint}</p>}
      {children}
      <div className="pg-field-foot">
        {error ? (
          <p className="pg-error" id={`${id}-error`} role="alert">
            {error}
          </p>
        ) : (
          <span />
        )}
        {counter && <span className="pg-counter">{counter}</span>}
      </div>
    </div>
  );
}

/** Moves keyboard focus to a field (or to the first control inside a group). */
export function focusField(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const target = el.matches("input,textarea,select,button") ? el : el.querySelector<HTMLElement>("input,button,textarea,select");
  (target ?? el).focus();
  (target ?? el).scrollIntoView?.({ block: "center", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/** "Please fix 3 things" list at the top of a form that links to each problem. */
export function ErrorSummary({ items }: { items: { id: string; message: string }[] }) {
  if (items.length === 0) return null;
  return (
    <div className="pg-summary" role="alert" aria-labelledby="pg-summary-title">
      <strong id="pg-summary-title">
        Almost there! Please fix {items.length === 1 ? "this" : `these ${items.length} things`}:
      </strong>
      <ul>
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              onClick={(e) => {
                e.preventDefault();
                focusField(it.id);
              }}
            >
              {it.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Honest status after a send attempt: not-sent / failed. (Success has its own screen.) */
export function SendNotice({ state, mailto, what }: { state: FlowState; mailto: string; what: "feedback" | "message" }) {
  if (state.status !== "unavailable" && state.status !== "error") return null;
  const unavailable = state.status === "unavailable";
  return (
    <div className={"pg-notice " + (unavailable ? "info" : "bad")} role="alert">
      <strong>{unavailable ? `Your ${what} was NOT sent.` : "That didn't work."}</strong>
      <p>
        {state.message}
        {unavailable ? " Everything you typed is still here, and nothing was saved." : " Please check your connection and try again."}
      </p>
      {unavailable && (
        <a className="button dark" href={mailto}>
          EMAIL IT TO SAHANA INSTEAD
        </a>
      )}
    </div>
  );
}

export function NotConnectedNote({ what, mailto }: { what: string; mailto: string }) {
  return (
    <p className="pg-note">
      <Info size={18} aria-hidden="true" />
      <span>
        <strong>Heads up:</strong> {what} sending isn't connected yet, so this form can't deliver anything right now. You can still{" "}
        <a href={mailto}>write it as an email</a> instead.
      </span>
    </p>
  );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: string }) {
  return (
    <button type="submit" className="button dark pg-submit" disabled={busy} aria-busy={busy}>
      {busy ? (
        <>
          <Loader2 size={18} className="pg-spin" aria-hidden="true" /> SENDING…
        </>
      ) : (
        children
      )}
    </button>
  );
}
