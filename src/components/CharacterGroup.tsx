import { useEffect } from "react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import { spaces, type Space } from "../data/spaces";
import type { NavigationPhase } from "../hooks/useSpaceNavigation";
import FlightTrail from "./FlightTrail";
function Character({
  space,
  index,
  active,
  phase,
  onFlightComplete,
}: {
  space: Space;
  index: number;
  active: boolean;
  phase: NavigationPhase;
  onFlightComplete: () => void;
}) {
  const reduced = useReducedMotion();
  const idle = useAnimationControls();
  useEffect(() => {
    // Stop at the current transform, rather than snapping other characters to zero.
    idle.stop();
    if (phase === "idle" && !reduced)
      void idle.start({
        y: [0, -10, 0],
        rotate: [-1, 1, -1],
        transition: { repeat: Infinity, duration: 4 + index * 0.4, delay: 1.3 },
      });
    if (active && phase === "react")
      void idle.start(
        reduced
          ? { y: 0, rotate: 0 }
          : {
              y: [0, -19, 3, -7, 0],
              rotate: [0, -4, 4, 0],
              transition: { duration: 0.72, ease: "easeInOut" },
            },
      );
    return () => idle.stop();
  }, [active, phase, reduced, index, idle]);
  const flying = active && phase === "fly";
  return (
    <motion.div
      className={"character character-" + index}
      initial={
        reduced
          ? false
          : {
              x: [-500, 0, 500][index],
              y: 180,
              opacity: 0,
              rotate: [-25, 8, 25][index],
            }
      }
      animate={
        flying
          ? reduced
            ? { opacity: 0 }
            : {
                x: [0, 22, -16],
                y: [0, -160, -950],
                rotate: [0, 5, -9],
                opacity: [1, 1, 0],
              }
          : { x: 0, y: 0, opacity: 1, rotate: 0 }
      }
      transition={{
        duration: reduced ? 0.15 : flying ? 1 : 1.05,
        delay: flying ? 0 : index * 0.1,
        ease: flying ? "easeIn" : "easeOut",
      }}
      onAnimationComplete={() => {
        if (flying) onFlightComplete();
      }}
    >
      {flying && <FlightTrail color={space.color} />}
      <motion.div className="character-inner" animate={idle}>
        {active && phase === "react" && (
          <motion.span
            className="speech-bubble"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            YAYY!
          </motion.span>
        )}
        <img
          src={active ? space.reaction : space.image}
          alt={space.character}
          draggable="false"
        />
        <span className="character-label">{space.character}</span>
      </motion.div>
    </motion.div>
  );
}
export default function CharacterGroup({
  selected,
  phase,
  onFlightComplete,
}: {
  selected: Space | null;
  phase: NavigationPhase;
  onFlightComplete: () => void;
}) {
  return (
    <div
      className="character-stage"
      aria-label="Blossom, Bubbles and Buttercup"
    >
      <div className="stage-oval" />
      {spaces.map((space, index) => (
        <Character
          key={space.id}
          space={space}
          index={index}
          active={selected?.id === space.id}
          phase={phase}
          onFlightComplete={onFlightComplete}
        />
      ))}
    </div>
  );
}
