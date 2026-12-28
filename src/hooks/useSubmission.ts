import { useMemo, useState } from "react";
import { createSubmissionController, type FlowState } from "../lib/submission";

/**
 * Tracks one form submission: idle → submitting → success / unavailable / error.
 * A second click while one is in flight (or after a success) is ignored, so nothing is sent twice.
 */
export function useSubmission() {
  const [state, setState] = useState<FlowState>({ status: "idle" });
  const controller = useMemo(() => createSubmissionController(setState), []);
  return { state, run: controller.run, reset: controller.reset };
}
