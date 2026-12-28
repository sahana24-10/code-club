import { CREATOR } from "../data/creator";

/**
 * Builds a mailto: link that opens the visitor's own email app with a draft.
 * This is an honest alternative while no message backend exists: nothing is "sent" by the website.
 */
export function buildMailto(subject: string, body: string): string {
  const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
  const params = `subject=${encodeURIComponent(clip(subject, 120))}&body=${encodeURIComponent(clip(body, 1500))}`;
  return `mailto:${CREATOR.email}?${params}`;
}
