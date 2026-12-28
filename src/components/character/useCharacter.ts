import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterState } from "./characterAssets";

export interface CharacterMood {
  state: CharacterState;
  message: string | null;
}

export interface CharacterController extends CharacterMood {
  /**
   * Make the character react. After `holdMs` it relaxes back to idle and the
   * speech bubble disappears. Pass 0 to keep the reaction until the next one.
   */
  say: (state: CharacterState, message: string, holdMs?: number) => void;
}

const IDLE: CharacterMood = { state: "idle", message: null };

/** Reusable hook that owns a character's current reaction (used by all 3 spaces). */
export function useCharacter(): CharacterController {
  const [mood, setMood] = useState<CharacterMood>(IDLE);
  const timer = useRef<number | undefined>(undefined);

  const say = useCallback(
    (state: CharacterState, message: string, holdMs = 4200) => {
      window.clearTimeout(timer.current);
      setMood({ state, message });
      if (holdMs > 0) {
        timer.current = window.setTimeout(() => setMood(IDLE), holdMs);
      }
    },
    [],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { ...mood, say };
}
