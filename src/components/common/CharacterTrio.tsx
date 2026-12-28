import { useEffect, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { COMPANION_LIST, COMPANIONS, artFor, type CompanionId } from "../../data/companions";
import SpeechBubble from "./SpeechBubble";

export interface Pose {
  id: CompanionId;
  /** Expression shown normally. */
  rest: string;
  /** Expression shown while the pointer is over this character. */
  hover: string;
}

interface Props {
  poses: Pose[];
  /** Text for a speech bubble above each character (by id). */
  speech?: Partial<Record<CompanionId, string>>;
  size?: "lg" | "md";
  /** Accessible description of the group. */
  label: string;
}

/**
 * Blossom, Bubbles and Buttercup standing together. Each one has a gentle idle float
 * (CSS) and changes expression when hovered. Uses only artwork that already exists.
 */
export default function CharacterTrio({ poses, speech, size = "lg", label }: Props) {
  const reduced = useReducedMotion();
  const [over, setOver] = useState<CompanionId | null>(null);

  // Load the hover expressions in advance so swapping never flickers.
  useEffect(() => {
    poses.forEach((p) => {
      const image = new Image();
      image.src = artFor(p.id, p.hover);
    });
  }, [poses]);

  return (
    <div className={"pg-trio " + size} role="group" aria-label={label}>
      {poses.map((p, i) => {
        const c = COMPANIONS[p.id];
        const active = over === p.id;
        return (
          <motion.figure
            key={p.id}
            className={`pg-trio-figure fig-${i}`}
            style={{ "--tone": c.color } as CSSProperties}
            onHoverStart={() => setOver(p.id)}
            onHoverEnd={() => setOver(null)}
            whileHover={reduced ? undefined : { scale: 1.06, y: -8 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
          >
            {speech?.[p.id] && <SpeechBubble className={"trio-bubble b" + i} tail={i === 1 ? "center" : i === 0 ? "left" : "right"}>{speech[p.id]}</SpeechBubble>}
            <div className="pg-trio-float" style={{ animationDelay: `${i * 0.5}s` }}>
              <img src={artFor(p.id, active ? p.hover : p.rest)} alt={`${c.name}, ${active ? p.hover : p.rest}`} draggable={false} />
            </div>
          </motion.figure>
        );
      })}
    </div>
  );
}

export const DEFAULT_POSES: Pose[] = COMPANION_LIST.map((c) => ({ id: c.id, rest: "idle", hover: c.id === "buttercup" ? "celebrating" : "celebrating" }));
