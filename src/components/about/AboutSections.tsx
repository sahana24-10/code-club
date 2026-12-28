import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Eye, Code2, Hammer, Layers, Lightbulb, Sparkles, TrendingUp } from "lucide-react";
import { COMPANION_LIST, artFor, type CompanionId } from "../../data/companions";
import { spaces } from "../../data/spaces";
import CharacterHead from "../CharacterHead";
import Doodle, { type DoodleName } from "../common/Doodles";
import Reveal from "../common/Reveal";

// ---------------------------------------------------------------- mission
const MISSION: { title: string; text: string; icon: typeof Lightbulb; color: string; tint: string; doodle: DoodleName }[] = [
  { title: "UNDERSTAND, DON'T MEMORISE", text: "Learn the logic behind every line of code.", icon: Lightbulb, color: "#8fc9e8", tint: "#eef8fd", doodle: "bubble" },
  { title: "LEARN BY DOING", text: "Experiment, write code, and see what happens.", icon: Hammer, color: "#a9ca94", tint: "#f1f6ed", doodle: "bolt" },
  { title: "GROW WITH CONFIDENCE", text: "Build programming skills one concept at a time.", icon: TrendingUp, color: "#e99ab1", tint: "#fff0f4", doodle: "heart" },
];

export function MissionCards() {
  return (
    <ul className="pg-cards three">
      {MISSION.map((m, i) => (
        <li key={m.title}>
          <Reveal delay={i * 0.08} className="pg-reveal-fill">
            <article className="pg-card hover" style={{ "--tone": m.color, "--tint": m.tint } as CSSProperties}>
              <span className="pg-corner-doodle" aria-hidden="true"><Doodle name={m.doodle} color={m.color} size={30} /></span>
              <span className="pg-icon-tile"><m.icon size={26} aria-hidden="true" /></span>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
            </article>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------- meet the girls
const GIRLS: Record<CompanionId, { rest: string; hover: string; badge: string; text: string; doodle: DoodleName }> = {
  blossom: { rest: "happy", hover: "celebrating", badge: "Smart & Supportive", text: "Organised, confident, and always ready to help you understand a new concept.", doodle: "bow" },
  bubbles: { rest: "idle", hover: "excited", badge: "Creative & Curious", text: "Curious, imaginative, and excited to turn complicated ideas into visual experiences.", doodle: "bubble" },
  buttercup: { rest: "confident", hover: "celebrating", badge: "Brave & Focused", text: "Bold, determined, and always ready to tackle the next coding challenge.", doodle: "bolt" },
};

export function CompanionCards() {
  const [over, setOver] = useState<CompanionId | null>(null);
  return (
    <ul className="pg-cards three">
      {COMPANION_LIST.map((c, i) => {
        const g = GIRLS[c.id];
        const active = over === c.id;
        return (
          <li key={c.id}>
            <Reveal delay={i * 0.08} className="pg-reveal-fill">
              <article className="pg-card companion hover" style={{ "--tone": c.color, "--tint": c.tint, "--deep": c.deep } as CSSProperties} onPointerEnter={() => setOver(c.id)} onPointerLeave={() => setOver(null)}>
                <div className="pg-portrait">
                  <span className="pg-portrait-doodle" aria-hidden="true"><Doodle name={g.doodle} color={c.color} size={34} /></span>
                  <img src={artFor(c.id, active ? g.hover : g.rest)} alt={`${c.name}, ${active ? g.hover : g.rest}`} draggable={false} />
                </div>
                <span className="pg-role">{c.role}</span>
                <h3>{c.name}</h3>
                <span className="pg-badge tone">{g.badge}</span>
                <p>{g.text}</p>
              </article>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}

// -------------------------------------------------------------- spaces
const SPACE_INFO: Record<string, { text: string; features: string[]; button: string; character: string }> = {
  "code-corner": {
    character: "Blossom",
    text: "Write code, experiment with programming languages, solve challenges, and improve your coding skills.",
    features: ["Interactive code editor", "Python, C, C++, and JavaScript", "Code execution and programming challenges"],
    button: "Explore Code Corner",
  },
  "visual-lab": {
    character: "Bubbles",
    text: "See your code come alive. Understand variables, loops, conditions, arrays, and more through step-by-step visualisation.",
    features: ["Code visualisation", "Step-by-step execution", "Variables and array tracking"],
    button: "Explore Visual Lab",
  },
  "learning-nook": {
    character: "Buttercup",
    text: "Follow structured learning paths, explore programming concepts, take quizzes, and track your learning progress.",
    features: ["Structured learning paths", "Beginner to advanced concepts", "Quizzes and achievements"],
    button: "Explore Learning Nook",
  },
};

export function SpaceCards() {
  return (
    <ul className="pg-cards three">
      {spaces.map((space, i) => {
        const info = SPACE_INFO[space.id];
        return (
          <li key={space.id}>
            <Reveal delay={i * 0.08} className="pg-reveal-fill">
              <article className="pg-card space hover" style={{ "--tone": space.color } as CSSProperties}>
                <div className="pg-space-top">
                  <span className="pg-space-head"><CharacterHead space={space} /></span>
                  <div>
                    <span className="pg-role">with {info.character}</span>
                    <h3>{space.name}</h3>
                  </div>
                </div>
                <p>{info.text}</p>
                <ul className="pg-features">
                  {info.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <Link className="button dark" to={`/spaces/${space.id}`}>
                  {info.button} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}

// --------------------------------------------------------- different
const DIFFERENT: { title: string; text: string; icon: typeof Eye; color: string; tint: string }[] = [
  { title: "Visual Learning", text: "Understand what your code does.", icon: Eye, color: "#8fc9e8", tint: "#eef8fd" },
  { title: "Hands-on Practice", text: "Write and execute real code.", icon: Code2, color: "#a9ca94", tint: "#f1f6ed" },
  { title: "Structured Learning", text: "Learn from fundamentals to advanced concepts.", icon: Layers, color: "#e99ab1", tint: "#fff0f4" },
  { title: "Interactive Experiences", text: "Learn with engaging visuals and character companions.", icon: Sparkles, color: "#8fc9e8", tint: "#eef8fd" },
];

export function DifferenceCards() {
  return (
    <ul className="pg-cards four">
      {DIFFERENT.map((d, i) => (
        <li key={d.title}>
          <Reveal delay={i * 0.06} className="pg-reveal-fill">
            <article className="pg-card hover small" style={{ "--tone": d.color, "--tint": d.tint } as CSSProperties}>
              <span className="pg-icon-tile"><d.icon size={24} aria-hidden="true" /></span>
              <h3>{d.title}</h3>
              <p>{d.text}</p>
            </article>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
