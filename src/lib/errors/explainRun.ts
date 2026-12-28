import type { LanguageId, RunResult } from "../execution/types";
import { explainError, type Explanation } from "./explain";

/** Finds the line and column of a JavaScript syntax error with a real parser (loaded only when needed). */
async function jsSyntaxLocation(code: string): Promise<{ line: number; column: number; message: string } | null> {
  try {
    const { parse } = await import("acorn");
    parse(code, { ecmaVersion: 2022, locations: true, sourceType: "script" });
    return null;
  } catch (e) {
    const err = e as { loc?: { line: number; column: number }; message?: string };
    return err.loc ? { line: err.loc.line, column: err.loc.column + 1, message: err.message ?? "" } : null;
  }
}

const GENERIC: Partial<Record<RunResult["outcome"], Omit<Explanation, "technical" | "type" | "line" | "column" | "snippet" | "example" | "confident">>> = {
  timeout: {
    what: "Your program ran for too long, so it was stopped.",
    why: "Most often there is a loop that never ends: its condition never becomes false, or the thing that should change inside the loop does not change. Very large amounts of work can cause it too.",
    fix: "Look at each while / for loop. Make sure something inside it changes so the condition eventually becomes false, and check that every recursive function has a base case.",
  },
  "memory-limit": {
    what: "Your program tried to use more memory than is allowed.",
    why: "This usually happens when a list or array keeps growing forever, a recursive function never stops, or a very big array is created.",
    fix: "Check loops that keep adding items, make sure recursion has a base case, and avoid creating huge arrays.",
  },
};

/**
 * Builds the beginner-friendly explanation for a finished run (or null when there is nothing to explain).
 * The raw technical messages are never replaced: this only adds an explanation under them.
 */
export async function explainRun(language: LanguageId, code: string, result: RunResult): Promise<Explanation | null> {
  const { outcome } = result;
  if (outcome === "timeout" || outcome === "memory-limit") {
    const g = GENERIC[outcome]!;
    return { ...g, type: outcome === "timeout" ? "Time limit exceeded" : "Memory limit exceeded", line: null, column: null, snippet: null, example: null, technical: result.message ?? "", confident: true };
  }
  if (outcome !== "compile-error" && outcome !== "runtime-error") return null;

  // What the language itself reported, exactly as received:
  let technical: string;
  technical = [result.compileOutput, result.stderr, result.message].filter(Boolean).join("\n");
  if (!technical.trim()) technical = result.message ?? "The program ended with an error.";

  let hint: { line?: number | null; column?: number | null } = {};
  if (language === "javascript" && outcome === "compile-error") {
    const loc = await jsSyntaxLocation(code);
    if (loc) {
      hint = { line: loc.line, column: loc.column };
      // The parser's message is often more precise than the browser's, so give both to the explainer.
      technical = `${technical}\n${/^SyntaxError/.test(technical) ? "" : "SyntaxError: "}${loc.message}`.trim();
    }
  }
  const x = explainError(language, technical, code, hint);
  // Show the language's own first message as the technical text.
  return { ...x, technical: result.compileOutput || result.stderr || technical };
}
