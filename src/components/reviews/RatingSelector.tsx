import { useId, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { artFor } from "../../data/companions";
import type { Rating } from "../../services/types";
import { RATINGS, ratingOption } from "./ratingData";
import Doodle from "../common/Doodles";

const STAR = "M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.1 6 20.6l1.3-6.7-5-4.7 6.8-.8z";
const TONES = { blue: "#8fc9e8", pink: "#e99ab1", green: "#a9ca94" } as const;

interface Props {
  value: Rating | null;
  onChange: (value: Rating) => void;
  error?: string;
  /** Used to link the group to its error message. */
  errorId?: string;
}

/**
 * Five big stars, each with its own number, description and a small character expression.
 * Real radio inputs sit under the styling, so the arrow keys, Tab and screen readers all work.
 * Hovering, focusing or choosing a star makes a character react and shows a friendly message.
 */
export default function RatingSelector({ value, onChange, error, errorId }: Props) {
  const reduced = useReducedMotion();
  const name = useId();
  const [hover, setHover] = useState<Rating | null>(null);
  const [focus, setFocus] = useState<Rating | null>(null);

  const preview = hover ?? focus;
  const shown = ratingOption(preview ?? value);
  const filledUpTo = preview ?? value ?? 0;
  const selected = ratingOption(value);

  return (
    <fieldset className="pg-rating" role="radiogroup" aria-required="true" aria-describedby={error ? errorId : undefined} aria-invalid={error ? true : undefined} id="fb-rating">
      <legend className="sr-only">Overall rating, from 1 to 5 stars</legend>

      <div className="pg-rating-options" onMouseLeave={() => setHover(null)}>
        {RATINGS.map((r) => {
          const isSelected = value === r.value;
          const lit = r.value <= filledUpTo;
          return (
            <label
              key={r.value}
              className={"pg-rating-option" + (isSelected ? " selected" : "") + (lit ? " lit" : "")}
              style={{ "--tone": TONES[r.tone] } as CSSProperties}
              onMouseEnter={() => setHover(r.value)}
            >
              <input
                type="radio"
                name={name}
                value={r.value}
                className="sr-only"
                checked={isSelected}
                onChange={() => onChange(r.value)}
                onFocus={() => setFocus(r.value)}
                onBlur={() => setFocus(null)}
                aria-label={`${r.value} out of 5 stars: ${r.label}`}
              />
              <motion.span className="pg-rating-star" animate={reduced || !lit ? { scale: 1, rotate: 0 } : { scale: [1, 1.28, 1], rotate: [0, -10, 0] }} transition={{ duration: 0.4 }} key={lit ? "lit" : "off"}>
                <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" focusable="false">
                  <path d={STAR} fill={lit ? TONES[r.tone] : "#fff"} stroke="#292b25" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
              </motion.span>
              <span className="pg-rating-num" aria-hidden="true">{r.value}</span>
              <span className="pg-rating-label" aria-hidden="true">{r.label}</span>
              <span className="pg-rating-face" aria-hidden="true">
                <img src={artFor(r.companion, r.expression)} alt="" draggable={false} />
              </span>
            </label>
          );
        })}
      </div>

      {/* The visible reaction is decorative; the status line below is what screen readers announce. */}
      <div className={"pg-reaction" + (shown ? " has" : "")} style={shown ? ({ "--tone": TONES[shown.tone] } as CSSProperties) : undefined} aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          {shown ? (
            <motion.div key={shown.value} className="pg-reaction-body" initial={reduced ? false : { opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <img src={artFor(shown.companion, shown.expression)} alt="" draggable={false} />
              <div>
                <strong>{shown.value} · {shown.label}</strong>
                <p>{shown.message}</p>
              </div>
            </motion.div>
          ) : (
            <motion.div key="prompt" className="pg-reaction-body prompt" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Doodle name="sparkle" color="#8fc9e8" size={30} />
              <p>Hover over a star, or tap one, and see how we feel!</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="sr-only" role="status">
        {selected ? `You chose ${selected.value} out of 5: ${selected.label}. ${selected.message}` : ""}
      </p>
    </fieldset>
  );
}
