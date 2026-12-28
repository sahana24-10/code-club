import type { CSSProperties } from "react";
import type { Review } from "../../services/types";
import Doodle, { type DoodleName } from "../common/Doodles";
import StarRow from "./StarRow";

const TONES: { color: string; tint: string; doodle: DoodleName }[] = [
  { color: "#e99ab1", tint: "#fff0f4", doodle: "bow" },
  { color: "#8fc9e8", tint: "#eef8fd", doodle: "bubble" },
  { color: "#a9ca94", tint: "#f1f6ed", doodle: "bolt" },
];

const formatDate = (iso?: string): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/** One learner's review. `sample` marks demo cards so they can never pass for real reviews. */
export default function ReviewCard({ review, index, sample = false }: { review: Review; index: number; sample?: boolean }) {
  const tone = TONES[index % 3];
  const date = formatDate(review.createdAt);
  return (
    <article className="pg-review" style={{ "--tone": tone.color, "--tint": tone.tint } as CSSProperties}>
      <span className="pg-review-deco" aria-hidden="true">
        <Doodle name={tone.doodle} color={tone.color} size={34} />
      </span>
      {sample && <span className="pg-sample-tag">SAMPLE</span>}
      <StarRow rating={review.rating} color={tone.color} />
      <blockquote>{review.text}</blockquote>
      <footer>
        <strong>{review.name}</strong>
        {date && <time dateTime={review.createdAt}>{date}</time>}
      </footer>
    </article>
  );
}
