import { motion, useReducedMotion } from "motion/react";
// Attached to the same moving wrapper as the character, never to the page.
export default function FlightTrail({ color }: { color: string }) {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="flight-trail" aria-hidden="true" style={{ color }}>
      <svg viewBox="0 0 180 290" preserveAspectRatio="none">
        <motion.path
          d="M90 0 C155 85 15 140 80 275"
          fill="none"
          stroke="currentColor"
          strokeWidth="23"
          strokeLinecap="round"
          opacity=".15"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.35 }}
        />
        <motion.path
          d="M90 0 C155 85 15 140 80 275"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.9 }}
          animate={{ pathLength: 1, opacity: [0.9, 0.75, 0] }}
          transition={{ duration: 1 }}
        />
        <motion.path
          d="M110 5 C175 95 48 155 107 230"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          opacity=".5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5 }}
        />
      </svg>
      {Array.from({ length: 10 }, (_, i) => (
        <motion.span
          key={i}
          className={i % 3 === 0 ? "trail-sparkle" : "trail-dot"}
          style={{
            left: 30 + ((i * 23) % 48) + "%",
            top: 8 + i * 8 + "%",
            background: i % 2 ? "currentColor" : "#fff5bf",
          }}
          initial={{ opacity: 0, scale: 0.2, y: 0 }}
          animate={{
            opacity: [0, 1, 0],
            scale: [0.2, 1, 0],
            y: [0, 15, 50],
            x: [0, i % 2 ? 18 : -18],
          }}
          transition={{ duration: 0.7, delay: i * 0.035 }}
        />
      ))}
    </div>
  );
}
