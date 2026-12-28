// Everything that talks to Judge0. Plain TypeScript (no Deno-only APIs) so it can be unit-tested.

export type RunLanguage = "python" | "c" | "cpp";

export interface Judge0Config {
  /** Base URL of the Judge0 instance, e.g. https://my-judge0.example.com (no trailing slash). */
  url: string;
  /** For Judge0 Cloud / self-hosted instances that use X-Auth-Token. */
  authToken?: string;
  /** For the RapidAPI-hosted Judge0. */
  rapidApiKey?: string;
  rapidApiHost?: string;
  cpuTimeLimitSec: number;
  wallTimeLimitSec: number;
  memoryLimitKb: number;
  /** How long we wait for a result before giving up. */
  pollTimeoutMs: number;
  fetchImpl?: typeof fetch;
}

export type Outcome =
  | "success"
  | "compile-error"
  | "runtime-error"
  | "timeout"
  | "memory-limit"
  | "service-error"
  | "unavailable";

export interface ExecutionResult {
  outcome: Outcome;
  stdout: string;
  stderr: string;
  compileOutput: string;
  message: string;
  statusId: number;
  statusText: string;
  timeSec: number | null;
  memoryKb: number | null;
  exitCode: number | null;
}

export class JudgeError extends Error {
  constructor(public outcome: "service-error" | "unavailable", message: string) {
    super(message);
  }
}

// ----------------------------------------------------------------- helpers
export function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function fromBase64(b64: string | null | undefined): string {
  if (!b64) return "";
  try {
    const bin = atob(b64.replace(/\s+/g, ""));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return "";
  }
}

function headers(cfg: Judge0Config): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (cfg.authToken) h["X-Auth-Token"] = cfg.authToken;
  if (cfg.rapidApiKey) h["X-RapidAPI-Key"] = cfg.rapidApiKey;
  if (cfg.rapidApiHost) h["X-RapidAPI-Host"] = cfg.rapidApiHost;
  return h;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call(cfg: Judge0Config, path: string, init: RequestInit = {}): Promise<Response> {
  const f = cfg.fetchImpl ?? fetch;
  try {
    return await f(cfg.url + path, { ...init, headers: { ...headers(cfg), ...(init.headers as Record<string, string> | undefined) } });
  } catch {
    throw new JudgeError("unavailable", "The code-running service could not be reached.");
  }
}

// ------------------------------------------------------------- language ids
interface LanguageEntry {
  id: number;
  name: string;
}

