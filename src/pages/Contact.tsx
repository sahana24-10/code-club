import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import CharacterTrio, { type Pose } from "../components/common/CharacterTrio";
import Doodle from "../components/common/Doodles";
import FAQAccordion from "../components/common/FAQAccordion";
import { FAQS } from "../data/faqs";
import FloatingDoodles from "../components/common/FloatingDoodles";
import Reveal from "../components/common/Reveal";
import SectionHeading from "../components/common/SectionHeading";
import CategoryCards from "../components/contact/CategoryCards";
import ContactForm, { type SubjectPreset } from "../components/contact/ContactForm";
import CreatorCard from "../components/contact/CreatorCard";
import { scrollToId } from "../lib/scroll";
import type { ContactSubject } from "../services/types";

const POSES: Pose[] = [
  { id: "blossom", rest: "happy", hover: "celebrating" },
  { id: "bubbles", rest: "excited", hover: "celebrating" },
  { id: "buttercup", rest: "surprised", hover: "celebrating" },
];

export default function Contact() {
  const [preset, setPreset] = useState<SubjectPreset | null>(null);

  const pick = (subject: ContactSubject) => {
    setPreset({ subject, id: Date.now() });
    scrollToId("contact-form");
    // Put the cursor in the message box once the page has scrolled there.
    window.setTimeout(() => document.getElementById("ct-message")?.focus({ preventScroll: true }), 500);
  };

  return (
    <main id="main" tabIndex={-1} className="pg pg-contact">
      {/* 1. HERO */}
      <section className="pg-section pg-hero tint-blue" aria-labelledby="contact-title">
        <FloatingDoodles items={[
          { name: "bubble", color: "#8fc9e8", top: "12%", left: "5%", size: 36 },
          { name: "star", color: "#e99ab1", top: "74%", left: "8%", size: 26 },
          { name: "bolt", color: "#a9ca94", top: "14%", right: "6%", size: 32 },
          { name: "sparkle", color: "#8fc9e8", top: "80%", right: "6%", size: 26 },
        ]} />
        <div className="pg-wrap pg-hero-grid">
          <div className="pg-hero-copy">
            <span className="pg-eyebrow">CONTACT</span>
            <h1 id="contact-title">
              Let's <span className="pg-mark green">Talk!</span>
            </h1>
            <p className="pg-body">Have a question, suggestion, or just want to say hello? I'd love to hear from you!</p>
          </div>
          <CharacterTrio poses={POSES} size="md" speech={{ blossom: "Need some help?", bubbles: "Have an idea?", buttercup: "I'm listening!" }} label="Blossom, Bubbles and Buttercup ready to listen" />
        </div>
      </section>

      {/* 2. CONTACT FORM */}
      <section id="contact-form" className="pg-section tint-cream" aria-labelledby="form-title" tabIndex={-1}>
        <div className="pg-wrap narrow">
          <Reveal>
            <SectionHeading eyebrow="SAY HELLO" title="Drop Me a Message" id="form-title">
              Fields marked * are needed.
            </SectionHeading>
          </Reveal>
          <ContactForm preset={preset} />
        </div>
      </section>

      {/* 3. CREATOR */}
      <section className="pg-section tint-pink" aria-labelledby="creator-title">
        <div className="pg-wrap narrow">
          <Reveal>
            <SectionHeading eyebrow="THE PERSON BEHIND IT" title="A Little About the Creator" id="creator-title" />
            <CreatorCard />
          </Reveal>
        </div>
      </section>

      {/* 4. CATEGORIES */}
      <section className="pg-section tint-cream" aria-labelledby="help-title">
        <div className="pg-wrap">
          <Reveal>
            <SectionHeading eyebrow="GET IN TOUCH" title="How Can I Help?" id="help-title">
              Pick a topic and I'll pre-fill the form for you.
            </SectionHeading>
          </Reveal>
          <CategoryCards onPick={pick} />
        </div>
      </section>

      {/* 5. FAQ */}
      <section className="pg-section tint-green" aria-labelledby="faq-title">
        <div className="pg-wrap narrow">
          <Reveal>
            <SectionHeading eyebrow="FAQ" title="Quick Questions?" id="faq-title" />
          </Reveal>
          <FAQAccordion items={FAQS} />
        </div>
      </section>

      {/* 6. FINAL CTA */}
      <section className="pg-section tint-cream" aria-labelledby="contact-cta-title">
        <div className="pg-wrap">
          <Reveal>
            <div className="pg-cta blue">
              <span className="pg-cta-doodle a" aria-hidden="true"><Doodle name="bolt" color="#a9ca94" size={38} /></span>
              <span className="pg-cta-doodle b" aria-hidden="true"><Doodle name="star" color="#fff" size={30} /></span>
              <span className="pg-cta-doodle c" aria-hidden="true"><Doodle name="heart" color="#e99ab1" size={36} /></span>
              <h2 id="contact-cta-title">Keep Learning. Keep Exploring. Keep Coding!</h2>
              <p>Thank you for being part of the Code Club journey!</p>
              <Link className="button dark pg-big" to="/">
                EXPLORE CODE CLUB <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
