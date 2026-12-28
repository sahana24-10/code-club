import { supabase } from "../lib/supabase";
import type { Rating, Review, ReviewsResult } from "./types";

/** Public reviews are readable by everyone; feedback and contact tables are never queried here. */
export const REVIEWS_BACKEND_CONNECTED = !!supabase;

export interface ReviewsService {
  connected: boolean;
  list(): Promise<ReviewsResult>;
}

export const reviewsService: ReviewsService = {
  connected: REVIEWS_BACKEND_CONNECTED,
  async list(): Promise<ReviewsResult> {
    if (!supabase) return { status: "unavailable", reviews: [] };

    try {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, name, rating, review_text, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        return {
          status: "error",
          message: "We couldn't load community reviews right now. Please try again.",
          reviews: [],
        };
      }

      const reviews: Review[] = (data ?? []).map((row: { id: string; name: string; rating: number; review_text: string; created_at: string }) => ({
        id: row.id,
        name: row.name,
        rating: row.rating as Rating,
        text: row.review_text,
        createdAt: row.created_at,
      }));

      return { status: "ok", reviews };
    } catch {
      return {
        status: "error",
        message: "We couldn't load community reviews. Please check your connection and try again.",
        reviews: [],
      };
    }
  },
};

/** Sample cards are shown only when a visitor explicitly enables the labelled preview. */
export const SAMPLE_REVIEWS: Review[] = [
  { id: "sample-1", name: "Sample Learner A", rating: 5, text: "Sample text: this is how a five-star review will look.", createdAt: "2026-01-10" },
  { id: "sample-2", name: "Sample Learner B", rating: 4, text: "Sample text: reviews can be a little longer, and the card will grow to fit them nicely.", createdAt: "2026-01-12" },
  { id: "sample-3", name: "Sample Learner C", rating: 5, text: "Sample text: short and sweet." },
];
