import type { RunOutcome, RunResult } from "./execution/types";

export type ConsoleKind = "out" | "err" | "info" | "success" | "head";
export interface ConsoleLine {
  id: number;
  kind: ConsoleKind;
  text: string;
}

const HEADLINES: Partial<Record<RunOutcome, string>> = {
  "compile-error": "Compilation error: your code could not be built into a program.",
  "runtime-error": "Runtime error: the program stopped while it was running.",
  timeout: "Time limit exceeded: the program ran for too long and was stopped.",
  "memory-limit": "Memory limit exceeded: the program used too much memory.",
  "invalid-input": "Invalid input: the code or input could not be accepted.",
  "auth-required": "Sign-in needed: this language runs on a secure server.",
  "rate-limited": "Slow down a little: too many runs in a short time.",
  unavailable: "Service unavailable: the code-running service can't be used right now.",
  "service-error": "Service problem: the code-running service had trouble with this run.",
  "network-error": "Network problem: the website could not reach the code-running service.",
};

const split = (text: string): string[] => {
  if (!text) return [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
};

/** Turns a RunResult into the lines shown in the console. The technical output is kept as-is. */
export function resultToLines(result: RunResult): ConsoleLine[] {
  const lines: ConsoleLine[] = [];
  const add = (kind: ConsoleKind, text: string) => lines.push({ id: lines.length, kind, text });

  const head = HEADLINES[result.outcome];
  if (head) add("head", head);
  split(result.stdout).forEach((t) => add("out", t));
  if (result.compileOutput) split(result.compileOutput).forEach((t) => add("err", t));
  split(result.stderr).forEach((t) => add("err", t));
  if (result.message && result.outcome !== "success") {
    const technical = result.outcome === "runtime-error" || result.outcome === "compile-error";
    add(technical ? "err" : "info", result.message);
  }
  if (result.outcome === "success") {
    if (lines.length === 0) add("info", "(The program finished without printing anything.)");
    add("success", `Finished in ${result.durationMs} ms`);
  }
  return lines;
}
