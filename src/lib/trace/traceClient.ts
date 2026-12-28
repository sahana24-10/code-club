import type { TraceLanguage, TraceResult } from "./types";

const TIMEOUT_MS = 8000;

const failed = (language: TraceLanguage, what: string, fix: string, technical: string): TraceResult => ({
  language,
  events: [],
  truncated: false,
  problem: { kind: "limit", line: null, column: null, technical, what, fix },
});

/**
 * Asks the trace worker to step through the student's code.
 * If the worker takes too long it is terminated, so the page can never freeze.
 */
export function runTrace(language: TraceLanguage, code: string): Promise<TraceResult> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./traceWorker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(failed(language, "This browser could not start the background worker that visualizes code.", "Try a recent version of Chrome, Edge, Firefox or Safari.", "Worker could not be created"));
      return;
    }
    let done = false;
    const finish = (result: TraceResult) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = window.setTimeout(
      () => finish(failed(language, "Preparing the visualization took too long, so it was stopped.", "Try a smaller program, or check for loops that never end.", "Trace timed out")),
      TIMEOUT_MS,
    );
    worker.onmessage = (e: MessageEvent<TraceResult>) => finish(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      finish(failed(language, "The visualizer stopped unexpectedly.", "Try simplifying the code, or run it in Code Corner to see the real result.", e.message || "Worker error"));
    };
    worker.postMessage({ language, code });
  });
}
