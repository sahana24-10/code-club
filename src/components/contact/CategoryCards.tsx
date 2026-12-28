import type { CSSProperties } from "react";
import { Lightbulb, MessageCircle, Users, Wrench } from "lucide-react";
import { CREATOR } from "../../data/creator";
import type { ContactSubject } from "../../services/types";

const CARDS = [
  { title: "General Enquiries", text: "Questions about CODE CLUB, how it works, or anything else on your mind.", subject: "General Question", icon: MessageCircle, color: "#e99ab1", tint: "#fff0f4", mail: false },
  { title: "Technical Support", text: "Something not working in Code Corner, Visual Lab or Learning Nook? Tell me what happened.", subject: "Technical Support", icon: Wrench, color: "#8fc9e8", tint: "#eef8fd", mail: true },
  { title: "Feedback & Suggestions", text: "Share what you love and what you'd like to see next. Ideas are always welcome.", subject: "Suggestions", icon: Lightbulb, color: "#a9ca94", tint: "#f1f6ed", mail: false },
  { title: "Collaboration", text: "Want to build something together or work with CODE CLUB? Let's chat.", subject: "Collaboration", icon: Users, color: "#e99ab1", tint: "#fff0f4", mail: true },
] as const satisfies readonly { title: string; text: string; subject: ContactSubject; icon: unknown; color: string; tint: string; mail: boolean }[];

/** Four ways to get in touch. Each one pre-selects its subject in the form above. */
export default function CategoryCards({ onPick }: { onPick: (subject: ContactSubject) => void }) {
  return (
    <ul className="pg-categories">
      {CARDS.map(({ title, text, subject, icon: Icon, color, tint, mail }) => (
        <li key={title} className="pg-card pg-category" style={{ "--tone": color, "--tint": tint } as CSSProperties}>
          <span className="pg-icon-tile"><Icon size={26} aria-hidden="true" /></span>
          <h3>{title}</h3>
          <p>{text}</p>
          <div className="pg-category-actions">
            <button type="button" className="pg-link-button strong" onClick={() => onPick(subject)}>
              Write about this
            </button>
            {mail && (
              <a className="pg-link-button" href={CREATOR.mailto}>
                or email me
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
