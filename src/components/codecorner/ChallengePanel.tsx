import { Check, Flag, X } from "lucide-react";
import type { Challenge } from "../../data/codeCorner";

export interface TestReport {
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
}

interface Props {
  challenges: Challenge[];
  activeId: string | null;
  completed: Record<string, boolean>;
  checking: boolean;
  report: TestReport[] | null;
  onStart: (id: string) => void;
  onCheck: () => void;
  onExit: () => void;
}

export default function ChallengePanel({
  challenges,
  activeId,
  completed,
  checking,
  report,
  onStart,
  onCheck,
  onExit,
}: Props) {
  const doneCount = challenges.filter((c) => completed[c.id]).length;

  return (
    <section className="cc-challenges" aria-labelledby="challenge-heading">
      <div className="cc-challenges-head">
        <h2 id="challenge-heading">Practice challenges</h2>
        <span className="cc-count">
          {doneCount}/{challenges.length} done
        </span>
      </div>
      <ul className="cc-challenge-list">
        {challenges.map((c, index) => {
          const active = c.id === activeId;
          const done = Boolean(completed[c.id]);
          return (
            <li key={c.id} className={"cc-challenge" + (active ? " active" : "")}>
              <div className="cc-challenge-top">
                <span className="cc-challenge-num" aria-hidden="true">
                  {done ? <Check size={16} /> : index + 1}
                </span>
                <h3>{c.title}</h3>
                <span className={"cc-diff " + c.difficulty.toLowerCase()}>
                  {c.difficulty}
                </span>
              </div>
              <p>{c.description}</p>

              {active ? (
                <div className="cc-challenge-open">
                  <ul className="cc-examples" aria-label="Examples">
                    {c.examples.map((ex, i) => (
                      <li key={i}>
                        <span>Input</span>
                        <pre>{ex.input}</pre>
                        <span>Output</span>
                        <pre>{ex.output}</pre>
                      </li>
                    ))}
                  </ul>
                  <p className="cc-challenge-hint">
                    <strong>Hint:</strong> {c.hint}
                  </p>
                  <div className="cc-challenge-actions">
                    <button
                      type="button"
                      className="sp-btn sp-btn-primary"
                      onClick={onCheck}
                      disabled={checking}
                    >
                      <Flag size={18} aria-hidden="true" />
                      {checking ? "Checking…" : "Check my solution"}
                    </button>
                    <button type="button" className="sp-btn" onClick={onExit}>
                      Leave challenge
                    </button>
                  </div>
                  {report && (
                    <ul className="cc-report" aria-label="Test results">
                      {report.map((r, i) => (
                        <li key={i} className={r.passed ? "pass" : "fail"}>
                          <span className="cc-report-mark">
                            {r.passed ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
                            Test {i + 1}: {r.passed ? "Passed" : "Not yet"}
                          </span>
                          {!r.passed && (
                            <span className="cc-report-detail">
                              Input: {r.input ? r.input.replace(/\n/g, ", ") : "(none)"} · Expected:{" "}
                              <code>{r.expected.split("\n")[0]}{r.expected.includes("\n") ? " …" : ""}</code> · Got:{" "}
                              <code>{r.actual.trim().split("\n")[0] || "(nothing)"}{r.actual.trim().includes("\n") ? " …" : ""}</code>
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="sp-btn sp-btn-small"
                  onClick={() => onStart(c.id)}
                >
                  {done ? "Try again" : "Start challenge"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
