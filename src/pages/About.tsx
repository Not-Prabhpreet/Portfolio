import "./pages.css";

export default function About() {
  return (
    <section className="page about">
      <p className="page__kicker">About</p>
      <h1 className="page__title">About</h1>
      <p className="page__lead">
        Placeholder bio. The real story goes here — who you are now (Trophi.ai),
        how you got into building things, and what you care about. The legacy
        bio is stale, so we'll write this fresh.
      </p>
      <p className="page__placeholder">[placeholder — needs current bio + photo]</p>
    </section>
  );
}
