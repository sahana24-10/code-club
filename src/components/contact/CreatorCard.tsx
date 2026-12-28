import { Github, Linkedin, Mail } from "lucide-react";
import { CREATOR } from "../../data/creator";
import Doodle from "../common/Doodles";

const LINKS = [
  { key: "email", label: "Email", text: CREATOR.email, href: CREATOR.mailto, icon: Mail, external: false },
  { key: "github", label: "GitHub", text: "github.com/sahana24-10", href: CREATOR.github, icon: Github, external: true },
  { key: "linkedin", label: "LinkedIn", text: "Sahana M on LinkedIn", href: CREATOR.linkedin, icon: Linkedin, external: true },
] as const;

/** Personal creator section: typography and original decorations only (no portrait photo). */
export default function CreatorCard() {
  return (
    <div className="pg-creator">
      <span className="pg-creator-deco d1" aria-hidden="true"><Doodle name="bow" color="#e99ab1" size={38} /></span>
      <span className="pg-creator-deco d2" aria-hidden="true"><Doodle name="bubble" color="#8fc9e8" size={32} /></span>
      <span className="pg-creator-deco d3" aria-hidden="true"><Doodle name="bolt" color="#a9ca94" size={34} /></span>

      <div className="pg-creator-id">
        <div className="pg-monogram" aria-hidden="true">
          <span>S</span>
          <i className="r1" /><i className="r2" /><i className="r3" />
        </div>
        <div>
          <span className="pg-badge">CREATOR OF CODE CLUB</span>
          <p className="pg-creator-name">{CREATOR.name.toUpperCase()}</p>
        </div>
      </div>

      <p className="pg-creator-text">
        Hey! I'm {CREATOR.name}, the creator of CODE CLUB. I built this space with one simple idea in mind — making programming easier to understand, more interactive, and a lot more fun!
      </p>

      <ul className="pg-creator-links">
        {LINKS.map(({ key, label, text, href, icon: Icon, external }) => (
          <li key={key}>
            <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-label={external ? `${label}: ${text} (opens in a new tab)` : `${label}: ${text}`}>
              <span className="pg-link-icon"><Icon size={20} aria-hidden="true" /></span>
              <span className="pg-link-body">
                <strong>{label}</strong>
                <span>{text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <p className="pg-creator-sign">Made with curiosity, creativity, and lots of code. ♡</p>
    </div>
  );
}
