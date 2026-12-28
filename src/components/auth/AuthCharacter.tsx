import { useEffect, useState } from "react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
const artwork = [
  { file: "random.png", message: "Your next big idea starts here." },
  { file: "random(2).png", message: "Your curiosity belongs here." },
  { file: "celebrating.png", message: "Let’s make something wonderful!" },
  { file: "random(3).png", message: "Ready to level up together?" },
];
export default function AuthCharacter({ attempt = 0 }: { attempt?: number }) {
  const [choice] = useState(() => {
    let last = -1;
    try {
      last = Number(sessionStorage.getItem("code-club-trio") ?? -1);
    } catch {
      /* Artwork still works with storage disabled. */
    }
    const candidates = artwork.map((_, i) => i).filter((i) => i !== last);
    return candidates[Math.floor(Math.random() * candidates.length)];
  });
  const controls = useAnimationControls();
  const reduced = useReducedMotion();
  useEffect(() => {
    try {
      sessionStorage.setItem("code-club-trio", String(choice));
    } catch {
      /* No personal data is needed for artwork. */
    }
  }, [choice]);
  useEffect(() => {
    if (attempt && !reduced)
      void controls.start({
        y: [0, -9, 0],
        rotate: [0, 1, 0],
        transition: { duration: 0.5 },
      });
  }, [attempt, reduced, controls]);
  return (
    <div className="auth-art-scene">
      <div className="auth-doodles" aria-hidden="true">
        <span>✦</span>
        <i />
        <span>✧</span>
        <i />
        <span>✦</span>
        <i />
      </div>
      <motion.div
        className="auth-art-frame"
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div animate={controls}>
          <img
            src={"/assets/characters/trio/" + artwork[choice].file}
            alt="Blossom, Bubbles and Buttercup together"
          />
        </motion.div>
      </motion.div>
      <motion.p
        className="auth-speech"
        initial={reduced ? false : { opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: reduced ? 0 : 0.3 }}
      >
        {artwork[choice].message}
      </motion.p>
    </div>
  );
}
