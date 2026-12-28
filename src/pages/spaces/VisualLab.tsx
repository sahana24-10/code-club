import { useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import SpaceShell from "../../components/spaces/SpaceShell";
import CharacterCompanion from "../../components/character/CharacterCompanion";
import type { CharacterState } from "../../components/character/characterAssets";
import VisualCodePanel from "../../components/visuallab/VisualCodePanel";
import StageView from "../../components/visuallab/StageView";
import { OutputTerminal, VariableTable } from "../../components/visuallab/StatePanels";
import PlaybackControls, { SPEED_MS, type Speed } from "../../components/visuallab/PlaybackControls";
import MyCodeVisualizer from "../../components/visuallab/MyCodeVisualizer";
import type { TraceLanguage } from "../../lib/trace/types";
import { usePlayer } from "../../hooks/usePlayer";
import {
  CONDITIONAL_AGES,
  VISUALIZATION_TABS,
  assignmentVisualization,
  buildConditional,
  loopVisualization,
  type VisualizationId,
} from "../../data/visualizations";

/** A one-off reaction (Play, Reset...) that is only valid for one step of one example. */
interface Note {
  text: string;
  state: CharacterState;
  index: number;
  vizKey: string;
}

type Mode = "mine" | "examples";

export default function VisualLab() {
  // Learning Nook can open code here: { code, language } arrives as router state.
  const incoming = useLocation().state as { code?: string; language?: string } | null;
  const initial = useMemo(
    () => (incoming?.code && (incoming.language === "python" || incoming.language === "javascript") ? { code: incoming.code, language: incoming.language as TraceLanguage } : null),
    [incoming],
  );
  const [mode, setMode] = useState<Mode>("mine");
  const [mineBubble, setMineBubble] = useState<{ state: CharacterState; text: string }>({ state: "excited", text: "Paste or type your code, then press Visualize!" });
  const onMineBubble = useCallback((state: CharacterState, text: string) => setMineBubble({ state, text }), []);
  const [vizId, setVizId] = useState<VisualizationId>("assignment");
  const [age, setAge] = useState(18);
  const [speed, setSpeed] = useState<Speed>("normal");
  const [note, setNote] = useState<Note | null>(null);

  const viz = useMemo(() => {
    if (vizId === "conditional") return buildConditional(age);
    return vizId === "loop" ? loopVisualization : assignmentVisualization;
  }, [vizId, age]);
  const vizKey = vizId === "conditional" ? `conditional-${age}` : vizId;

  const player = usePlayer(viz.steps.length, SPEED_MS[speed]);
  const step = viz.steps[Math.min(player.index, viz.steps.length - 1)];

  // Bubbles shows the step's own line unless a one-off note applies right now.
  const activeNote = note && note.vizKey === vizKey && note.index === player.index ? note : null;
  const bubbleText = mode === "mine" ? mineBubble.text : activeNote?.text ?? step.bubble;
  const bubbleState = mode === "mine" ? mineBubble.state : activeNote?.state ?? step.mood;

  const choose = (id: VisualizationId) => {
    if (id === vizId) return;
    player.reset();
    setVizId(id);
    setNote(null);
  };

  const chooseAge = (value: number) => {
    if (value === age) return;
    player.reset();
    setAge(value);
    setNote(null);
  };

  const handlePlay = () => {
    const from = player.atEnd ? 0 : player.index;
    setNote({ text: "Watch this!", state: "excited", index: from, vizKey });
    player.play();
  };
  const handleReset = () => {
    setNote({ text: "Fresh start! Let's watch it again.", state: "encouraging", index: 0, vizKey });
    player.reset();
  };

  return (
    <SpaceShell
      spaceId="visual-lab"
      hero={{
        eyebrow: "WITH BUBBLES · SEE THE AHA MOMENT.",
        title: "Welcome to Visual Lab!",
        subtitle:
          "Code can feel invisible. Here you can slow it right down and watch what happens inside, one step at a time.",
        companion: (
          <CharacterCompanion character="bubbles" state={bubbleState} message={bubbleText} />
        ),
      }}
    >
      <div className="vl-tabs two vl-modes" role="tablist" aria-label="Visual Lab modes">
        <button type="button" role="tab" id="vl-mode-mine" aria-selected={mode === "mine"} aria-controls="vl-mode-panel" className={"vl-tab" + (mode === "mine" ? " active" : "")} onClick={() => setMode("mine")}>
          <strong>Visualize my code</strong>
          <span>Write or paste your own program</span>
        </button>
        <button type="button" role="tab" id="vl-mode-examples" aria-selected={mode === "examples"} aria-controls="vl-mode-panel" className={"vl-tab" + (mode === "examples" ? " active" : "")} onClick={() => setMode("examples")}>
          <strong>Ready-made examples</strong>
          <span>Variables, if / else and for loops</span>
        </button>
      </div>

      <div id="vl-mode-panel" role="tabpanel" aria-labelledby={mode === "mine" ? "vl-mode-mine" : "vl-mode-examples"}>
        {mode === "mine" ? (
          <MyCodeVisualizer onBubble={onMineBubble} initial={initial} />
        ) : (
          <>
      <div className="vl-tabs" role="tablist" aria-label="Examples">
        {VISUALIZATION_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`vl-tab-${tab.id}`}
            aria-selected={vizId === tab.id}
            aria-controls="vl-panel"
            className={"vl-tab" + (vizId === tab.id ? " active" : "")}
            onClick={() => choose(tab.id)}
          >
            <strong>{tab.title}</strong>
            <span>{tab.blurb}</span>
          </button>
        ))}
      </div>

      <div id="vl-panel" role="tabpanel" aria-labelledby={`vl-tab-${vizId}`}>
        {vizId === "conditional" && (
          <div className="vl-variant" role="group" aria-label="Try a different age">
            <span>Try a different age:</span>
            {CONDITIONAL_AGES.map((value) => (
              <button
                key={value}
                type="button"
                className={"vl-variant-btn" + (value === age ? " active" : "")}
                aria-pressed={value === age}
                onClick={() => chooseAge(value)}
              >
                age = {value}
              </button>
            ))}
          </div>
        )}

        <div className="vl-grid">
          <section className="vl-card vl-code-card" aria-labelledby="vl-code-title">
            <h2 id="vl-code-title">Code · {viz.title}</h2>
            <VisualCodePanel lines={viz.code} activeLine={step.line} />
          </section>

          <section className="vl-stage" aria-label="Visual animation area">
            <StageView variables={step.variables} visual={step.visual} />
          </section>

          <div className="vl-side">
            <VariableTable variables={step.variables} />
            <OutputTerminal output={step.output} />
          </div>
        </div>

        <PlaybackControls
          index={player.index}
          total={viz.steps.length}
          playing={player.playing}
          atStart={player.atStart}
          atEnd={player.atEnd}
          speed={speed}
          onPlay={handlePlay}
          onPause={player.pause}
          onNext={player.next}
          onPrev={player.prev}
          onReset={handleReset}
          onSeek={player.goTo}
          onSpeed={setSpeed}
        />

        <section className="vl-explain" aria-live="polite">
          <span className="vl-explain-step">
            Step {player.index + 1} of {viz.steps.length}
          </span>
          <h2>{step.title}</h2>
          <p>{step.explain}</p>
        </section>
      </div>
          </>
        )}
      </div>
    </SpaceShell>
  );
}
