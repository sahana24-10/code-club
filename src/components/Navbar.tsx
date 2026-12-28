import AccountMenu from "./auth/AccountMenu";
import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Menu, X, ArrowUpRight } from "lucide-react";
import { spaces } from "../data/spaces";
import Logo from "./Logo";
export default function Navbar() {
  const [mobile, setMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setMobile(false);
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!group.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    <header className="site-header">
      <div className="nav-wrap">
        <Logo />
        <button
          className="mobile-toggle icon-button"
          aria-label={mobile ? "Close menu" : "Open menu"}
          aria-expanded={mobile}
          onClick={() => setMobile(!mobile)}
        >
          {mobile ? <X /> : <Menu />}
        </button>
        <nav
          aria-label="Main navigation"
          className={mobile ? "nav-links expanded" : "nav-links"}
        >
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/about">About</NavLink>
          <div
            className="spaces-menu"
            ref={group}
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node))
                setOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setOpen(false);
                group.current?.querySelector("button")?.focus();
              }
            }}
          >
            <button
              className={
                location.pathname.startsWith("/spaces")
                  ? "nav-space active"
                  : "nav-space"
              }
              aria-expanded={open}
              aria-controls="spaces-dropdown"
              onClick={() => setOpen(!open)}
            >
              Spaces <ChevronDown size={15} className={open ? "turned" : ""} />
            </button>
            {open && (
              <div id="spaces-dropdown" className="dropdown">
                {spaces.map((s) => (
                  <Link key={s.id} to={"/spaces/" + s.id}>
                    <span
                      className="menu-portrait"
                      style={{ background: s.tint }}
                    >
                      <img src={s.image} alt="" />
                    </span>
                    <span>
                      <strong>{s.name}</strong>
                      <small>with {s.character}</small>
                    </span>
                    <ArrowUpRight size={16} />
                  </Link>
                ))}
              </div>
            )}
          </div>
          <NavLink to="/reviews">Reviews</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          <AccountMenu />
        </nav>
      </div>
    </header>
  );
}
