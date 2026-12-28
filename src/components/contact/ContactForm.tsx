import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { artFor } from "../../data/companions";
import { buildMailto } from "../../lib/mailto";
import { EMPTY_CONTACT, LIMITS, firstError, toContactSubmission, validateContact, type ContactDraft, type ContactField, type FieldErrors } from "../../lib/validation/forms";
import { useSubmission } from "../../hooks/useSubmission";
import { contactService as defaultService, type ContactService } from "../../services/contactService";
import { CONTACT_SUBJECTS, type ContactSubject } from "../../services/types";
import Doodle from "../common/Doodles";
import { ErrorSummary, FormField, NotConnectedNote, SendNotice, SubmitButton, focusField } from "../common/FormParts";

const ORDER = ["name", "email", "subject", "message"] as const satisfies readonly ContactField[];
const IDS: Record<(typeof ORDER)[number], string> = { name: "ct-name", email: "ct-email", subject: "ct-subject", message: "ct-message" };

/**
 * The contact form. `service` can be swapped for a real backend later (or a test double).
 * "Message received!" appears ONLY when the service reports that it really received the message.
 */
export interface SubjectPreset {
  subject: ContactSubject;
  /** Changes on every click, so choosing the same card again re-applies it. */
  id: number;
}

export default function ContactForm({ service = defaultService, preset }: { service?: ContactService; preset?: SubjectPreset | null }) {
  const [draft, setDraft] = useState<ContactDraft>(EMPTY_CONTACT);
  const [errors, setErrors] = useState<FieldErrors<ContactField>>({});
  const [tried, setTried] = useState(false);
  const { state, run, reset } = useSubmission();
  const busy = state.status === "submitting";

  // The "How can I help?" cards can pre-select a subject.
  useEffect(() => {
    if (preset) setDraft((d) => ({ ...d, subject: preset.subject }));
  }, [preset]);

  const update = <K extends ContactField>(key: K, value: ContactDraft[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (tried) setErrors(validateContact(next));
  };

  const mailto = buildMailto(draft.subject ? `Code Club: ${draft.subject}` : "Hello from Code Club", `${draft.message}\n\n${draft.name} <${draft.email}>`);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy || state.status === "success") return;
    setTried(true);
    const found = validateContact(draft);
    setErrors(found);
    const first = firstError(found, ORDER);
    if (first) {
      focusField(IDS[first]);
      return;
    }
    const data = toContactSubmission(draft);
    if (data) void run(() => service.submit(data));
  };

  if (state.status === "success") {
    return (
      <div className="pg-success compact" role="status">
        <div className="pg-success-burst" aria-hidden="true">
          {(["heart", "star", "sparkle", "heart"] as const).map((n, i) => (
            <span key={i} className={"burst b" + i}>
              <Doodle name={n} color={["#e99ab1", "#8fc9e8", "#a9ca94"][i % 3]} size={28} />
            </span>
          ))}
        </div>
        <img src={artFor("bubbles", "happy")} alt="Bubbles smiling" draggable={false} />
        <h3>Message received! Thanks for reaching out!</h3>
        <p>I'll get back to you as soon as I can.</p>
        <button
          type="button"
          className="button dark"
          onClick={() => {
            reset();
            setDraft(EMPTY_CONTACT);
            setErrors({});
            setTried(false);
          }}
        >
          SEND ANOTHER MESSAGE
        </button>
      </div>
    );
  }

  const summary = ORDER.filter((k) => errors[k]).map((k) => ({ id: IDS[k], message: errors[k] as string }));
  const describe = (k: (typeof ORDER)[number]) => (errors[k] ? `${IDS[k]}-error` : undefined);

  return (
    <form className="pg-card pg-form-card" onSubmit={submit} noValidate aria-busy={busy} style={{ "--tone": "#8fc9e8" } as CSSProperties}>
      <ErrorSummary items={summary} />
      <div className="pg-grid-2">
        <FormField id="ct-name" label="Full name" required error={errors.name}>
          <input id="ct-name" type="text" autoComplete="name" value={draft.name} onChange={(e) => update("name", e.target.value)} aria-invalid={!!errors.name} aria-describedby={describe("name")} aria-required="true" maxLength={LIMITS.nameMax + 20} />
        </FormField>
        <FormField id="ct-email" label="Email address" required error={errors.email}>
          <input id="ct-email" type="email" autoComplete="email" inputMode="email" value={draft.email} onChange={(e) => update("email", e.target.value)} aria-invalid={!!errors.email} aria-describedby={describe("email")} aria-required="true" />
        </FormField>
      </div>
      <FormField id="ct-subject" label="Subject" required error={errors.subject}>
        <select id="ct-subject" value={draft.subject} onChange={(e) => update("subject", e.target.value as ContactSubject | "")} aria-invalid={!!errors.subject} aria-describedby={describe("subject")} aria-required="true">
          <option value="">Choose a subject…</option>
          {CONTACT_SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id="ct-message" label="Message" required error={errors.message} counter={`${draft.message.length}/${LIMITS.messageMax}`}>
        <textarea id="ct-message" rows={6} placeholder="What's on your mind?" value={draft.message} onChange={(e) => update("message", e.target.value)} aria-invalid={!!errors.message} aria-describedby={describe("message")} aria-required="true" />
      </FormField>

      {!service.connected && <NotConnectedNote what="message" mailto={mailto} />}
      <SendNotice state={state} mailto={mailto} what="message" />
      <SubmitButton busy={busy}>SEND MESSAGE</SubmitButton>
    </form>
  );
}
