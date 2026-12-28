import { useState, type CSSProperties, type FormEvent } from "react";
import { BookOpen, ClipboardCheck, Code2, Eye, Palette, Route, Smile, Sparkles, Trophy } from "lucide-react";
import { artFor } from "../../data/companions";
import { buildMailto } from "../../lib/mailto";
import { EMPTY_FEEDBACK, LIMITS, firstError, toFeedbackSubmission, validateFeedback, type FeedbackDraft, type FeedbackField, type FieldErrors } from "../../lib/validation/forms";
import { useSubmission } from "../../hooks/useSubmission";
import { feedbackService as defaultService, type FeedbackService } from "../../services/feedbackService";
import { LIKE_OPTIONS, type LikeOption, type Rating, type Recommendation } from "../../services/types";
import Doodle, { type DoodleName } from "../common/Doodles";
import SectionHeading from "../common/SectionHeading";
import { ErrorSummary, FormField, NotConnectedNote, SendNotice, SubmitButton, focusField } from "../common/FormParts";
import ChipSelect, { toggleValue, type Chip } from "./ChipSelect";
import RatingSelector from "./RatingSelector";
import { ratingOption } from "./ratingData";

const ICON = 18;
const CHIPS: Chip<LikeOption>[] = [
  { value: "Code Corner", icon: <Code2 size={ICON} /> },
  { value: "Visual Lab", icon: <Eye size={ICON} /> },
  { value: "Learning Nook", icon: <BookOpen size={ICON} /> },
  { value: "Character Companions", icon: <Smile size={ICON} /> },
  { value: "Interactive Animations", icon: <Sparkles size={ICON} /> },
  { value: "Coding Challenges", icon: <Trophy size={ICON} /> },
  { value: "Learning Paths", icon: <Route size={ICON} /> },
  { value: "Quizzes", icon: <ClipboardCheck size={ICON} /> },
  { value: "Overall Design", icon: <Palette size={ICON} /> },
];

const RECOMMEND: { value: Recommendation; label: string; doodle: DoodleName; color: string }[] = [
  { value: "yes", label: "Yes", doodle: "heart", color: "#e99ab1" },
  { value: "maybe", label: "Maybe", doodle: "bubble", color: "#8fc9e8" },
  { value: "not-yet", label: "Not yet", doodle: "flower", color: "#a9ca94" },
];

const ORDER = ["name", "email", "rating", "recommend", "feedback", "suggestions"] as const satisfies readonly FeedbackField[];
const IDS: Record<(typeof ORDER)[number], string> = { name: "fb-name", email: "fb-email", rating: "fb-rating", recommend: "fb-recommend", feedback: "fb-feedback", suggestions: "fb-suggestions" };

function Success({ onAgain }: { onAgain: () => void }) {
  return (
    <div className="pg-success" role="status">
      <div className="pg-success-burst" aria-hidden="true">
        {(["star", "heart", "sparkle", "star", "heart", "sparkle"] as DoodleName[]).map((n, i) => (
          <span key={i} className={"burst b" + i}>
            <Doodle name={n} color={["#e99ab1", "#8fc9e8", "#a9ca94"][i % 3]} size={30} />
          </span>
        ))}
      </div>
      <img src={artFor("blossom", "celebrating")} alt="Blossom celebrating" draggable={false} />
      <h2>YAY! YOUR FEEDBACK HAS REACHED US!</h2>
      <p>Thank you so much for taking the time to share your thoughts. Every single note helps make Code Club better.</p>
      <button type="button" className="button dark" onClick={onAgain}>
        SEND MORE FEEDBACK
      </button>
    </div>
  );
}

/**
 * The whole "rate → pick what you liked → tell us more" experience, in one form.
 * `service` can be swapped for a real backend later (or a test double); success is shown only
 * when the service really reports that it received the feedback.
 */
