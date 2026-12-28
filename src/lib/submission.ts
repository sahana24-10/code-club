import type { SubmitResult } from "../services/types";

/** What the user should see after trying to send a form. */
export type FlowState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success" }
  | { status: "unavailable"; message: string }
  | { status: "error"; message: string };

/**
 * Runs one submission and turns the service's answer into a FlowState.
 * "success" is returned ONLY when the service really reports ok: true.
 */
export async function runSubmission(submit: () => Promise<SubmitResult>): Promise<FlowState> {
  try {
    const result = await submit();
    if (result.ok === true) return { status: "success" };
    if (result.reason === "unavailable") return { status: "unavailable", message: result.message };
    return { status: "error", message: result.message };
  } catch {
    return { status: "error", message: "Something went wrong while sending. Please try again." };
  }
}

/**
 * Holds the "one submission at a time" rule, independent of React so it can be tested.
 * - While a send is in flight, another click is ignored.
 * - After a real success, further sends are ignored until reset().
 * - After a problem (unavailable / error) the person may try again.
 */
export function createSubmissionController(onChange: (state: FlowState) => void) {
  let busy = false;
  return {
    async run(submit: () => Promise<SubmitResult>): Promise<void> {
      if (busy) return;
      busy = true;
      onChange({ status: "submitting" });
      const next = await runSubmission(submit);
      onChange(next);
      busy = next.status === "success";
    },
    reset(): void {
      busy = false;
      onChange({ status: "idle" });
    },
  };
}
