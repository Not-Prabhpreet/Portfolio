import { projects } from "./projects";
import "./ProjectSpiral.css";

// Static, no-WebGL / reduced-motion path: a plain responsive card grid.
export function ProjectGridFallback() {
  return (
    <section className="spiral-fallback" aria-label="Projects">
      <h2 className="spiral-fallback__title">Projects</h2>
      <ul className="spiral-fallback__grid">
        {projects.map((p) => (
          <li key={p.slug} className="spiral-fallback__card">
            <a
              href={p.live ?? p.github ?? "#"}
              className="spiral-fallback__link"
            >
              <span className="spiral-fallback__thumb">
                <img src={p.image} alt={p.title} loading="lazy" />
              </span>
              <span className="spiral-fallback__meta">
                <span className="spiral-fallback__name">{p.title}</span>
                <span className="spiral-fallback__year">{p.year}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
