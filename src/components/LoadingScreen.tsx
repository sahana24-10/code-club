import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Space } from "../data/spaces";
import CharacterHead from "./CharacterHead";
export default function LoadingScreen({
  space,
  onComplete,
}: {
  space: Space;
  onComplete: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    let frame: number;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const value = Math.min(100, (now - start) / 30);
      setProgress(value);
      if (value < 100) frame = requestAnimationFrame(tick);
      else frame = requestAnimationFrame(onComplete); // paint the full bar before navigating
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onComplete]);
  return (
    <motion.div
      className="loading-screen"
      style={{ background: space.tint }}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      role="status"
      aria-live="polite"
    >
      <div className="loading-inner">
        <span className="eyebrow">A LITTLE CURIOSITY GOES A LONG WAY</span>
        <h1>
          Off to {space.name}
          <span style={{ color: space.color }}>.</span>
        </h1>
        <p>{space.character} is showing you the way.</p>
        <div
          className="loader-track"
          role="progressbar"
          aria-label={"Opening " + space.name}
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="loader-fill"
            style={{ width: progress + "%", background: space.color }}
          />
          <div
            className="loader-head-position"
            style={{ left: progress + "%" }}
          >
            <motion.div
              className="loader-head-wobble"
              animate={reduced ? {} : { y: [0, -2, 0], rotate: [-5, 5, -5] }}
              transition={{
                repeat: Infinity,
                duration: 0.65,
                ease: "easeInOut",
              }}
            >
              <CharacterHead space={space} />
            </motion.div>
          </div>
        </div>
        <div className="loading-caption">
          <span>Next stop: your next idea.</span>
          <span aria-hidden="true">{Math.round(progress)}%</span>
        </div>
      </div>
    </motion.div>
  );
}
