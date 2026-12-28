import { supabase } from "../lib/supabase";
import type { FeedbackSubmission, SubmitResult } from "./types";

/** Feedback is stored privately. The database trigger publishes only name, rating and feedback text. */
export const FEEDBACK_BACKEND_CONNECTED = !!supabase;

export interface FeedbackService {
  connected: boolean;
  submit(data: FeedbackSubmission): Promise<SubmitResult>;
}

export const feedbackService: FeedbackService = {
  connected: FEEDBACK_BACKEND_CONNECTED,
  async submit(data: FeedbackSubmission): Promise<SubmitResult> {
    if (!supabase) {
      return { ok: false, reason: "unavailable", message: "Feedback sending isn't configured yet, so nothing was sent." };
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.getSession();
      if (authError) {
        return { ok: false, reason: "network", message: "We couldn't verify your session. Please try again." };
      }

      const { error } = await supabase.from("feedback").insert({
        user_id: authData.session?.user.id ?? null,
        name: data.name,
        email: data.email,
        rating: data.rating,
        likes: data.likes,
        feedback_text: data.feedback,
        suggestions: data.suggestions,
        recommend: data.recommend,
      });

      if (error) {
        return {
          ok: false,
          reason: "rejected",
          message: "Your feedback couldn't be saved. Please check your details and try again.",
        };
      }

      // Do not insert into reviews here: the database trigger publishes the approved public fields.
      return { ok: true };
    } catch {
      return { ok: false, reason: "network", message: "We couldn't send your feedback. Please check your connection and try again." };
    }
  },
};
