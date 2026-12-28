import type { CSSProperties } from "react";

// Original SVG decorations drawn for CODE CLUB, inspired by the three companions:
// Blossom (bow, heart), Bubbles (bubble, sparkle), Buttercup (lightning bolt, star).
// They are decorative, so they are hidden from screen readers.

export type DoodleName = "bow" | "heart" | "bubble" | "sparkle" | "bolt" | "star" | "flower";

interface Props {
  name: DoodleName;
  size?: number;
  color?: string;
  className?: string;
  style?: CSSProperties;
}

export default function Doodle({ name, size = 28, color = "#e99ab1", className, style }: Props) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true as const, focusable: false as const, className, style };
  const ink = "#292b25";
  switch (name) {
    case "heart":
      return (
        <svg {...common}>
          <path d="M12 21s-7.2-4.6-9.6-9.3C.8 8.5 2.5 4.9 6 4.9c2 0 3.5 1.1 4 2.3.5-1.2 2-2.3 4-2.3 3.5 0 5.2 3.6 3.6 6.8C19.2 16.4 12 21 12 21z" fill={color} stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M6.6 8.2c.6-.8 1.5-1 2.2-.6" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case "sparkle":
      return (
        <svg {...common}>
          <path d="M12 1.5l2.3 8.2 8.2 2.3-8.2 2.3L12 22.5l-2.3-8.2L1.5 12l8.2-2.3z" fill={color} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case "star":
      return (
        <svg {...common}>
          <path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.1 6 20.6l1.3-6.7-5-4.7 6.8-.8z" fill={color} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case "bolt":
      return (
        <svg {...common}>
          <path d="M14 1.8L4.6 13.4h6l-1.6 8.8 10.4-12.4h-6.4z" fill={color} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case "bubble":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.4" fill={color} fillOpacity="0.28" stroke={ink} strokeWidth="1.4" />
          <path d="M6.8 10.2A6 6 0 0 1 11.2 6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8.2" cy="14.8" r="1" fill="#fff" />
        </svg>
      );
    case "bow":
      return (
        <svg {...common}>
          <path d="M12 12.2C9.6 6.6 3.2 5.4 2 9.6c-1 3.8 4.4 6.6 10 2.6z" fill={color} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M12 12.2c2.4-5.6 8.8-6.8 10-2.6 1 3.8-4.4 6.6-10 2.6z" fill={color} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="12.2" r="2.3" fill={color} stroke={ink} strokeWidth="1.3" />
          <path d="M11.2 14.3l-2.2 6M12.8 14.3l2.2 6" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case "flower":
      return (
        <svg {...common}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse key={deg} cx="12" cy="6.3" rx="3.2" ry="4.1" fill={color} stroke={ink} strokeWidth="1.2" transform={`rotate(${deg} 12 12)`} />
          ))}
          <circle cx="12" cy="12" r="2.6" fill="#ffe08a" stroke={ink} strokeWidth="1.2" />
        </svg>
      );
  }
}
