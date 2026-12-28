// Supabase Edge Function: run-code
// Browser -> this function -> Judge0 -> this function -> browser.
// Secrets (JUDGE0_*) live in Supabase Edge Function secrets and never reach the browser.
//
// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handleRequest, type Env } from "./handler.ts";

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (req: Request) => Response | Promise<Response>): void };

const names: (keyof Env)[] = ["JUDGE0_URL", "JUDGE0_AUTH_TOKEN", "JUDGE0_RAPIDAPI_KEY", "JUDGE0_RAPIDAPI_HOST", "ALLOWED_ORIGINS", "RATE_LIMIT_PER_MINUTE", "RATE_LIMIT_PER_HOUR", "CPU_TIME_LIMIT_SEC", "MEMORY_LIMIT_KB"];
const env: Env = Object.fromEntries(names.map((n) => [n, Deno.env.get(n)])) as Env;

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

async function getUserId(authorization: string): Promise<string | null> {
  const token = authorization.replace(/^Bearer\s+/i, "");
  const client = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}

Deno.serve((req) => handleRequest(req, { env, getUserId }));
