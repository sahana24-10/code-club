import { useEffect, useMemo, useState } from "react";
import type { CharacterState } from "../character/characterAssets";
import type { TraceEvent, TraceLanguage, TraceResult } from "../../lib/trace/types";
import { usePlayer } from "../../hooks/usePlayer";
import VisualCodePanel from "./VisualCodePanel";
import TraceStage, { pointerNamesFor } from "./TraceStage";
import { OutputTerminal } from "./StatePanels";
import PlaybackControls, { SPEED_MS, type Speed } from "./PlaybackControls";
import ProblemNotice from "./ProblemNotice";

export function bubbleFor(e: TraceEvent): { state: CharacterState; text: string } {
  switch (e.type) {
    case "start": return { state: "excited", text: "Let's watch YOUR code run!" };
    case "declare": return { state: "happy", text: "A new variable appears!" };
    case "assign": return { state: "happy", text: "See how the value changes?" };
    case "array": return { state: "thinking", text: "Look closely at the list!" };
    case "condition": return e.condition?.result ? { state: "excited", text: "True! Follow this path." } : { state: "thinking", text: "False! Skip this part." };
    case "loop": return { state: "thinking", text: "Another round of the loop!" };
    case "call": return { state: "excited", text: "A new function call!" };
    case "return": return { state: "happy", text: "Handing a value back!" };
    case "print": return { state: "happy", text: "Something got printed!" };
    case "end": return { state: "celebrating", text: "WOW! You understood it!" };
    case "error": return { state: "confused", text: "OOPS! Let's see why." };
    default: return { state: "thinking", text: "Watch this!" };
  }
}

interface Props {
  result: TraceResult;
  code: string;
  language: TraceLanguage;
  onBubble: (state: CharacterState, text: string) => void;
}

/** Plays back a recorded trace of the student's own code. */
export default function TracePlayer({ result, code, language, onBubble }: Props) {
  const events = result.events;
  const [speed, setSpeed] = useState<Speed>("normal");
  const player = usePlayer(events.length, SPEED_MS[speed]);
  const event = events[Math.min(player.index, events.length - 1)];
  const prev = player.index > 0 ? events[player.index - 1] : null;
  const lines = useMemo(() => code.split("\n"), [code]);
  const pointerNames = useMemo(() => pointerNamesFor(code), [code]);

  useEffect(() => {
    const b = bubbleFor(event);
    onBubble(b.state, b.text);
  }, [event, onBubble]);

  return (
    <div className="tv-player">
      {result.problem && <ProblemNotice problem={result.problem} code={code} />}
      {result.truncated && (
        <p className="tv-note" role="note">
          Your program takes more than {events.length} steps, so the visualizer shows the first {events.length}. Try a smaller input (for example a shorter list) to see everything.
        </p>
      )}
      <div className="vl-grid">
        <section className="vl-card vl-code-card" aria-labelledby="tv-code-title">
          <h2 id="tv-code-title">Your code</h2>
          <VisualCodePanel lines={lines} activeLine={event.line - 1} language={language} />
        </section>
        <section className="vl-stage" aria-label="Visualization of your code">
          <TraceStage event={event} prev={prev} pointerNames={pointerNames} />
        </section>
        <div className="vl-side">
          <section className="vl-card" aria-labelledby="tv-info-title">
            <h2 id="tv-info-title">This step</h2>
            <p className="tv-kind">
              <span className={"tv-badge " + event.type}>{event.type}</span>
              {event.line > 0 ? ` on line ${event.line}` : ""}
            </p>
            <p className="tv-kind-help">{event.title}</p>
          </section>
          <OutputTerminal output={event.output} />
        </div>
      </div>
      <PlaybackControls
        index={player.index}
        total={events.length}
        playing={player.playing}
        atStart={player.atStart}
        atEnd={player.atEnd}
        speed={speed}
        onPlay={player.play}
        onPause={player.pause}
        onNext={player.next}
        onPrev={player.prev}
        onReset={player.reset}
        onSeek={player.goTo}
        onSpeed={setSpeed}
      />
      <section className="vl-explain" aria-live="polite">
        <span className="vl-explain-step">
          Step {player.index + 1} of {events.length}
        </span>
        <h2>{event.title}</h2>
        <p>{event.explain}</p>
      </section>
    </div>
  );
}
