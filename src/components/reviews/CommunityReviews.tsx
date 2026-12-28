import { useCallback, useEffect, useState } from "react";
import { Info } from "lucide-react";
import { reviewsService as defaultService, SAMPLE_REVIEWS, type ReviewsService } from "../../services/reviewsService";
import type { ReviewsResult } from "../../services/types";
import Doodle from "../common/Doodles";
import ReviewCard from "./ReviewCard";

export type CommunityState = ReviewsResult | "loading";

/** What the page is showing, decided from the data (kept separate so it is easy to test). */
export function communityView(state: CommunityState, sample: boolean): "loading" | "error" | "reviews" | "empty" | "sample" {
  if (state === "loading") return "loading";
  if (state.status === "error") return "error";
  if (state.status === "ok" && state.reviews.length > 0) return "reviews";
  return sample ? "sample" : "empty";
}

/** The visual part: shows genuine reviews, a friendly empty state, or (only on request) a labelled sample preview. */
export function CommunityView({ state, sample, onToggleSample, onShare, onRetry }: { state: CommunityState; sample: boolean; onToggleSample: () => void; onShare: () => void; onRetry: () => void }) {
  const view = communityView(state, sample);
  const real = state !== "loading" && state.status === "ok" ? state.reviews : [];
  return (
    <div className="pg-community" aria-live="polite">
      {view === "loading" && <p className="pg-muted center">Loading reviews…</p>}

      {view === "error" && (
        <div className="pg-empty">
          <p>{state !== "loading" && state.status === "error" ? state.message : "We couldn't load the reviews right now."}</p>
          <button type="button" className="button dark" onClick={onRetry}>TRY AGAIN</button>
        </div>
      )}

      {view === "reviews" && (
        <div className="pg-review-grid">
          {real.map((r, i) => (
            <ReviewCard key={r.id} review={r} index={i} />
          ))}
        </div>
      )}

      {view === "empty" && (
        <div className="pg-empty">
          <span className="pg-empty-doodles" aria-hidden="true">
            <Doodle name="heart" color="#e99ab1" size={30} />
            <Doodle name="star" color="#a9ca94" size={38} />
            <Doodle name="bubble" color="#8fc9e8" size={30} />
          </span>
          <h3>You're the first to share your Code Club story!</h3>
          <p>No reviews have been shared yet. Tell us how it went and start the conversation.</p>
          <button type="button" className="button dark" onClick={onShare}>SHARE MY STORY</button>
        </div>
      )}

      {view === "sample" && (
        <>
          <p className="pg-sample-banner" role="note">
            <Info size={18} aria-hidden="true" /> <strong>SAMPLE PREVIEW.</strong> These cards are made-up examples that show how reviews will look. They are not real reviews.
          </p>
          <div className="pg-review-grid">
            {SAMPLE_REVIEWS.map((r, i) => (
              <ReviewCard key={r.id} review={r} index={i} sample />
            ))}
          </div>
        </>
      )}

      {(view === "empty" || view === "sample") && (
        <button type="button" className="pg-link-button" aria-pressed={sample} onClick={onToggleSample}>
          {sample ? "Hide the sample preview" : "Preview the card design with sample reviews"}
        </button>
      )}
    </div>
  );
}

/** Loads reviews from the reviews service (none exist yet, so today this shows the empty state). */
export default function CommunityReviews({ service = defaultService, onShare }: { service?: ReviewsService; onShare: () => void }) {
  const [state, setState] = useState<CommunityState>("loading");
  const [sample, setSample] = useState(false);

  const load = useCallback(() => {
    setState("loading");
    service
      .list()
      .then(setState)
      .catch(() => setState({ status: "error", message: "We couldn't load the reviews right now.", reviews: [] }));
  }, [service]);

  useEffect(load, [load]);

  return <CommunityView state={state} sample={sample} onToggleSample={() => setSample((s) => !s)} onShare={onShare} onRetry={load} />;
}
