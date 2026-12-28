import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye } from "lucide-react";
import type { DeepContent, LessonExample } from "../../data/learning";
import HighlightedCode from "../code/HighlightedCode";

const NAMES: Record<string, string> = { python: "Python", javascript: "JavaScript", c: "C", cpp: "C++" };
const labelOf = (e: LessonExample) => e.label ?? NAMES[e.language];

/** The full teaching material for Level 2 and Level 3 topics. */
export default function DeepLessonBody({ deep }: { deep: DeepContent }) {
  const [tab, setTab] = useState(0);
  const example = deep.examples[Math.min(tab, deep.examples.length - 1)];
  const canVisualize = example.visualize && (example.language === "python" || example.language === "javascript");

  return (
    <>
      <section className="ln-card" aria-labelledby="d-intro">
        <h2 id="d-intro">Introduction</h2>
        <p className="ln-lead">{deep.intro}</p>
      </section>

      <section className="ln-card" aria-labelledby="d-meaning">
        <h2 id="d-meaning">What it means</h2>
        <p className="ln-body">{deep.meaning}</p>
        <h3 className="ln-sub" id="d-why">Why it is useful</h3>
        <p className="ln-body">{deep.why}</p>
      </section>

      <section className="ln-card" aria-labelledby="d-how">
        <h2 id="d-how">How it works, step by step</h2>
        <ol className="ln-steps">
          {deep.how.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section className="ln-card" aria-labelledby="d-code">
        <h2 id="d-code">Code examples</h2>
        {deep.examples.length > 1 && (
          <div className="ln-tabs" role="tablist" aria-label="Example language">
            {deep.examples.map((e, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === tab} className={"ln-tab" + (i === tab ? " active" : "")} onClick={() => setTab(i)}>
                {labelOf(e)}
              </button>
            ))}
          </div>
        )}
        <pre className="ln-code" aria-label={`${labelOf(example)} code example`}>
          <code>
            <HighlightedCode code={example.code} language={example.language} />
          </code>
        </pre>
        <h3 className="ln-output-title">Output</h3>
        <pre className="ln-output" aria-label="Output of this example">
          {example.output}
        </pre>
        {canVisualize && (
          <p className="ln-viz">
            <Link className="sp-btn sp-btn-small" to="/spaces/visual-lab" state={{ code: example.code, language: example.language }}>
              <Eye size={17} aria-hidden="true" /> Watch this run in Visual Lab
            </Link>
            <span>Step through this exact code and see every variable change.</span>
          </p>
        )}
      </section>

      <section className="ln-card" aria-labelledby="d-walk">
        <h2 id="d-walk">Example walkthrough</h2>
        <ol className="ln-steps walk">
          {deep.walkthrough.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section className="ln-card ln-notes" aria-labelledby="d-mistakes">
        <h2 id="d-mistakes">Common mistakes</h2>
        <ul>
          {deep.mistakes.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </section>

      {deep.complexity && (
        <section className="ln-card" aria-labelledby="d-cx">
          <h2 id="d-cx">Time and space complexity</h2>
          <p className="ln-body">{deep.complexity}</p>
        </section>
      )}

      <section className="ln-card" aria-labelledby="d-practice">
        <h2 id="d-practice">Practice problems</h2>
        <ul className="ln-practice">
          {deep.practice.map((p, i) => (
            <li key={p.title}>
              <h3>
                <span aria-hidden="true">{i + 1}.</span> {p.title}
              </h3>
              <p>{p.prompt}</p>
              <details>
                <summary>Show a hint</summary>
                <p>{p.hint}</p>
              </details>
            </li>
          ))}
        </ul>
        <p className="ln-body small">
          Try them in <Link to="/spaces/code-corner">Code Corner</Link>, then watch your solution run in <Link to="/spaces/visual-lab">Visual Lab</Link>.
        </p>
      </section>
    </>
  );
}
