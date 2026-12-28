import { JudgeError, runOnJudge0, type Judge0Config } from "./judge0.ts";
import { RateLimiter } from "./rateLimit.ts";
import { MAX_BODY_BYTES, validateRequest } from "./validate.ts";

export interface Env {
  JUDGE0_URL?: string;
  JUDGE0_AUTH_TOKEN?: string;
  JUDGE0_RAPIDAPI_KEY?: string;
  JUDGE0_RAPIDAPI_HOST?: string;
  ALLOWED_ORIGINS?: string;
  RATE_LIMIT_PER_MINUTE?: string;
  RATE_LIMIT_PER_HOUR?: string;
  CPU_TIME_LIMIT_SEC?: string;
  MEMORY_LIMIT_KB?: string;
}

export interface Deps {
  env: Env;
  /** Returns the signed-in student's id for this Authorization header, or null. */
  getUserId: (authorization: string) => Promise<string | null>;
  limiter?: RateLimiter;
  fetchImpl?: typeof fetch;
}

const num = (v: string | undefined, dflt: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : dflt;
};

const defaultLimiters = new Map<string, RateLimiter>();
function limiterFor(env: Env): RateLimiter {
  const perMin = num(env.RATE_LIMIT_PER_MINUTE, 20, 1, 600);
  const perHour = num(env.RATE_LIMIT_PER_HOUR, 300, 1, 10000);
  const key = `${perMin}/${perHour}`;
  let l = defaultLimiters.get(key);
  if (!l) defaultLimiters.set(key, (l = new RateLimiter([{ windowMs: 60_000, max: perMin }, { windowMs: 3_600_000, max: perHour }])));
  return l;
}

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get("Origin") ?? "";
  const allow = allowed.length === 0 ? "*" : allowed.includes(origin) ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

const json = (req: Request, env: Env, status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(req, env), "Content-Type": "application/json", "Cache-Control": "no-store", ...extra } });

const fail = (req: Request, env: Env, status: number, outcome: string, message: string, extra: Record<string, string> = {}) =>
  json(req, env, status, { ok: false, outcome, message }, extra);

/** The whole request pipeline. Contains no secrets in responses and never logs source code. */
export async function handleRequest(req: Request, deps: Deps): Promise<Response> {
  const { env } = deps;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req, env) });
  if (req.method !== "POST") return fail(req, env, 405, "invalid-input", "Use POST.");

  // 1. Who is asking? Only signed-in students may run server-side code.
  const auth = req.headers.get("Authorization") ?? "";
  if (!/^Bearer\s+\S+/.test(auth)) return fail(req, env, 401, "auth-required", "Please sign in to run Python, C or C++ code.");
  let userId: string | null = null;
  try {
    userId = await deps.getUserId(auth);
  } catch {
    return fail(req, env, 503, "unavailable", "Sign-in could not be checked right now. Please try again.");
  }
  if (!userId) return fail(req, env, 401, "auth-required", "Your session has expired. Please sign in again.");

  // 2. Is the service configured?
  const url = (env.JUDGE0_URL ?? "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//.test(url)) return fail(req, env, 503, "unavailable", "The code-running service has not been set up yet.");

  // 3. Slow down abuse.
  const wait = (deps.limiter ?? limiterFor(env)).check(userId);
  if (wait > 0) return fail(req, env, 429, "rate-limited", `You are running code very quickly. Please wait ${wait} second${wait === 1 ? "" : "s"} and try again.`, { "Retry-After": String(wait) });

  // 4. Read and validate the body (size limited).
  const declared = Number(req.headers.get("Content-Length") ?? "0");
  if (declared > MAX_BODY_BYTES) return fail(req, env, 413, "invalid-input", "The request is too large.");
  let text: string;
  try {
    text = await req.text();
  } catch {
    return fail(req, env, 400, "invalid-input", "The request could not be read.");
  }
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return fail(req, env, 413, "invalid-input", "The request is too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(req, env, 400, "invalid-input", "The request must be valid JSON.");
  }
  const v = validateRequest(body);
  if (!v.ok) return fail(req, env, 400, "invalid-input", v.message);

  // 5. Run it on Judge0 with fixed limits (students cannot change them).
  const cfg: Judge0Config = {
    url,
    authToken: env.JUDGE0_AUTH_TOKEN || undefined,
    rapidApiKey: env.JUDGE0_RAPIDAPI_KEY || undefined,
    rapidApiHost: env.JUDGE0_RAPIDAPI_HOST || undefined,
    cpuTimeLimitSec: num(env.CPU_TIME_LIMIT_SEC, 3, 1, 10),
    wallTimeLimitSec: num(env.CPU_TIME_LIMIT_SEC, 3, 1, 10) * 3,
    memoryLimitKb: num(env.MEMORY_LIMIT_KB, 128000, 16000, 512000),
    pollTimeoutMs: 25_000,
    fetchImpl: deps.fetchImpl,
  };
  const started = Date.now();
  try {
    const r = await runOnJudge0(cfg, v.value.language, v.value.code, v.value.stdin);
    // Metadata only: never the source code or the program's output.
    console.log(JSON.stringify({ evt: "run", user: userId.slice(0, 8), lang: v.value.language, codeChars: v.value.code.length, outcome: r.outcome, ms: Date.now() - started }));
    return json(req, env, 200, { ok: true, ...r });
  } catch (e) {
    const err = e instanceof JudgeError ? e : new JudgeError("service-error", "Something went wrong while running your code.");
    console.log(JSON.stringify({ evt: "run-failed", user: userId.slice(0, 8), lang: v.value.language, outcome: err.outcome, ms: Date.now() - started }));
    return fail(req, env, err.outcome === "unavailable" ? 503 : 502, err.outcome, err.message);
  }
}
