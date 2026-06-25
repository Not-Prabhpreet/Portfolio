import "./pages.css";

// Placeholder — roles pulled from the legacy bio; confirm/refresh before publishing.
const roles = [
  { role: "Software Developer", org: "Trophi.ai", when: "2026 — now" },
  {
    role: "Full-Stack Developer",
    org: "MUN — Centre for Innovation in Teaching & Learning",
    when: "2024 — 2026",
  },
  { role: "Supplemental Instruction Leader", org: "Memorial University", when: "2023 — 2025" },
  { role: "Software Developer (volunteer)", org: "DIAG Lab", when: "2023 — 2024" },
];

export default function Work() {
  return (
    <section className="page work">
      <p className="page__kicker">Experience</p>
      <h1 className="page__title">Work</h1>
      <ul className="work__list">
        {roles.map((r) => (
          <li key={r.role} className="work__item">
            <span className="work__role">{r.role}</span>
            <span className="work__org">{r.org}</span>
            <span className="work__when">{r.when}</span>
          </li>
        ))}
      </ul>
      <p className="page__placeholder">
        [placeholder — to become the animated timeline; dates/roles need
        confirming]
      </p>
    </section>
  );
}
