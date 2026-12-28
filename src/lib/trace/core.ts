import {
  LIMITS,
  type EventType,
  type FrameView,
  type TraceEvent,
  type TraceProblem,
  type ValView,
} from "./types";

/** Thrown to stop tracing quietly (event limit reached). */
export class StopTrace extends Error {}
/** Thrown when the program runs too long (probably an infinite loop). */
export class LimitError extends Error {}
/** Thrown by the tracer for errors the student's program itself would raise. */
export class StudentError extends Error {
  constructor(
    public errorType: string,
    message: string,
    public line: number,
  ) {
    super(message);
  }
}
/** Thrown for code the visualizer cannot trace faithfully. */
export class UnsupportedError extends Error {
  constructor(
    public construct: string,
    public line: number,
    public column: number | null = null,
  ) {
    super(construct);
  }
}

/** How a language turns host values into display values. */
export interface ViewAdapter {
  classify(v: unknown): "num" | "str" | "bool" | "none" | "func" | "list" | "obj" | "other";
  text(v: unknown): string;
  items(v: unknown): unknown[];
  entries(v: unknown): [string, unknown][];
}

let nextId = 1;
const ids = new WeakMap<object, number>();
const idOf = (o: object) => {
  let id = ids.get(o);
  if (!id) ids.set(o, (id = nextId++));
  return id;
};

const MAX_ITEMS = 24;
const MAX_DEPTH = 4;

export function makeView(
  v: unknown,
  a: ViewAdapter,
  path: object[] = [],
): ValView {
  const kind = a.classify(v);
  if (kind === "list" || kind === "obj") {
    const o = v as object;
    if (path.includes(o)) return { k: "ref", id: idOf(o), text: "…" };
    if (path.length >= MAX_DEPTH) return { k: "ref", id: idOf(o), text: "…" };
    const next = [...path, o];
    if (kind === "list") {
      const all = a.items(v);
      return {
        k: "list",
        id: idOf(o),
        items: all.slice(0, MAX_ITEMS).map((x) => makeView(x, a, next)),
        more: Math.max(0, all.length - MAX_ITEMS),
      };
    }
    const all = a.entries(v);
    return {
      k: "obj",
      id: idOf(o),
      entries: all.slice(0, MAX_ITEMS).map(([k, x]) => [k, makeView(x, a, next)]),
      more: Math.max(0, all.length - MAX_ITEMS),
    };
  }
  return { k: kind === "other" ? "other" : kind, text: a.text(v) };
}

/** Short one-line text of a view, for explanations. */
export function viewText(v: ValView): string {
  switch (v.k) {
    case "list":
      return "[" + v.items.map(viewText).join(", ") + (v.more ? ", …" : "") + "]";
    case "obj":
      return "{" + v.entries.map(([k, x]) => `${k}: ${viewText(x)}`).join(", ") + (v.more ? ", …" : "") + "}";
    default:
      return v.text;
  }
}

export interface EventInput {
  line: number;
  type: EventType;
  title: string;
  explain: string;
  changed?: string[];
  touched?: { name: string; indices: number[] }[];
  condition?: { text: string; result: boolean };
  returning?: string;
}

/** Collects events. The tracer calls emit(); frames are captured at that moment. */
export class Recorder {
  events: TraceEvent[] = [];
  /** Everything printed so far, exactly as a terminal would show it. */
  raw = "";
  printCount = 0;
  lastPrint = "";
  operations = 0;
  truncated = false;

  constructor(private snapshotFrames: () => FrameView[]) {}

  /** Call for every statement / call / loop turn. */
  tick(): void {
    if (++this.operations > LIMITS.maxOperations) throw new LimitError();
  }

  /** Text exactly as printed, including any end-of-line characters. */
  print(text: string): void {
    if (this.raw.length < 200000) this.raw += text;
    this.printCount++;
    this.lastPrint = text.replace(/\n$/, "");
  }

  get output(): string[] {
    if (this.raw === "") return [];
    const lines = this.raw.split("\n");
    if (lines[lines.length - 1] === "") lines.pop();
    return lines;
  }

  emit(e: EventInput): void {
    if (this.events.length >= LIMITS.maxEvents) {
      this.truncated = true;
      throw new StopTrace();
    }
    const frames = this.snapshotFrames();
    if (e.returning !== undefined && frames.length > 0) {
      frames[frames.length - 1].returning = e.returning;
    }
    this.events.push({
      index: this.events.length,
      line: e.line,
      type: e.type,
      title: e.title,
      explain: e.explain,
      frames,
      output: [...this.output],
      changed: e.changed ?? [],
      touched: e.touched ?? [],
      condition: e.condition,
    });
  }
}

export const problem = (p: Partial<TraceProblem> & Pick<TraceProblem, "kind" | "technical" | "what" | "fix">): TraceProblem => ({
  line: null,
  column: null,
  ...p,
});
