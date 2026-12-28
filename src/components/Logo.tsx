import { Link } from "react-router-dom";
export default function Logo() {
  return (
    <Link to="/" className="brand" aria-label="Code Club home">
      <svg width="49" height="42" viewBox="0 0 58 48" aria-hidden="true">
        <path d="M33 8a16 16 0 1 0 0 27" />
        <path d="M24 18a16 16 0 1 1 0 27" />
      </svg>
      <span>
        CODE CLUB<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
