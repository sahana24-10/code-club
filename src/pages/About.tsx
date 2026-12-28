import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import CharacterTrio, { type Pose } from "../components/common/CharacterTrio";
import Doodle from "../components/common/Doodles";
import FloatingDoodles from "../components/common/FloatingDoodles";
import Reveal from "../components/common/Reveal";
import SectionHeading from "../components/common/SectionHeading";
import SpeechBubble from "../components/common/SpeechBubble";
import { CompanionCards, DifferenceCards, MissionCards, SpaceCards } from "../components/about/AboutSections";
import { artFor } from "../data/companions";
import { scrollToId } from "../lib/scroll";

const HERO_POSES: Pose[] = [
  { id: "blossom", rest: "idle", hover: "celebrating" },
  { id: "bubbles", rest: "idle", hover: "excited" },
  { id: "buttercup", rest: "idle", hover: "celebrating" },
];

export default function About() {
  return (
    <main id="main" tabIndex={-1} className="pg pg-about">
      {/* 1. HERO */}
      <section className="pg-section pg-hero tint-cream" aria-labelledby="about-title">
        <FloatingDoodles items={[
          { name: "star", color: "#a9ca94", top: "9%", left: "4%", size: 30 },
          { name: "heart", color: "#e99ab1", top: "70%", left: "7%", size: 26 },
          { name: "bubble", color: "#8fc9e8", top: "12%", right: "6%", size: 34 },
          { name: "sparkle", color: "#e99ab1", top: "78%", right: "9%", size: 24 },
        ]} />
        <div className="pg-wrap pg-hero-grid">
          <div className="pg-hero-copy">
            <span className="pg-eyebrow">ABOUT CODE CLUB</span>
            <h1 id="about-title">
              Meet Your New Favourite <span className="pg-mark pink">Coding Playground!</span>
            </h1>
            <p className="pg-lead">Stop memorising code. Start understanding how it works!</p>
            <p className="pg-body">Code Club makes learning programming fun, visual, and interactive through hands-on coding, step-by-step visualisation, and structured learning.</p>
            <div className="pg-actions">
              <button type="button" className="button dark pg-big" onClick={() => scrollToId("spaces", true)}>
                Explore Our Spaces <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <CharacterTrio poses={HERO_POSES} label="Blossom, Bubbles and Buttercup, your coding companions" />
        </div>
      </section>

      {/* 2. OUR STORY */}
      <section className="pg-section tint-pink" aria-labelledby="story-title">
        <div className="pg-wrap pg-split">
          <Reveal className="pg-split-text">
            <SectionHeading eyebrow="OUR STORY" title="Why We Created Code Club" id="story-title" align="left" />
            <p className="pg-body">Learning programming can feel difficult when students only read theory, memorise syntax, and solve problems without understanding what happens behind the scenes.</p>
            <p className="pg-body">CODE CLUB was created to make programming easier to understand through visualisation, hands-on coding, and structured learning.</p>
          </Reveal>
          <Reveal delay={0.1} className="pg-split-art">
            <div className="pg-story-stage">
              <span className="pg-story-ring" aria-hidden="true" />
              <SpeechBubble className="story-bubble" tail="left">Understanding code should be more fun than memorising it!</SpeechBubble>
              <img src={artFor("blossom", "thinking")} alt="Blossom thinking about a coding problem" draggable={false} />
              <span className="pg-story-doodle a" aria-hidden="true"><Doodle name="heart" color="#e99ab1" size={30} /></span>
              <span className="pg-story-doodle b" aria-hidden="true"><Doodle name="sparkle" color="#8fc9e8" size={26} /></span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. MISSION */}
      <section className="pg-section tint-cream" aria-labelledby="mission-title">
        <div className="pg-wrap">
          <Reveal>
            <SectionHeading eyebrow="WHAT WE BELIEVE" title="Our Mission" id="mission-title">
              To make programming accessible, engaging, and understandable through interactive learning experiences.
            </SectionHeading>
          </Reveal>
          <MissionCards />
        </div>
      </section>

      {/* 4. MEET THE GIRLS */}
      <section className="pg-section tint-blue" aria-labelledby="girls-title">
        <FloatingDoodles items={[
          { name: "bow", color: "#e99ab1", top: "8%", left: "5%", size: 32 },
          { name: "bolt", color: "#a9ca94", top: "10%", right: "6%", size: 30 },
        ]} />
        <div className="pg-wrap">
          <Reveal>
            <SectionHeading eyebrow="MEET THE GIRLS" title="Your Coding Companions" id="girls-title">
              Three friends, three superpowers. Move your pointer over a card to say hi!
            </SectionHeading>
          </Reveal>
          <CompanionCards />
        </div>
      </section>

      {/* 5. THE THREE SPACES */}
      <section id="spaces" className="pg-section tint-cream" aria-labelledby="spaces-title" tabIndex={-1}>
        <div className="pg-wrap">
          <Reveal>
            <SectionHeading eyebrow="EXPLORE" title="Three Spaces. One Coding Adventure." id="spaces-title" />
          </Reveal>
          <SpaceCards />
        </div>
      </section>

      {/* 6. WHAT MAKES US DIFFERENT */}
      <section className="pg-section tint-green" aria-labelledby="different-title">
        <div className="pg-wrap">
          <Reveal>
            <SectionHeading eyebrow="WHY CODE CLUB" title="Not Just Another Coding Website" id="different-title" />
          </Reveal>
          <DifferenceCards />
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="pg-section tint-cream" aria-labelledby="cta-title">
        <div className="pg-wrap">
          <Reveal>
            <div className="pg-cta pink">
              <span className="pg-cta-doodle a" aria-hidden="true"><Doodle name="star" color="#a9ca94" size={38} /></span>
              <span className="pg-cta-doodle b" aria-hidden="true"><Doodle name="heart" color="#fff" size={30} /></span>
              <span className="pg-cta-doodle c" aria-hidden="true"><Doodle name="bubble" color="#8fc9e8" size={36} /></span>
              <h2 id="cta-title">Ready to Make Coding Fun?</h2>
              <p>Your coding adventure starts here. Pick a space, explore something new, and start learning!</p>
              <Link className="button dark pg-big" to="/">
                Let's Get Started! <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
