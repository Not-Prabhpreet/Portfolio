import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { Project } from "./projects";

type ProjectDetailProps = {
  project: Project;
  onClose: () => void;
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ProjectDetail({ project, onClose }: ProjectDetailProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);

  // entrance animation
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (prefersReducedMotion()) {
      gsap.set(root, { autoAlpha: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.from(".project-detail__backdrop", { autoAlpha: 0, duration: 0.4 })
        .from(
          ".project-detail__media",
          { autoAlpha: 0, scale: 1.08, duration: 0.6, ease: "power3.out" },
          "-=0.2",
        )
        .from(
          ".project-detail__content > *",
          {
            autoAlpha: 0,
            y: 24,
            duration: 0.5,
            stagger: 0.06,
            ease: "power3.out",
          },
          "-=0.35",
        );
    }, root);
    return () => ctx.revert();
  }, []);

  // close with an exit animation, then notify parent
  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) {
      onClose();
      return;
    }
    gsap.to(root, { autoAlpha: 0, duration: 0.3, onComplete: onClose });
  };

  // ESC to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={rootRef} className="project-detail" role="dialog" aria-modal="true">
      <button
        type="button"
        className="project-detail__backdrop"
        aria-label="Close project"
        onClick={close}
      />

      <div className="project-detail__panel">
        <button
          type="button"
          className="project-detail__close"
          aria-label="Close"
          onClick={close}
        >
          ✕
        </button>

        <div className="project-detail__media">
          <img src={project.image} alt={project.title} decoding="async" />
        </div>

        <div className="project-detail__content">
          <span className="project-detail__year">{project.year}</span>
          <h2 className="project-detail__title">{project.title}</h2>
          <p className="project-detail__desc">{project.description}</p>

          <ul className="project-detail__tech">
            {project.tech.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <div className="project-detail__links">
            {project.live && (
              <a
                className="project-detail__link is-primary"
                href={project.live}
                target="_blank"
                rel="noreferrer"
              >
                Live demo ↗
              </a>
            )}
            {project.github && (
              <a
                className="project-detail__link"
                href={project.github}
                target="_blank"
                rel="noreferrer"
              >
                GitHub ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