const versionOf = (name: string): number[] => (/(\d+(?:\.\d+)*)/.exec(name)?.[1] ?? "0").split(".").map(Number);
const newer = (a: string, b: string) => {
  const x = versionOf(a), y = versionOf(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
};

/** Picks the newest matching entry from the instance's own /languages list. */
export function pickLanguageIds(list: LanguageEntry[]): Partial<Record<RunLanguage, number>> {
  const rules: Record<RunLanguage, RegExp> = {
    python: /^Python \(3\./, // never Python 2
    c: /^C \(GCC/, // not Clang, not C#
    cpp: /^C\+\+ \(GCC/,
  };
  const out: Partial<Record<RunLanguage, number>> = {};
  for (const lang of Object.keys(rules) as RunLanguage[]) {
    let best: LanguageEntry | undefined;
    for (const entry of list) if (rules[lang].test(entry.name) && (!best || newer(entry.name, best.name))) best = entry;
    if (best) out[lang] = best.id;
  }
  return out;
}

const cache = new Map<string, { at: number; ids: Partial<Record<RunLanguage, number>> }>();
const CACHE_MS = 6 * 60 * 60 * 1000;

export async function resolveLanguageId(cfg: Judge0Config, language: RunLanguage, now = Date.now()): Promise<number> {
  const hit = cache.get(cfg.url);
  if (hit && now - hit.at < CACHE_MS && hit.ids[language]) return hit.ids[language] as number;
  const res = await call(cfg, "/languages");
  if (!res.ok) throw new JudgeError("unavailable", `The code-running service refused the language list (status ${res.status}).`);
  const list = (await res.json()) as LanguageEntry[];
  if (!Array.isArray(list)) throw new JudgeError("unavailable", "The code-running service sent an unexpected language list.");
  const ids = pickLanguageIds(list);
  cache.set(cfg.url, { at: now, ids });
  const id = ids[language];
  if (!id) throw new JudgeError("unavailable", `This code-running service does not offer ${language === "cpp" ? "C++" : language === "c" ? "C" : "Python"}.`);
  return id;
}
export const clearLanguageCache = () => cache.clear();

// ------------------------------------------------------------------ running
interface RawSubmission {
  status?: { id: number; description: string };
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | number | null;
  memory?: number | null;
  exit_code?: number | null;
}

export async function runOnJudge0(cfg: Judge0Config, language: RunLanguage, code: string, stdin: string): Promise<ExecutionResult> {
  const languageId = await resolveLanguageId(cfg, language);
  const submit = await call(cfg, "/submissions?base64_encoded=true&wait=false", {
    method: "POST",
    body: JSON.stringify({
      language_id: languageId,
      source_code: toBase64(code),
      stdin: stdin ? toBase64(stdin) : undefined,
      cpu_time_limit: cfg.cpuTimeLimitSec,
      wall_time_limit: cfg.wallTimeLimitSec,
      memory_limit: cfg.memoryLimitKb,
      max_file_size: 1024,
      number_of_runs: 1,
    }),
  });
  if (submit.status === 429) throw new JudgeError("service-error", "The code-running service is busy right now. Please try again in a moment.");
  if (!submit.ok) throw new JudgeError("service-error", `The code-running service rejected the submission (status ${submit.status}).`);
  const { token } = (await submit.json()) as { token?: string };
  if (!token) throw new JudgeError("service-error", "The code-running service did not return a submission token.");

  const deadline = Date.now() + cfg.pollTimeoutMs;
  let delay = 400;
  for (;;) {
    await sleep(delay);
    delay = Math.min(delay * 1.5, 1500);
    const res = await call(cfg, `/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=status,stdout,stderr,compile_output,message,time,memory,exit_code`);
    if (res.status === 429) throw new JudgeError("service-error", "The code-running service is busy right now. Please try again in a moment.");
    if (!res.ok) throw new JudgeError("service-error", `The code-running service could not report the result (status ${res.status}).`);
    const raw = (await res.json()) as RawSubmission;
    const id = raw.status?.id ?? 0;
    if (id > 2) return mapResult(raw, cfg);
    if (Date.now() > deadline) throw new JudgeError("service-error", "The code-running service took too long to answer. Please try again.");
  }
}

/** Turns Judge0's status codes into the outcomes the website understands. */
export function mapResult(raw: RawSubmission, cfg: Pick<Judge0Config, "memoryLimitKb">): ExecutionResult {
  const statusId = raw.status?.id ?? 0;
  const statusText = raw.status?.description ?? "Unknown";
  const stdout = fromBase64(raw.stdout);
  const stderr = fromBase64(raw.stderr);
  const compileOutput = fromBase64(raw.compile_output);
  const message = fromBase64(raw.message);
  const timeSec = raw.time === null || raw.time === undefined ? null : Number(raw.time);
  const memoryKb = raw.memory ?? null;
  const base = { stdout, stderr, compileOutput, message, statusId, statusText, timeSec, memoryKb, exitCode: raw.exit_code ?? null };

  const memoryHit =
    /MemoryError|bad_alloc|Cannot allocate memory|out of memory/i.test(stderr + message) ||
    (memoryKb !== null && memoryKb >= cfg.memoryLimitKb * 0.97 && statusId >= 7 && statusId <= 12);

  switch (statusId) {
    case 3:
    case 4: // "Wrong Answer" only appears when an expected output is supplied; we never supply one
      return { ...base, outcome: "success" };
    case 5:
      return { ...base, outcome: "timeout" };
    case 6:
      return { ...base, outcome: "compile-error" };
    case 7: case 8: case 9: case 10: case 11: case 12:
      return { ...base, outcome: memoryHit ? "memory-limit" : "runtime-error" };
    case 13:
      return { ...base, outcome: "service-error", message: "The code-running service had an internal problem. Please try again." };
    case 14:
      return { ...base, outcome: "service-error", message: "The code-running service could not start the program (exec format error)." };
    default:
      return { ...base, outcome: "service-error", message: `The code-running service returned an unexpected status (${statusText}).` };
  }
}
