// Typed data shapes for reviews, feedback and contact messages.
// The UI depends only on these types, so a real backend can be plugged in later
// without touching any component.

export type Rating = 1 | 2 | 3 | 4 | 5;
export type Recommendation = "yes" | "maybe" | "not-yet";

export const LIKE_OPTIONS = [
  "Code Corner",
  "Visual Lab",
  "Learning Nook",
  "Character Companions",
  "Interactive Animations",
  "Coding Challenges",
  "Learning Paths",
  "Quizzes",
  "Overall Design",
] as const;
export type LikeOption = (typeof LIKE_OPTIONS)[number];

export const CONTACT_SUBJECTS = [
  "General Question",
  "Technical Support",
  "Feedback",
  "Suggestions",
  "Collaboration",
  "Other",
] as const;
export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

/** What the feedback form sends (after validation). */
export interface FeedbackSubmission {
  name: string;
  email: string;
  rating: Rating;
  likes: LikeOption[];
  feedback: string;
  suggestions: string;
  recommend: Recommendation;
}

/** What the contact form sends (after validation). */
export interface ContactSubmission {
  name: string;
  email: string;
  subject: ContactSubject;
  message: string;
}

/** A genuine learner review, as it would come from a real data source. */
export interface Review {
  id: string;
  name: string;
  rating: Rating;
  text: string;
  /** ISO date, optional. */
  createdAt?: string;
}

export type SubmitResult =
  | { ok: true }
  | { ok: false; reason: "unavailable" | "network" | "rejected"; message: string };

export type ReviewsResult =
  | { status: "ok"; reviews: Review[] }
  | { status: "unavailable"; reviews: [] }
  | { status: "error"; message: string; reviews: [] };
