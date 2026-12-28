import { traceCode } from "./index";
import type { TraceLanguage, TraceResult } from "./types";

// Runs inside a Web Worker, so tracing never happens on the page's main thread.
// The tracer itself never uses eval; this is just one more layer of isolation.
const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<{ language: TraceLanguage; code: string }>) => void) | null;
  postMessage(message: TraceResult): void;
};

ctx.onmessage = (event) => {
  const { language, code } = event.data;
  ctx.postMessage(traceCode(language, code));
};
