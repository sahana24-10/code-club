import type { CSSProperties, ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Home } from "lucide-react";
import { spaces } from "../../data/spaces";

export type SpaceId = (typeof spaces)[number]["id"];

interface Hero {
  eyebrow: string;
  title: string;
  subtitle: string;
  companion: ReactNode;
}

interface Props {
  spaceId: SpaceId;
  /** Big header with the welcome heading and the character. Omit for deep views. */
  hero?: Hero;
  /** A small character fixed to the corner (used when there is no hero). */
  dock?: ReactNode;
  children: ReactNode;
}

/** Shared frame for all three spaces: colours, space switcher, hero, sparkles. */
export default function SpaceShell({ spaceId, hero, dock, children }: Props) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="space-page"
      data-space={spaceId}
    >
      <div className="sp-sparkles" aria-hidden="true">
        <span className="sp-spark s1">✦</span>
        <span className="sp-spark s2">✧</span>
        <span className="sp-dot d1" />
        <span className="sp-dot d2" />
        <span className="sp-spark s3">✦</span>
        <span className="sp-ring r1" />
      </div>
      <div className="sp-inner">
        <nav className="sp-switcher" aria-label="Spaces">
          <Link className="sp-switch home" to="/">
            <Home size={18} /> Home
          </Link>
          {spaces.map((space) => (
            <NavLink
              key={space.id}
              to={"/spaces/" + space.id}
              className={({ isActive }) =>
                "sp-switch" + (isActive ? " active" : "")
              }
              style={{ "--chip": space.color } as CSSProperties}
            >
              <span className="sp-switch-dot" aria-hidden="true" />
              {space.name}
            </NavLink>
          ))}
        </nav>

        {hero && (
          <header className="sp-hero">
            <div className="sp-hero-copy">
              <span className="sp-eyebrow">{hero.eyebrow}</span>
              <h1>{hero.title}</h1>
              <p>{hero.subtitle}</p>
            </div>
            <div className="sp-hero-art">{hero.companion}</div>
          </header>
        )}

        {children}
      </div>
      {dock && <div className="sp-dock">{dock}</div>}
    </main>
  );
}
