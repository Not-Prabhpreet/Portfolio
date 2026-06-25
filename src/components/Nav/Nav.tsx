import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import "./Nav.css";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/projects", label: "Projects" },
  { to: "/work", label: "Work" },
  { to: "/beyond", label: "Beyond Code" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // animate menu open / close
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    if (open) {
      gsap.set(overlay, { visibility: "visible" });
      gsap.fromTo(
        overlay,
        { clipPath: "inset(0 0 100% 0)" },
        { clipPath: "inset(0 0 0% 0)", duration: 0.6, ease: "power3.inOut" },
      );
      gsap.fromTo(
        overlay.querySelectorAll(".nav__link"),
        { yPercent: 120, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.06,
          delay: 0.15,
          ease: "power3.out",
        },
      );
    } else {
      gsap.to(overlay, {
        clipPath: "inset(0 0 100% 0)",
        duration: 0.45,
        ease: "power3.inOut",
        onComplete: () => gsap.set(overlay, { visibility: "hidden" }),
      });
    }
  }, [open]);

  const close = () => setOpen(false);

  const go = (to: string) => {
    setOpen(false);
    if (to !== location.pathname) navigate(to);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        className={`nav-btn${open ? " is-open" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
      >
        <span className="nav-btn__label">{open ? "Close" : "Menu"}</span>
        <span className="nav-btn__dot" />
      </button>

      <div
        ref={overlayRef}
        className="nav"
        style={{ visibility: "hidden" }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <nav className="nav__list">
          {LINKS.map((l, i) => (
            <button
              key={l.to}
              type="button"
              className={`nav__link${location.pathname === l.to ? " is-current" : ""}`}
              onClick={() => go(l.to)}
            >
              <span className="nav__index">0{i + 1}</span>
              <span className="nav__text">{l.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}
