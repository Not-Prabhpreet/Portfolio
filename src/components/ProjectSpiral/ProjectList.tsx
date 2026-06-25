import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { projects, type Project } from "./projects";
import { CursorPreview } from "./CursorPreview";

type ProjectListProps = {
  visible: boolean;
  onSelect: (project: Project) => void;
};

/**
 * Centered title list with hover dimming + cursor preview (see LIST-VIEW-SPEC.md).
 * Enter/leave use the original's GSAP stagger; dimming is CSS-only (`:has()`).
 */
export function ProjectList({ visible, onSelect }: ProjectListProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<Project | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const items = root.querySelectorAll<HTMLElement>(".project-list__item");

    // On first render, just snap to the correct state — never animate a "leave"
    // on mount (that briefly flashed the titles before fading them out).
    if (!mountedRef.current) {
      mountedRef.current = true;
      gsap.set(items, visible ? { opacity: 1, y: 0, scaleY: 1 } : { opacity: 0 });
      if (!visible) return;
    }

    const ctx = gsap.context(() => {
      if (visible) {
        gsap.fromTo(
          items,
          { y: -30, opacity: 0, scaleY: 0.5 },
          {
            y: 0,
            opacity: 1,
            scaleY: 1,
            duration: 0.5,
            ease: "power3.out",
            stagger: 0.05,
            delay: 0.2,
          },
        );
      } else {
        gsap.fromTo(
          items,
          { y: 0, opacity: 1 },
          {
            y: 50,
            opacity: 0,
            scaleY: 0.5,
            duration: 0.3,
            ease: "power3.out",
            stagger: 0.05,
          },
        );
        setHovered(null);
      }
    }, root);

    return () => ctx.revert();
  }, [visible]);

  return (
    <div
      ref={rootRef}
      className={`project-list${visible ? " is-visible" : ""}`}
      aria-hidden={!visible}
    >
      <CursorPreview project={visible ? hovered : null} />

      {projects.map((p) => (
        <div
          key={p.slug}
          className="project-list__item"
          onMouseEnter={() => setHovered(p)}
          onMouseLeave={() => setHovered(null)}
        >
          <button
            type="button"
            className="project-list__btn"
            onClick={() => onSelect(p)}
          >
            {p.title}
          </button>
        </div>
      ))}
    </div>
  );
}
