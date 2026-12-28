import { supabase } from "../lib/supabase";
import type { ContactSubmission, SubmitResult } from "./types";

/** Contact messages are private and can only be inserted through the public client. */
export const CONTACT_BACKEND_CONNECTED = !!supabase;

export interface ContactService {
  connected: boolean;
  submit(data: ContactSubmission): Promise<SubmitResult>;
}

export const contactService: ContactService = {
  connected: CONTACT_BACKEND_CONNECTED,
  async submit(data: ContactSubmission): Promise<SubmitResult> {
    if (!supabase) {
      return { ok: false, reason: "unavailable", message: "Message sending isn't configured yet, so nothing was sent." };
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.getSession();
      if (authError) {
        return { ok: false, reason: "network", message: "We couldn't verify your session. Please try again." };
      }

      const { error } = await supabase.from("contact_messages").insert({
        user_id: authData.session?.user.id ?? null,
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
      });

      if (error) {
        return {
          ok: false,
          reason: "rejected",
          message: "Your message couldn't be saved. Please check your details and try again.",
        };
      }

      return { ok: true };
    } catch {
      return { ok: false, reason: "network", message: "We couldn't send your message. Please check your connection and try again." };
    }
  },
};
