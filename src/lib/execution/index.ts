import type { LanguageId, RunResult } from "./types";
import { runJavaScript } from "./runJavaScript";
import { backendConfigured, runOnBackend } from "./runBackend";

export type { LanguageId, RunResult, RunOutcome } from "./types";
export { backendConfigured } from "./runBackend";

export const MAX_CODE_CHARS = 20_000;
export const MAX_INPUT_CHARS = 5_000;

/** JavaScript always works (sandboxed in the browser); the others need the secure backend. */
export function isEngineAvailable(language: LanguageId): boolean {
  return language === "javascript" || backendConfigured;
}

export async function runCode(language: LanguageId, code: string, stdin: string): Promise<RunResult> {
  if (code.trim() === "") return { outcome: "invalid-input", stdout: "", stderr: "", message: "There is no code to run. Type some code first.", durationMs: 0 };
  if (code.length > MAX_CODE_CHARS) return { outcome: "invalid-input", stdout: "", stderr: "", message: `Your code is too long to run (more than ${MAX_CODE_CHARS.toLocaleString()} characters).`, durationMs: 0 };
  if (stdin.length > MAX_INPUT_CHARS) return { outcome: "invalid-input", stdout: "", stderr: "", message: `The program input is too long (more than ${MAX_INPUT_CHARS.toLocaleString()} characters).`, durationMs: 0 };
  if (language === "javascript") return runJavaScript(code, stdin);
  return runOnBackend(language, code, stdin);
}
