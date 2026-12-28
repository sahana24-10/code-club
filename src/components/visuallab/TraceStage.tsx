import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import type { FrameView, TraceEvent, ValView } from "../../lib/trace/types";
import ValueView, { ListView } from "./ValueView";

const CONVENTIONAL = new Set(["i", "j", "k", "l", "r", "lo", "hi", "low", "high", "mid", "left", "right", "start", "end", "slow", "fast", "p", "q", "idx", "index", "pivot", "pos", "ptr", "front", "back", "top"]);

/** Names of variables that probably hold positions: used inside [ ] in the code, or classic pointer names. */
export function pointerNamesFor(code: string): Set<string> {
  const names = new Set<string>(CONVENTIONAL);
  for (const m of code.matchAll(/\[([^\[\]\n]*)\]/g)) for (const id of m[1].matchAll(/[A-Za-z_]\w*/g)) names.add(id[0]);
  return names;
}

const sameList = (a: ValView | undefined, b: ValView): number[] => {
  if (!a || a.k !== "list" || b.k !== "list") return [];
  const out: number[] = [];
  b.items.forEach((x, i) => {
    const y = a.items[i];
    if (!y || JSON.stringify(y) !== JSON.stringify(x)) out.push(i);
  });
  return out;
};

interface Props {
  event: TraceEvent;
  prev: TraceEvent | null;
  pointerNames: Set<string>;
}

function FrameCard({ frame, prevFrame, isTop, event, pointerNames, bars }: { frame: FrameView; prevFrame: FrameView | undefined; isTop: boolean; event: TraceEvent; pointerNames: Set<string>; bars: boolean }) {
  const ints = frame.vars.filter((v) => v.value.k === "num" && /^-?\d+$/.test((v.value as { text: string }).text) && pointerNames.has(v.name));
  return (
    <section className={"tv-frame" + (isTop ? " top" : "")} aria-label={`Call stack frame: ${frame.name}`}>
      <h3>
        <span className="tv-frame-name">{frame.name}</span>
        {frame.args && <span className="tv-frame-args">({frame.args})</span>}
        {frame.callLine !== null && <span className="tv-frame-line">called on line {frame.callLine}</span>}
      </h3>
      {frame.returning !== undefined && (
        <p className="tv-returning" role="status">
          returns <strong>{frame.returning}</strong>
        </p>
      )}
      {frame.vars.length === 0 ? (
        <p className="vl-empty">No variables yet.</p>
      ) : (
        <ul className="vl-boxes tv-vars">
          {frame.vars.map((v) => {
            const before = prevFrame?.vars.find((x) => x.name === v.name);
            const isNew = isTop && !before && prevFrame !== undefined;
            const changed = isTop && event.changed.includes(v.name);
            const isList = v.value.k === "list";
            const pointers = new Map<number, string[]>();
            if (isList && isTop) {
              for (const p of ints) {
                const at = Number((p.value as { text: string }).text);
                if (at >= 0 && at < (v.value as { items: unknown[] }).items.length && p.name !== v.name) pointers.set(at, [...(pointers.get(at) ?? []), p.name]);
              }
            }
            const touched = isTop ? event.touched.find((t) => t.name === v.name)?.indices ?? [] : [];
            const changedIdx = isTop ? sameList(before?.value, v.value) : [];
            const numeric = isList && (v.value as { items: ValView[] }).items.length >= 3 && (v.value as { items: ValView[] }).items.every((x) => x.k === "num");
            return (
              <li key={v.name} className={"vl-box " + (isNew ? "fresh " : "") + (changed ? "changed " : "") + (isList || v.value.k === "obj" ? "wide" : "")}>
                <span className="vl-box-name">{v.name}</span>
                {v.value.k === "list" ? (
                  <ListView items={v.value.items} more={v.value.more} touched={touched} changed={changedIdx} pointers={pointers} bars={bars && numeric} />
                ) : v.value.k === "obj" || v.value.k === "ref" ? (
                  <ValueView value={v.value} />
                ) : (
                  <span className="vl-box-value" key={(v.value as { text: string }).text}>
                    {(v.value as { text: string }).text}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function TraceStage({ event, prev, pointerNames }: Props) {
  const [bars, setBars] = useState(false);
  const hasNumericList = useMemo(() => event.frames.some((f) => f.vars.some((v) => v.value.k === "list" && v.value.items.length >= 3 && v.value.items.every((x) => x.k === "num"))), [event]);
  const frames = [...event.frames].reverse(); // top of the stack first
  return (
    <div className="vl-stage-inner">
      <div className="tv-stage-head">
        <h2 className="vl-stage-title">Call stack &amp; memory</h2>
        {hasNumericList && (
          <button type="button" className="tv-toggle" aria-pressed={bars} onClick={() => setBars((b) => !b)}>
            {bars ? "Show as boxes" : "Show as bars"}
          </button>
        )}
      </div>
      {event.condition && (
        <div className={"tv-condition " + (event.condition.result ? "yes" : "no")} role="status">
          <code>{event.condition.text}</code>
          <span className="vl-verdict">
            {event.condition.result ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}
            {event.condition.result ? "True" : "False"}
          </span>
        </div>
      )}
      <div className="tv-frames">
        {frames.map((f, k) => {
          const depth = event.frames.length - 1 - k;
          return <FrameCard key={depth + f.name} frame={f} prevFrame={prev?.frames[depth]?.name === f.name ? prev.frames[depth] : prev ? undefined : undefined} isTop={k === 0} event={event} pointerNames={pointerNames} bars={bars} />;
        })}
      </div>
      {event.frames.length > 1 && <p className="tv-stack-note">The frame at the top is the function running right now. When it returns, its frame disappears.</p>}
    </div>
  );
}
