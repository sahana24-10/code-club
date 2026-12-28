import type { ContactSubject, LikeOption, Rating, Recommendation } from "../../services/types";
import { CONTACT_SUBJECTS } from "../../services/types";

// Validation lives here, away from the components, so it is easy to test and reuse.

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;
export const isValidEmail = (value: string): boolean => value.length <= 254 && EMAIL_PATTERN.test(value.trim());

export const LIMITS = { nameMin: 2, nameMax: 80, textMin: 10, feedbackMax: 2000, suggestionsMax: 1000, messageMax: 3000 };

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

// ------------------------------------------------------------------ feedback
export interface FeedbackDraft {
  name: string;
  email: string;
  rating: Rating | null;
  likes: LikeOption[];
  feedback: string;
  suggestions: string;
  recommend: Recommendation | "";
}
export const EMPTY_FEEDBACK: FeedbackDraft = { name: "", email: "", rating: null, likes: [], feedback: "", suggestions: "", recommend: "" };

export type FeedbackField = keyof FeedbackDraft;

export function validateFeedback(d: FeedbackDraft): FieldErrors<FeedbackField> {
  const e: FieldErrors<FeedbackField> = {};
  const name = d.name.trim();
  if (!name) e.name = "Please tell us your name.";
  else if (name.length < LIMITS.nameMin) e.name = "Your name needs at least 2 letters.";
  else if (name.length > LIMITS.nameMax) e.name = `Please keep your name under ${LIMITS.nameMax} characters.`;

  if (!d.email.trim()) e.email = "Please enter your email address.";
  else if (!isValidEmail(d.email)) e.email = "That email doesn't look right. It should look like name@example.com.";

  if (d.rating === null) e.rating = "Please choose a rating by tapping a star.";

  if (d.recommend === "") e.recommend = "Please choose Yes, Maybe or Not yet.";

  const feedback = d.feedback.trim();
  if (!feedback) e.feedback = "Please share a little about your experience.";
  else if (feedback.length < LIMITS.textMin) e.feedback = `Add a little more detail (at least ${LIMITS.textMin} characters).`;
  else if (feedback.length > LIMITS.feedbackMax) e.feedback = `Please keep your feedback under ${LIMITS.feedbackMax} characters.`;

  if (d.suggestions.trim().length > LIMITS.suggestionsMax) e.suggestions = `Please keep your suggestions under ${LIMITS.suggestionsMax} characters.`;
  return e;
}

// ------------------------------------------------------------------- contact
export interface ContactDraft {
  name: string;
  email: string;
  subject: ContactSubject | "";
  message: string;
}
export const EMPTY_CONTACT: ContactDraft = { name: "", email: "", subject: "", message: "" };
export type ContactField = keyof ContactDraft;

export function validateContact(d: ContactDraft): FieldErrors<ContactField> {
  const e: FieldErrors<ContactField> = {};
  const name = d.name.trim();
  if (!name) e.name = "Please tell me your name.";
  else if (name.length < LIMITS.nameMin) e.name = "Your name needs at least 2 letters.";
  else if (name.length > LIMITS.nameMax) e.name = `Please keep your name under ${LIMITS.nameMax} characters.`;

  if (!d.email.trim()) e.email = "Please enter your email address.";
  else if (!isValidEmail(d.email)) e.email = "That email doesn't look right. It should look like name@example.com.";

  if (d.subject === "") e.subject = "Please pick what your message is about.";
  else if (!(CONTACT_SUBJECTS as readonly string[]).includes(d.subject)) e.subject = "Please pick one of the listed subjects.";

  const message = d.message.trim();
  if (!message) e.message = "Please write your message.";
  else if (message.length < LIMITS.textMin) e.message = `Add a little more detail (at least ${LIMITS.textMin} characters).`;
  else if (message.length > LIMITS.messageMax) e.message = `Please keep your message under ${LIMITS.messageMax} characters.`;
  return e;
}

/** The first field with an error, in the order the fields appear on the page. */
export function firstError<K extends string>(errors: FieldErrors<K>, order: readonly K[]): K | null {
  return order.find((k) => errors[k]) ?? null;
}

// ------------------------------------------------- draft → data to send
import type { ContactSubmission, FeedbackSubmission } from "../../services/types";

/** Returns the trimmed data to send, or null if the draft is not valid. */
export function toFeedbackSubmission(d: FeedbackDraft): FeedbackSubmission | null {
  if (Object.keys(validateFeedback(d)).length > 0 || d.rating === null || d.recommend === "") return null;
  return { name: d.name.trim(), email: d.email.trim(), rating: d.rating, likes: [...d.likes], feedback: d.feedback.trim(), suggestions: d.suggestions.trim(), recommend: d.recommend };
}

export function toContactSubmission(d: ContactDraft): ContactSubmission | null {
  if (Object.keys(validateContact(d)).length > 0 || d.subject === "") return null;
  return { name: d.name.trim(), email: d.email.trim(), subject: d.subject, message: d.message.trim() };
}
