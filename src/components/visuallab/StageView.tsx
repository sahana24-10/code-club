import { Check, X } from "lucide-react";
import type { StepVisual, VarView } from "../../data/visualizations";

function MemoryBoxes({ variables }: { variables: VarView[] }) {
  if (variables.length === 0) {
    return <p className="vl-empty">Memory is empty. No variables yet.</p>;
  }
  return (
    <ul className="vl-boxes" aria-label="Variables in memory">
      {variables.map((v) => (
        <li key={v.name} className={"vl-box " + (v.flag ?? "")}>
          <span className="vl-box-name">{v.name}</span>
          <span className="vl-box-value" key={v.value}>
            {v.value}
          </span>
          <span className="vl-box-kind">{v.kind === "str" ? "text" : "number"}</span>
        </li>
      ))}
    </ul>
  );
}

function ConditionView({ visual }: { visual: Extract<StepVisual, { kind: "condition" }> }) {
  const { result, path, evaluated, expression } = visual;
  const branch = (which: "if" | "else", label: string) => {
    const taken = path === which;
    const skipped = path !== null && !taken;
    return (
      <div className={"vl-branch" + (taken ? " taken" : "") + (skipped ? " skipped" : "")}>
        <span className="vl-branch-name">{which === "if" ? "if branch" : "else branch"}</span>
        <code>{label}</code>
        <span className="vl-branch-state">
          {taken ? "✓ this path runs" : skipped ? "skipped" : "waiting"}
        </span>
      </div>
    );
  };
  return (
    <div className="vl-condition">
      <div className={"vl-question" + (result === true ? " yes" : result === false ? " no" : "")}>
        <span className="vl-question-label">Condition</span>
        <code>{evaluated ?? expression}</code>
        <span className="vl-verdict" role="status">
          {result === null ? (
            "?"
          ) : result ? (
            <>
              <Check size={20} aria-hidden="true" /> True
            </>
          ) : (
            <>
              <X size={20} aria-hidden="true" /> False
            </>
          )}
        </span>
      </div>
      <div className="vl-arrows" aria-hidden="true">
        <span>True ↓</span>
        <span>False ↓</span>
      </div>
      <div className="vl-branches">
        {branch("if", visual.ifLabel)}
        {branch("else", visual.elseLabel)}
      </div>
    </div>
  );
}

function LoopView({ visual }: { visual: Extract<StepVisual, { kind: "loop" }> }) {
  const { values, current, finished } = visual;
  return (
    <div className="vl-loop">
      <ul className="vl-track" aria-label="Numbers produced by range(1, 6)">
        {values.map((n) => {
          const state =
            finished || (current !== null && n < current)
              ? "done"
              : n === current
                ? "current"
                : "upcoming";
          return (
            <li key={n} className={"vl-chip " + state}>
              {n}
              <span className="sr-only">{state}</span>
            </li>
          );
        })}
      </ul>
      <p className="vl-loop-status" role="status">
        {finished
          ? "Loop finished ✓"
          : current === null
            ? "Loop has not started its first round"
            : `Round ${current}: i = ${current}`}
      </p>
    </div>
  );
}

export default function StageView({
  variables,
  visual,
}: {
  variables: VarView[];
  visual: StepVisual;
}) {
  return (
    <div className="vl-stage-inner">
      <h2 className="vl-stage-title">Memory</h2>
      <MemoryBoxes variables={variables} />
      {visual.kind === "condition" && <ConditionView visual={visual} />}
      {visual.kind === "loop" && <LoopView visual={visual} />}
    </div>
  );
}
