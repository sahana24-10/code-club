import type { CSSProperties, ReactNode } from "react";

/** A speech bubble in the same style as the one on the landing page (white, ink outline, hard shadow). */
export default function SpeechBubble({ children, color, className = "", tail = "left" }: { children: ReactNode; color?: string; className?: string; tail?: "left" | "right" | "center" }) {
  return (
    <span className={`pg-bubble tail-${tail} ${className}`} style={color ? ({ "--bubble": color } as CSSProperties) : undefined}>
      {children}
    </span>
  );
}
