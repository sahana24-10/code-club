import CharacterTrio, { type Pose } from "../components/common/CharacterTrio";
import FloatingDoodles from "../components/common/FloatingDoodles";
import Reveal from "../components/common/Reveal";
import SectionHeading from "../components/common/SectionHeading";
import CommunityReviews from "../components/reviews/CommunityReviews";
import FeedbackForm from "../components/reviews/FeedbackForm";
import { scrollToId } from "../lib/scroll";

const POSES: Pose[] = [
  { id: "blossom", rest: "happy", hover: "celebrating" },
  { id: "bubbles", rest: "happy", hover: "celebrating" },
  { id: "buttercup", rest: "confident", hover: "celebrating" },
];

export default function Reviews() {
  return (
    <main id="main" tabIndex={-1} className="pg pg-reviews">
      <section className="pg-section pg-hero tint-pink" aria-labelledby="reviews-title">
        <FloatingDoodles items={[
          { name: "heart", color: "#e99ab1", top: "12%", left: "5%", size: 30 },
          { name: "star", color: "#a9ca94", top: "72%", left: "9%", size: 28 },
          { name: "sparkle", color: "#8fc9e8", top: "14%", right: "7%", size: 30 },
          { name: "heart", color: "#8fc9e8", top: "76%", right: "5%", size: 24 },
        ]} />
        <div className="pg-wrap pg-hero-grid">
          <div className="pg-hero-copy">
            <span className="pg-eyebrow">REVIEWS &amp; FEEDBACK</span>
            <h1 id="reviews-title">
              Your Thoughts <span className="pg-mark blue">Make Us Better!</span>
            </h1>
            <p className="pg-body">Have fun learning with Code Club? Tell us what you think! Your feedback helps us make your coding adventure even better.</p>
          </div>
          <CharacterTrio poses={POSES} size="md" label="Blossom, Bubbles and Buttercup, happy to hear from you" />
        </div>
      </section>

      <section id="feedback" className="pg-section tint-cream" aria-label="Share your feedback">
        <div className="pg-wrap">
          <FeedbackForm />
        </div>
      </section>

      <section className="pg-section tint-green" aria-labelledby="love-title">
        <div className="pg-wrap">
          <Reveal>
            <SectionHeading eyebrow="COMMUNITY" title="A Little Love From Our Learners" id="love-title" />
          </Reveal>
          <CommunityReviews onShare={() => scrollToId("rate")} />
        </div>
      </section>
    </main>
  );
}