export default function FeedbackForm({ service = defaultService }: { service?: FeedbackService }) {
  const [draft, setDraft] = useState<FeedbackDraft>(EMPTY_FEEDBACK);
  const [errors, setErrors] = useState<FieldErrors<FeedbackField>>({});
  const [tried, setTried] = useState(false);
  const { state, run, reset } = useSubmission();
  const busy = state.status === "submitting";

  const update = <K extends FeedbackField>(key: K, value: FeedbackDraft[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (tried) setErrors(validateFeedback(next)); // re-check live once they have tried to send
  };

  const mailto = buildMailto(
    `Code Club feedback${draft.rating ? ` (${draft.rating}/5)` : ""}`,
    `${draft.feedback}\n\nSuggestions: ${draft.suggestions}\nI enjoyed: ${draft.likes.join(", ")}\nWould recommend: ${draft.recommend}\n\n${draft.name} <${draft.email}>`,
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy || state.status === "success") return;
    setTried(true);
    const found = validateFeedback(draft);
    setErrors(found);
    const first = firstError(found, ORDER);
    if (first) {
      focusField(IDS[first]);
      return;
    }
    const data = toFeedbackSubmission(draft);
    if (data) void run(() => service.submit(data));
  };

  if (state.status === "success") {
    return (
      <Success
        onAgain={() => {
          reset();
          setDraft(EMPTY_FEEDBACK);
          setErrors({});
          setTried(false);
        }}
      />
    );
  }

  const summary = ORDER.filter((k) => errors[k]).map((k) => ({ id: IDS[k], message: errors[k] as string }));
  const chosen = ratingOption(draft.rating);
  const describe = (k: FeedbackField, hint?: string) => [errors[k] ? `${IDS[k as (typeof ORDER)[number]]}-error` : "", hint ?? ""].filter(Boolean).join(" ") || undefined;

  return (
    <form className="pg-feedback" onSubmit={submit} noValidate aria-busy={busy}>
      <section className="pg-block" aria-labelledby="rate-title">
        <SectionHeading eyebrow="STEP 1" title="How Was Your Code Club Experience?" id="rate-title">
          Pick a star. The girls will let you know how they feel!
        </SectionHeading>
        <RatingSelector value={draft.rating} onChange={(v: Rating) => update("rating", v)} error={errors.rating} errorId="fb-rating-error" />
        {errors.rating && (
          <p className="pg-error center" id="fb-rating-error" role="alert">
            {errors.rating}
          </p>
        )}
      </section>

      <section className="pg-block" aria-labelledby="enjoy-title">
        <SectionHeading eyebrow="STEP 2" title="What Did You Enjoy Most?" id="enjoy-title">
          Choose as many as you like.
        </SectionHeading>
        <ChipSelect options={CHIPS} selected={draft.likes} onToggle={(v) => update("likes", toggleValue(draft.likes, v))} legend="What did you enjoy most? Select all that apply." />
        <p className="pg-muted center" aria-live="polite">
          {draft.likes.length === 0 ? "Nothing selected yet." : `${draft.likes.length} of ${LIKE_OPTIONS.length} selected.`}
        </p>
      </section>

      <section className="pg-block" aria-labelledby="more-title">
        <SectionHeading eyebrow="STEP 3" title="Tell Us More!" id="more-title">
          Fields marked * are needed. The rest is optional.
        </SectionHeading>

        <div className="pg-card pg-form-card">
          <ErrorSummary items={summary} />

          <div className="pg-grid-2">
            <FormField id="fb-name" label="Your name" required error={errors.name}>
              <input id="fb-name" type="text" autoComplete="name" value={draft.name} onChange={(e) => update("name", e.target.value)} aria-invalid={!!errors.name} aria-describedby={describe("name")} aria-required="true" maxLength={LIMITS.nameMax + 20} />
            </FormField>
            <FormField id="fb-email" label="Email address" required error={errors.email}>
              <input id="fb-email" type="email" autoComplete="email" inputMode="email" value={draft.email} onChange={(e) => update("email", e.target.value)} aria-invalid={!!errors.email} aria-describedby={describe("email")} aria-required="true" />
            </FormField>
          </div>

          <div className="pg-summary-line" aria-live="polite">
            <p>
              <strong>Your rating:</strong> {chosen ? `${chosen.value} out of 5, ${chosen.label}` : "not chosen yet (use the stars in step 1)"}
            </p>
            <p>
              <strong>You enjoyed:</strong> {draft.likes.length ? draft.likes.join(", ") : "nothing picked yet (optional, step 2)"}
            </p>
          </div>

          <FormField id="fb-feedback" label="Your feedback" required error={errors.feedback} counter={`${draft.feedback.length}/${LIMITS.feedbackMax}`}>
            <textarea id="fb-feedback" rows={5} placeholder="Tell us what you loved, what could be better, or what you'd like to see next..." value={draft.feedback} onChange={(e) => update("feedback", e.target.value)} aria-invalid={!!errors.feedback} aria-describedby={describe("feedback")} aria-required="true" />
          </FormField>

          <FormField id="fb-suggestions" label="Suggestions" error={errors.suggestions} counter={`${draft.suggestions.length}/${LIMITS.suggestionsMax}`}>
            <textarea id="fb-suggestions" rows={3} placeholder="Have an idea that could make Code Club even better?" value={draft.suggestions} onChange={(e) => update("suggestions", e.target.value)} aria-invalid={!!errors.suggestions} aria-describedby={describe("suggestions")} />
          </FormField>

          <fieldset className={"pg-recommend" + (errors.recommend ? " has-error" : "")} id="fb-recommend" role="radiogroup" aria-required="true" aria-describedby={errors.recommend ? "fb-recommend-error" : undefined}>
            <legend>
              Would you recommend CODE CLUB? <span className="pg-req" aria-hidden="true">*</span>
            </legend>
            <div className="pg-recommend-options">
              {RECOMMEND.map((r) => (
                <label key={r.value} className={"pg-recommend-option" + (draft.recommend === r.value ? " on" : "")} style={{ "--tone": r.color } as CSSProperties}>
                  <input type="radio" name="recommend" className="sr-only" value={r.value} checked={draft.recommend === r.value} onChange={() => update("recommend", r.value)} />
                  <Doodle name={r.doodle} color={r.color} size={26} />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
            {errors.recommend && (
              <p className="pg-error" id="fb-recommend-error" role="alert">
                {errors.recommend}
              </p>
            )}
          </fieldset>

          {!service.connected && <NotConnectedNote what="feedback" mailto={mailto} />}
          <SendNotice state={state} mailto={mailto} what="feedback" />
          <SubmitButton busy={busy}>SEND MY FEEDBACK</SubmitButton>
        </div>
      </section>
    </form>
  );
}
