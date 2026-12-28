import { useEffect } from "react";
import {
  characterProfiles,
  type CharacterId,
  type CharacterState,
} from "./characterAssets";

interface Props {
  character: CharacterId;
  state: CharacterState;
  /** Text shown in the speech bubble. Empty = no bubble. */
  message?: string | null;
  /** "hero" = large (page header); "dock" = small, fixed to the corner. */
  size?: "hero" | "dock";
}

/**
 * One reusable character used by every space. The artwork changes with the
 * `state`, and CSS animations (see spaces.css, ".state-*") add the motion.
 */
export default function CharacterCompanion({
  character,
  state,
  message,
  size = "hero",
}: Props) {
  const profile = characterProfiles[character];
  const art = profile.art[state];

  // Load every expression once so swapping artwork never flickers.
  useEffect(() => {
    Object.values(profile.art).forEach((a) => {
      const image = new Image();
      image.src = a.src;
    });
  }, [profile]);

  return (
    <div className={`companion companion-${size} state-${state}`}>
      <div className="companion-speech" role="status" aria-live="polite">
        {message ? <p key={message}>{message}</p> : null}
      </div>
      <div className="companion-frame">
        <img
          key={art.src}
          className={art.cutout ? "is-cutout" : "is-scene"}
          src={art.src}
          alt={`${profile.name}, ${profile.role}`}
          draggable={false}
        />
      </div>
    </div>
  );
}
