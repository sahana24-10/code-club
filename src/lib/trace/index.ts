import { traceJavaScript } from "./jsTracer";
import { tracePython } from "./pyTracer";
import type { TraceLanguage, TraceResult } from "./types";

export * from "./types";
export { viewText } from "./core";

/** Traces the student's code and returns the list of steps. Runs inside the trace worker. */
export function traceCode(language: TraceLanguage, code: string): TraceResult {
  return language === "python" ? tracePython(code) : traceJavaScript(code);
}
