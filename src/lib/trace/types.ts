// Data shared by the code tracers (JavaScript + Python) and the Visual Lab screens.
// A tracer turns the student's code into a list of TraceEvents. The screen just
// shows one event at a time, so stepping backwards is simply "show the previous event".

export type TraceLanguage = "javascript" | "python";

/** A value prepared for display (a copy, safe to keep for every step). */
export type ValView =
  | { k: "num" | "str" | "bool" | "none" | "func" | "other"; text: string }
  | { k: "list"; id: number; items: ValView[]; more: number }
  | { k: "obj"; id: number; entries: [string, ValView][]; more: number }
  | { k: "ref"; id: number; text: string };

export interface VarView {
  name: string;
  value: ValView;
}

export interface FrameView {
  /** "main program" for top-level code, otherwise the function name. */
  name: string;
  /** e.g. "n = 5" - the arguments this call received. */
  args: string;
  vars: VarView[];
  /** Line where this call was made (null for the main program). */
  callLine: number | null;
  /** Set on the "return" step: the value this call is handing back. */
  returning?: string;
}

export type EventType =
  | "start" | "declare" | "assign" | "array" | "condition" | "loop"
  | "call" | "return" | "print" | "expr" | "end" | "error";

export interface TraceEvent {
  index: number;
  /** 1-based source line to highlight (0 = none). */
  line: number;
  type: EventType;
  title: string;
  /** Beginner-friendly: what happened, why, and how values changed. */
  explain: string;
  /** Call stack, bottom (main program) first. */
  frames: FrameView[];
  output: string[];
  /** Names of variables (in the top frame) that this step changed. */
  changed: string[];
  /** Array elements this step read/wrote, by variable name. */
  touched: { name: string; indices: number[] }[];
  condition?: { text: string; result: boolean };
}

export interface TraceProblem {
  kind: "syntax" | "unsupported" | "runtime" | "limit";
  line: number | null;
  column: number | null;
  /** The raw message, for students who want it. */
  technical: string;
  /** Simple English: what is wrong. */
  what: string;
  /** Simple English: how to fix it / what to do. */
  fix: string;
}

export interface TraceResult {
  language: TraceLanguage;
  /** Empty when the code could not be traced at all (syntax / unsupported). */
  events: TraceEvent[];
  /** A problem that stopped tracing. If events exist, they show everything up to it. */
  problem: TraceProblem | null;
  /** True when we stopped recording because the program has too many steps. */
  truncated: boolean;
}

export const LIMITS = {
  /** Maximum statements/calls we will execute (infinite-loop protection). */
  maxOperations: 30000,
  /** Maximum steps shown in the visualizer. */
  maxEvents: 1200,
  /** Maximum call depth (recursion protection). */
  maxDepth: 200,
  maxSourceChars: 6000,
  maxStringLength: 5000,
  maxArrayLength: 20000,
};
