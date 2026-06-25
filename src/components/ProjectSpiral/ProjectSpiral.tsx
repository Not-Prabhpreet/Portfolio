import { useEffect, useRef, useState } from "react";
import { Experience } from "./spiral/Experience";
import { ProjectGridFallback } from "./ProjectGridFallback";
import { projects, type Project } from "./projects";
import "./ProjectSpiral.css";

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

type ProjectSpiralProps = {
  /** false while the list view is showing — folds the cards away */
  active?: boolean;
  /** true when this section is off-screen — pauses the render loop */
  paused?: boolean;
  onSelect?: (project: Project) => void;
};

export default function ProjectSpiral({
  active = true,
  paused = false,
  onSelect,
}: ProjectSpiralProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const experienceRef = useRef<Experience | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [hovered, setHovered] = useState<Project | null>(null);
  const [useFallback, setUseFallback] = useState<boolean | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion || !supportsWebGL()) {
      setUseFallback(true);
      return;
    }
    setUseFallback(false);

    const canvas = canvasRef.current;
    if (!canvas) return;

    const experience = new Experience(canvas, projects, {
      onHover: (p) => setHovered(p),
      onSelect: (p) => onSelectRef.current?.(p),
    });
    experienceRef.current = experience;

    return () => {
      experience.destroy();
      experienceRef.current = null;
    };
  }, []);

  // Fold cards away in list mode, unfold in spiral mode.
  useEffect(() => {
    experienceRef.current?.setActive(active);
  }, [active]);

  // Pause the render loop when the section is off-screen.
  useEffect(() => {
    experienceRef.current?.setPaused(paused);
  }, [paused]);

  if (useFallback) return <ProjectGridFallback />;

  return (
    <section className="spiral" aria-label="Projects">
      <canvas ref={canvasRef} className="spiral__canvas" />

      <div
        className={`spiral__pill${hovered ? " is-visible" : ""}`}
        aria-hidden="true"
      >
        {hovered && (
          <>
            <img
              className="spiral__pill-thumb"
              src={hovered.image}
              alt=""
              decoding="async"
            />
            <span className="spiral__pill-title">{hovered.title}</span>
            <span className="spiral__pill-year">{hovered.year}</span>
          </>
        )}
      </div>

      {active && (
        <div className="spiral__overlay">
          <div className="spiral__hint">scroll / drag to spin</div>
        </div>
      )}

      {/* Accessible list of the same projects for screen readers / no-JS */}
      <ul className="spiral__sr-list">
        {projects.map((p) => (
          <li key={p.slug}>
            <a href={p.live ?? p.github ?? "#"}>
              {p.title} — {p.year}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
