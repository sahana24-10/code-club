import { Info } from "lucide-react";
import type { TraceProblem } from "../../lib/trace/types";
import RichText from "./RichText";

const TITLES: Record<TraceProblem["kind"], string> = {
  syntax: "Your code has a mistake, so the visualization did not start",
  unsupported: "This code uses something the visualizer can't show yet",
  runtime: "Your program stopped with an error",
  limit: "The visualization was stopped",
};

export default function ProblemNotice({ problem, code }: { problem: TraceProblem; code: string }) {
  const lines = code.split("\n");
  const snippet = problem.line ? lines[problem.line - 1] : null;
  const [fix, ...exampleLines] = problem.fix.split("\n");
  return (
    <section className={"vl-problem " + problem.kind} role="alert" aria-labelledby="vl-problem-title">
      <h2 id="vl-problem-title">
        <Info size={22} aria-hidden="true" /> {TITLES[problem.kind]}
      </h2>
      {problem.line && (
        <p className="vl-problem-where">
          <strong>Where?</strong> Line {problem.line}
          {problem.column ? `, column ${problem.column}` : ""}
          {snippet !== null && snippet !== undefined && (
            <pre className="vl-problem-code">
              <code>{snippet.trim() === "" ? "(empty line)" : snippet}</code>
            </pre>
          )}
        </p>
      )}
      <p>
        <strong>What went wrong?</strong> <RichText text={problem.what} />
      </p>
      <p>
        <strong>How to fix it?</strong> <RichText text={fix} />
      </p>
      {exampleLines.length > 0 && exampleLines.join("").trim() !== "" && (
        <pre className="vl-problem-code good">
          <code>{exampleLines.join("\n")}</code>
        </pre>
      )}
      <details className="vl-problem-tech">
        <summary>Technical message</summary>
        <code>{problem.technical}</code>
      </details>
    </section>
  );
}
