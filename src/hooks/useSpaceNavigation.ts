import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReducedMotion } from "motion/react";
import type { Space } from "../data/spaces";
export type NavigationPhase = "idle" | "react" | "fly" | "load";
export function useSpaceNavigation() {
  const [selected, setSelected] = useState<Space | null>(null);
  const [phase, setPhase] = useState<NavigationPhase>("idle");
  const locked = useRef(false);
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  useEffect(() => {
    if (phase !== "react") return;
    const timer = setTimeout(() => setPhase("fly"), reduced ? 180 : 850);
    return () => clearTimeout(timer);
  }, [phase, reduced]);
  const select = (space: Space) => {
    if (locked.current) return;
    locked.current = true;
    setSelected(space);
    setPhase("react");
  };
  // The loading screen begins only when Motion reports the flight is finished.
  const finishFlight = useCallback(
    () => setPhase((p) => (p === "fly" ? "load" : p)),
    [],
  );
  const complete = useCallback(() => {
    if (selected) navigate("/spaces/" + selected.id);
  }, [selected, navigate]);
  return {
    selected,
    phase,
    select,
    finishFlight,
    complete,
    busy: phase !== "idle",
  };
}
