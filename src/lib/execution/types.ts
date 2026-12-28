// Shared types for running student code.

export type LanguageId = "python" | "c" | "cpp" | "javascript";

export type RunOutcome =
  | "success" // the program finished normally
  | "compile-error" // the code could not be understood / compiled
  | "runtime-error" // the program crashed while running
  | "timeout" // time limit exceeded
  | "memory-limit" // memory limit exceeded
  | "invalid-input" // code or input was rejected (empty, too long, ...)
  | "auth-required" // Python/C/C++ need a signed-in student
  | "rate-limited" // too many runs in a short time
  | "unavailable" // the code-running service is not set up or is down
  | "service-error" // the service failed while handling the request
  | "network-error"; // the browser could not reach the service

export interface RunResult {
  outcome: RunOutcome;
  stdout: string;
  stderr: string;
  /** Compiler messages (C / C++, and JavaScript syntax errors). */
  compileOutput?: string;
  /** A sentence about what happened (service problems, limits). */
  message?: string;
  durationMs: number;
  memoryKb?: number | null;
  exitCode?: number | null;
}
