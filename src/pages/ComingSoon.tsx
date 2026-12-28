import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { spaces } from "../data/spaces";
export default function ComingSoon() {
  const { spaceId } = useParams();
  const location = useLocation();
  const space = spaces.find((s) => s.id === spaceId);
  const titles: Record<string, string> = {
    "/about": "Our story is taking shape.",
    "/reviews": "Good things are worth sharing.",
    "/contact": "Let’s keep in touch.",
    "/forgot-password": "Password help, coming soon.",
    "/create-account": "Your next chapter starts here.",
  };
  const title = space ? space.name : titles[location.pathname];
  return (
    <main
      id="main"
      tabIndex={-1}
      className="coming-page"
      style={{ background: space?.tint }}
    >
      <div className="coming-art">
        <img
          src={space?.image ?? spaces[1].image}
          alt={space?.character ?? "Bubbles"}
        />
      </div>
      <span className="eyebrow">
        {title ? "FIRST MILESTONE · COMING SOON" : "PAGE NOT FOUND"}
      </span>
      <h1>{title ?? "A little off course."}</h1>
      <p>
        {space
          ? space.detail
          : location.pathname === "/forgot-password"
            ? "Password resets need an authentication service. No reset email can be sent in this demo."
            : location.pathname === "/create-account"
              ? "Account creation will arrive with real authentication. No account is created in this milestone."
              : "This page isn’t part of the first milestone. For now, explore the home page and try the character transitions."}
      </p>
      {space && (
        <div className="coming-notice">
          You made it! The transition works. Learning features arrive in a later
          milestone.
        </div>
      )}
      <div className="button-row">
        <Link className="button dark" to="/">
          <ArrowLeft size={17} /> Back to home
        </Link>
        {location.pathname != "/sign-in" && (
          <Link className="text-link" to="/sign-in">
            Visit Sign In <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </main>
  );
}
