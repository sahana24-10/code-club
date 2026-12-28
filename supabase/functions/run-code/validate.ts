import type { RunLanguage } from "./judge0.ts";

export const MAX_CODE_CHARS = 20_000;
export const MAX_STDIN_CHARS = 5_000;
export const MAX_BODY_BYTES = 64 * 1024;
const LANGUAGES: RunLanguage[] = ["python", "c", "cpp"];

export interface RunRequest {
  language: RunLanguage;
  code: string;
  stdin: string;
}
export type Validation = { ok: true; value: RunRequest } | { ok: false; message: string };

/** Checks the request body. Only whitelisted languages and size-limited text get through. */
export function validateRequest(body: unknown): Validation {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, message: "The request must be a JSON object." };
  const b = body as Record<string, unknown>;
  const extra = Object.keys(b).filter((k) => !["language", "code", "stdin"].includes(k));
  if (extra.length) return { ok: false, message: `Unexpected field: ${extra[0]}.` };
  if (typeof b.language !== "string" || !LANGUAGES.includes(b.language as RunLanguage)) return { ok: false, message: "Language must be python, c or cpp." };
  if (typeof b.code !== "string" || b.code.trim() === "") return { ok: false, message: "There is no code to run." };
  if (b.code.length > MAX_CODE_CHARS) return { ok: false, message: `The code is too long (more than ${MAX_CODE_CHARS.toLocaleString("en")} characters).` };
  if (b.code.includes("\u0000")) return { ok: false, message: "The code contains an invalid character." };
  const stdin = b.stdin === undefined || b.stdin === null ? "" : b.stdin;
  if (typeof stdin !== "string") return { ok: false, message: "Program input must be text." };
  if (stdin.length > MAX_STDIN_CHARS) return { ok: false, message: `The program input is too long (more than ${MAX_STDIN_CHARS.toLocaleString("en")} characters).` };
  if (stdin.includes("\u0000")) return { ok: false, message: "The program input contains an invalid character." };
  return { ok: true, value: { language: b.language as RunLanguage, code: b.code, stdin } };
}
