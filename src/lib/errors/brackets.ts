import type { LanguageId } from "../execution/types";

// Scans source code and reports bracket problems, ignoring brackets that sit inside
// strings and comments. This is how we find WHICH bracket is missing, instead of guessing.

export interface Spot {
  ch: string;
  line: number;
  col: number;
}
export interface BracketReport {
  /** Openers that never got closed (outermost first). */
  unclosed: Spot[];
  /** Closers with nothing to close. */
  stray: Spot[];
  /** A closer that does not match the opener before it. */
  mismatched: { open: Spot; close: Spot }[];
  /** A string that was never closed on its line. */
  unterminatedString: Spot | null;
}

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set([")", "]", "}"]);

export function analyzeBrackets(code: string, language: LanguageId): BracketReport {
  const report: BracketReport = { unclosed: [], stray: [], mismatched: [], unterminatedString: null };
  const stack: Spot[] = [];
  let line = 1;
  let col = 0;
  const hashComments = language === "python";
  let i = 0;
  const adv = (n = 1) => {
    for (let k = 0; k < n; k++) {
      if (code[i] === "\n") {
        line++;
        col = 0;
      } else col++;
      i++;
    }
  };
  while (i < code.length) {
    const c = code[i];
    const two = code.slice(i, i + 2);
    if (hashComments && c === "#") {
      while (i < code.length && code[i] !== "\n") adv();
      continue;
    }
    if (!hashComments && two === "//") {
      while (i < code.length && code[i] !== "\n") adv();
      continue;
    }
    if (!hashComments && two === "/*") {
      adv(2);
      while (i < code.length && code.slice(i, i + 2) !== "*/") adv();
      adv(2);
      continue;
    }
    if (c === '"' || c === "'" || (c === "`" && language === "javascript")) {
      const triple = language === "python" && code.slice(i, i + 3) === c.repeat(3);
      const start: Spot = { ch: c, line, col: col + 1 };
      if (triple) {
        adv(3);
        while (i < code.length && code.slice(i, i + 3) !== c.repeat(3)) adv();
        adv(3);
        continue;
      }
      adv();
      let closed = false;
      while (i < code.length) {
        if (code[i] === "\\") {
          adv(2);
          continue;
        }
        if (code[i] === c) {
          adv();
          closed = true;
          break;
        }
        if (code[i] === "\n" && c !== "`") break;
        adv();
      }
      if (!closed && !report.unterminatedString) report.unterminatedString = start;
      continue;
    }
    if (PAIRS[c]) stack.push({ ch: c, line, col: col + 1 });
    else if (CLOSERS.has(c)) {
      const top = stack[stack.length - 1];
      if (!top) report.stray.push({ ch: c, line, col: col + 1 });
      else if (PAIRS[top.ch] === c) stack.pop();
      else {
        report.mismatched.push({ open: top, close: { ch: c, line, col: col + 1 } });
        stack.pop();
      }
    }
    adv();
  }
  report.unclosed = stack;
  return report;
}

export const lineOf = (code: string, line: number | null): string | null => {
  if (!line || line < 1) return null;
  const l = code.split("\n")[line - 1];
  return l === undefined ? null : l.replace(/\s+$/, "");
};

/** Adds the missing closer to a line, before a trailing semicolon or colon/brace when needed. */
export function closeLine(text: string, closer: string, language: LanguageId): string {
  const t = text.replace(/\s+$/, "");
  if (language === "python") return t.endsWith(":") ? t.slice(0, -1) + closer + ":" : t + closer;
  if (t.endsWith(";")) return t.slice(0, -1) + closer + ";";
  if (t.endsWith("{")) return t.slice(0, -1).trimEnd() + closer + " {";
  return t + closer + (/^\s*(console|printf|cout|print|return)/.test(t) || /\)\s*$/.test(t) || /["'\w]\s*$/.test(t) ? ";" : "");
}
