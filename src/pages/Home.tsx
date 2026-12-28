import { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Code2, ScanLine, BookOpen } from "lucide-react";
import { spaces } from "../data/spaces";
import { useSpaceNavigation } from "../hooks/useSpaceNavigation";
import CharacterGroup from "../components/CharacterGroup";
import DecorativeAccents from "../components/DecorativeAccents";
import LoadingScreen from "../components/LoadingScreen";
export default function Home() {
  const { selected, phase, select, finishFlight, complete, busy } =
    useSpaceNavigation();
  const reduced = useReducedMotion();
  useEffect(() => {
    spaces.forEach((space) => {
      const image = new Image();
      image.src = space.reaction;
    });
  }, []);
  const icons = [Code2, ScanLine, BookOpen];
  return (
    <>
      <main id="main" tabIndex={-1} className="home">
        <DecorativeAccents paused={busy} />
        <div className="home-kicker">
          <span className="status-dot" /> A SPACE FOR YOUR NEXT AHA.
        </div>
        <CharacterGroup
          selected={selected}
          phase={phase}
          onFlightComplete={finishFlight}
        />
        <motion.section
          className="hero-copy"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduced ? 0 : 1.15, duration: 0.7 }}
        >
          <h1>
            Small sparks.
            <br className="mobile-break" /> <span>Big ideas.</span>
          </h1>
          <p>
            A little curiosity is all you need.
            <br />
            Learn, tinker and make something that feels like you.
          </p>
        </motion.section>
        <motion.div
          className="space-grid"
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduced ? 0 : 1.5, duration: 0.6 }}
        >
          {spaces.map((s, i) => {
            const Icon = icons[i];
            return (
              <motion.button
                key={s.id}
                className="space-button"
                style={{ "--accent": s.color } as React.CSSProperties}
                disabled={busy}
                onClick={() => select(s)}
                whileHover={busy || reduced ? {} : { y: -6 }}
                whileTap={busy || reduced ? {} : { scale: 0.98 }}
              >
                <span className="space-topline">
                  <Icon size={21} />
                  <span>WITH {s.character.toUpperCase()}</span>
                  <ArrowUpRight size={20} />
                </span>
                <strong>{s.name}</strong>
                <span className="space-description">
                  {
                    [
                      "A place to write your next idea.",
                      "See what happens behind the code.",
                      "Build confidence, one step at a time.",
                    ][i]
                  }
                </span>
              </motion.button>
            );
          })}
        </motion.div>
        <p className="home-footnote">
          <span>✦</span> Three ways in. Endless things to discover.
        </p>
      </main>
      {phase === "load" && selected && (
        <LoadingScreen space={selected} onComplete={complete} />
      )}
    </>
  );
}
