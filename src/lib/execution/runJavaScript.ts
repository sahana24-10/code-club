import type { RunResult } from "./types";
import { JS_WORKER_SOURCE } from "./workerSource";

const DEFAULT_TIMEOUT_MS = 4000;

interface ChunkMessage {
  type: "chunk";
  stream: "stdout" | "stderr";
  text: string;
}
interface DoneMessage {
  type: "done";
  ok: boolean;
  name?: string;
  message?: string;
  line?: number | null;
}

/**
 * Runs student JavaScript inside an isolated Web Worker (opaque-origin data: URL).
 * The student's code is NEVER evaluated in the main page. A worker that runs
 * longer than the timeout is terminated.
 */
export function runJavaScript(
  code: string,
  stdin: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<RunResult> {
  return new Promise((resolve) => {
    const started = performance.now();
    const stdout: string[] = [];
    const stderr: string[] = [];
    const elapsed = () => Math.round(performance.now() - started);

    let worker: Worker;
    try {
      worker = new Worker(
        "data:text/javascript;charset=utf-8," +
          encodeURIComponent(JS_WORKER_SOURCE),
      );
    } catch {
      resolve({
        outcome: "service-error",
        stdout: "",
        stderr: "",
        message:
          "This browser (or the site's security settings) blocked the sandbox that runs JavaScript, so nothing was executed.",
        durationMs: 0,
      });
      return;
    }

    let settled = false;
    const finish = (result: Omit<RunResult, "durationMs">) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve({ ...result, durationMs: elapsed() });
    };

    const timer = window.setTimeout(() => {
      finish({
        outcome: "timeout",
        stdout: stdout.join("\n"),
        stderr: stderr.join("\n"),
        message: `Your program ran for more than ${Math.round(timeoutMs / 1000)} seconds and was stopped. Is there a loop that never ends?`,
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<ChunkMessage | DoneMessage>) => {
      const data = event.data;
      if (data.type === "chunk") {
        (data.stream === "stderr" ? stderr : stdout).push(data.text);
        return;
      }
      if (data.ok) {
        finish({
          outcome: "success",
          stdout: stdout.join("\n"),
          stderr: stderr.join("\n"),
        });
        return;
      }
      const where = data.line ? ` (around line ${data.line})` : "";
      const text = `${data.name ?? "Error"}: ${data.message ?? ""}${where}`;
      const syntax = data.name === "SyntaxError";
      finish({
        outcome: syntax ? "compile-error" : "runtime-error",
        stdout: stdout.join("\n"),
        stderr: syntax ? stderr.join("\n") : [...stderr, text].join("\n"),
        compileOutput: syntax ? text : undefined,
      });
    };

    worker.onerror = (event) => {
      event.preventDefault();
      finish({
        outcome: "service-error",
        stdout: stdout.join("\n"),
        stderr: "",
        message:
          "The JavaScript sandbox could not start" +
          (event.message ? ": " + event.message : "."),
      });
    };

    worker.postMessage({ code, stdin });
  });
}
