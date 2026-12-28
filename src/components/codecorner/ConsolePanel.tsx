import { Lightbulb, Terminal, Trash2 } from "lucide-react";
import type { ConsoleLine } from "../../lib/consoleLines";
import type { Explanation } from "../../lib/errors/explain";
import RichText from "../visuallab/RichText";

export type ConsoleStatus =
  | "idle"
  | "running"
  | "success"
  | "error"
  | "unavailable";

const STATUS_TEXT: Record<ConsoleStatus, string> = {
  idle: "Ready",
  running: "Running…",
  success: "Finished",
  error: "Something went wrong",
  unavailable: "Not run",
};

interface Props {
  status: ConsoleStatus;
  lines: ConsoleLine[];
  explanation: Explanation | null;
  onClear: () => void;
}

export default function ConsolePanel({ status, lines, explanation, onClear }: Props) {
  return (
    <section className="cc-console" aria-label="Output console">
      <div className="cc-console-bar">
        <span className="cc-console-title">
          <Terminal size={17} aria-hidden="true" /> Console
        </span>
        <span className={"cc-status " + status} role="status">
          {STATUS_TEXT[status]}
        </span>
        <button
          type="button"
          className="cc-clear"
          onClick={onClear}
          disabled={lines.length === 0 && !explanation}
          aria-label="Clear console"
        >
          <Trash2 size={16} aria-hidden="true" /> Clear
        </button>
      </div>
      <div className="cc-console-body" aria-live="polite" aria-busy={status === "running"}>
        {lines.length === 0 ? (
          <p className="cc-console-empty">
            {status === "running"
              ? "Running your code…"
              : "Press Run to see your output here."}
          </p>
        ) : (
          lines.map((line) => (
            <pre key={line.id} className={"cc-line " + line.kind}>
              {line.text || " "}
            </pre>
          ))
        )}
      </div>
      {explanation && (
        <section className="cc-explain" aria-label="What this error means">
          <h3>
            <Lightbulb size={18} aria-hidden="true" /> Let&rsquo;s understand this
          </h3>
          <p>
            <strong>What went wrong?</strong> <RichText text={explanation.what} />
          </p>
          {explanation.line && (
            <p>
              <strong>Where?</strong> Line {explanation.line}
              {explanation.column ? `, column ${explanation.column}` : ""}.
              {explanation.snippet && explanation.snippet.trim() !== "" && (
                <code className="cc-explain-line">{explanation.snippet.trim()}</code>
              )}
            </p>
          )}
          {explanation.why && (
            <p>
              <strong>Why did it happen?</strong> <RichText text={explanation.why} />
            </p>
          )}
          {explanation.fix && (
            <p>
              <strong>How to fix it?</strong> <RichText text={explanation.fix} />
            </p>
          )}
          {explanation.example && (
            <>
              <p>
                <strong>Corrected code:</strong>
              </p>
              <pre className="cc-explain-fix">
                <code>{explanation.example}</code>
              </pre>
            </>
          )}
          {!explanation.confident && (
            <p className="cc-explain-note">
              I can&rsquo;t be completely sure of the exact cause from this message alone, so treat this as a guide and check the technical message above.
            </p>
          )}
        </section>
      )}
    </section>
  );
}
