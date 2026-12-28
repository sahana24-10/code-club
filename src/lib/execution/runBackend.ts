import { authConfigured, supabase } from "../supabase";
import type { LanguageId, RunOutcome, RunResult } from "./types";

/**
 * Python, C and C++ are run by Judge0, but NEVER directly from the browser:
 *
 *   browser -> Supabase Edge Function "run-code" -> Judge0 -> Edge Function -> browser
 *
 * The Judge0 address and any API keys live in Supabase Edge Function secrets (see PHASE4.md).
 * The browser only sends the student's code and input, together with the student's own
 * sign-in token. There is no URL or key to configure here.
 */
export type RemoteLanguage = Exclude<LanguageId, "javascript">;

const REQUEST_TIMEOUT_MS = 40_000;
const supabaseUrl = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "").trim().replace(/\/+$/, "");
const anonKey = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "").trim();

/** True when the website has Supabase settings, so the secure backend can be reached. */
export const backendConfigured = authConfigured && supabaseUrl !== "";

interface BackendBody {
  ok?: boolean;
  outcome?: string;
  message?: string;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  timeSec?: number | null;
  memoryKb?: number | null;
  exitCode?: number | null;
}

const KNOWN: RunOutcome[] = ["success", "compile-error", "runtime-error", "timeout", "memory-limit", "invalid-input", "auth-required", "rate-limited", "unavailable", "service-error"];

const problem = (outcome: RunOutcome, message: string, started: number): RunResult => ({
  outcome,
  stdout: "",
  stderr: "",
  message,
  durationMs: Math.round(performance.now() - started),
});

export async function runOnBackend(language: RemoteLanguage, code: string, stdin: string): Promise<RunResult> {
  const started = performance.now();
  if (!backendConfigured || !supabase) {
    return problem("unavailable", "The code-running service is not set up in this copy of the website (the Supabase settings are missing).", started);
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return problem("auth-required", "Python, C and C++ run on a secure server, so you need to sign in first. JavaScript works without signing in.", started);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/run-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, apikey: anonKey },
      body: JSON.stringify({ language, code, stdin }),
      signal: controller.signal,
    });
    let body: BackendBody | null = null;
    try {
      body = (await response.json()) as BackendBody;
    } catch {
      body = null;
    }
    if (!body || typeof body.outcome !== "string") {
      if (response.status === 404) return problem("unavailable", "The code-running service is not deployed yet (the run-code function was not found).", started);
      return problem("service-error", `The code-running service sent an unexpected reply (status ${response.status}).`, started);
    }
    const outcome = (KNOWN as string[]).includes(body.outcome) ? (body.outcome as RunOutcome) : "service-error";
    return {
      outcome,
      stdout: body.stdout ?? "",
      stderr: body.stderr ?? "",
      compileOutput: body.compileOutput || undefined,
      message: body.message || undefined,
      durationMs: body.timeSec != null ? Math.round(body.timeSec * 1000) : Math.round(performance.now() - started),
      memoryKb: body.memoryKb ?? null,
      exitCode: body.exitCode ?? null,
    };
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === "AbortError";
    return problem("network-error", aborted ? "The code-running service did not answer in time. Please try again." : "Could not reach the code-running service. Check your internet connection and try again.", started);
  } finally {
    window.clearTimeout(timer);
  }
}
