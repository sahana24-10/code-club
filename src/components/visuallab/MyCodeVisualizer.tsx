import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, Trash2 } from "lucide-react";
import CodeEditor from "../codecorner/CodeEditor";
import type { CharacterState } from "../character/characterAssets";
import { runTrace } from "../../lib/trace/traceClient";
import type { TraceLanguage, TraceResult } from "../../lib/trace/types";
import { LIMITS } from "../../lib/trace/types";
import { SAMPLES } from "../../data/visualizerSamples";
import ProblemNotice from "./ProblemNotice";
import TracePlayer from "./TracePlayer";

interface Props {
  onBubble: (state: CharacterState, text: string) => void;
  initial?: { code: string; language: TraceLanguage } | null;
}

const LANGS: { id: TraceLanguage; label: string; short: string }[] = [
  { id: "javascript", label: "JavaScript", short: "JS" },
  { id: "python", label: "Python", short: "Py" },
];

interface Run {
  id: number;
  code: string;
  language: TraceLanguage;
  result: TraceResult;
}

/** Type or paste code, press Visualize Code, and watch what really happens. */
export default function MyCodeVisualizer({ onBubble, initial }: Props) {
  const [language, setLanguage] = useState<TraceLanguage>(initial?.language ?? "javascript");
  const [codes, setCodes] = useState<Record<TraceLanguage, string>>({
    javascript: initial?.language === "javascript" ? initial.code : SAMPLES[0].code.javascript,
    python: initial?.language === "python" ? initial.code : SAMPLES[0].code.python,
  });
  const [tracing, setTracing] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const counter = useRef(0);
  const results = useRef<HTMLDivElement>(null);
  const code = codes[language];
  const stale = run !== null && (run.code !== code || run.language !== language);

  useEffect(() => {
    onBubble("excited", "Paste or type your code, then press Visualize!");
  }, [onBubble]);

  const visualize = useCallback(async () => {
    if (tracing) return;
    if (!code.trim()) {
      onBubble("confused", "Type some code first!");
      return;
    }
    setTracing(true);
    onBubble("thinking", "Tracing your code…");
    const result = await runTrace(language, code);
    setTracing(false);
    setRun({ id: ++counter.current, code, language, result });
    if (result.events.length > 0) onBubble("excited", "Let's watch YOUR code run!");
    else onBubble("confused", "Hmm, let's fix that first!");
    window.setTimeout(() => results.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }), 50);
  }, [tracing, code, language, onBubble]);

  const setCode = (value: string) => setCodes((c) => ({ ...c, [language]: value }));

  const loadSample = (id: string) => {
    const s = SAMPLES.find((x) => x.id === id);
    if (s) {
      setCodes((c) => ({ ...c, [language]: s.code[language] }));
      onBubble("happy", `Loaded "${s.label}". Edit it, or just press Visualize!`);
    }
  };

  return (
    <div className="mine">
      <section className="mine-editor" aria-labelledby="mine-title">
        <div className="mine-head">
          <div>
            <h2 id="mine-title">Visualize my code</h2>
            <p>Write or paste your own program. The steps you see come from running that exact code.</p>
          </div>
          <fieldset className="cc-languages">
            <legend className="sr-only">Language to visualize</legend>
            {LANGS.map((l) => (
              <label key={l.id} className="cc-language">
                <input type="radio" name="vl-language" className="sr-only" checked={language === l.id} onChange={() => setLanguage(l.id)} />
                <span className="cc-language-pill">
                  <b aria-hidden="true">{l.short}</b>
                  {l.label}
                </span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="ed-frame">
          <div className="ed-tab">{language === "python" ? "my_code.py" : "my_code.js"}</div>
          <CodeEditor value={code} language={language} indent={language === "python" ? "    " : "  "} onChange={setCode} onRun={visualize} label={`${language === "python" ? "Python" : "JavaScript"} code to visualize`} />
        </div>

        <div className="mine-actions">
          <button type="button" className="sp-btn sp-btn-primary" onClick={visualize} disabled={tracing} aria-keyshortcuts="Control+Enter">
            <Eye size={18} aria-hidden="true" /> {tracing ? "Tracing…" : "Visualize Code"}
          </button>
          <button type="button" className="sp-btn" onClick={() => { setCode(""); setRun(null); }} disabled={tracing}>
            <Trash2 size={18} aria-hidden="true" /> Clear
          </button>
          <label className="mine-sample">
            <span>Start from an example</span>
            <select value="" onChange={(e) => loadSample(e.target.value)}>
              <option value="">Choose…</option>
              {SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mine-support">
          Visualizing works for <strong>JavaScript</strong> and <strong>Python</strong>. C and C++ can't be visualized yet (they can still be run in Code Corner). Programs can be up to {LIMITS.maxSourceChars.toLocaleString()} characters and 
          {" "}stop after {LIMITS.maxOperations.toLocaleString()} operations, so infinite loops can't freeze the page. Nothing is sent to any server: tracing happens in your browser.
        </p>
      </section>

      <div ref={results} className="mine-results" tabIndex={-1}>
        {run && stale && (
          <p className="tv-note" role="status">
            You changed the code. Press <strong>Visualize Code</strong> to update the visualization.
          </p>
        )}
        {run && run.result.events.length === 0 && run.result.problem && <ProblemNotice problem={run.result.problem} code={run.code} />}
        {run && run.result.events.length > 0 && <TracePlayer key={run.id} result={run.result} code={run.code} language={run.language} onBubble={onBubble} />}
        {!run && (
          <p className="vl-empty mine-empty">Your visualization will appear here: variables, the call stack, arrays and an explanation for every step.</p>
        )}
      </div>
    </div>
  );
}
