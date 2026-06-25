import { Link } from "react-router-dom";
import "./pages.css";

// Placeholder landing — real creative design comes next (pending references).
export default function Landing() {
  return (
    <section className="page landing">
      <p className="page__kicker">St. John's, NL — Software · Data</p>
      <h1 className="landing__name">
        PRABH
        <br />
        SINGH
      </h1>
      <p className="landing__tag">
        Placeholder tagline — building things that think. (Real landing design
        coming next.)
      </p>
      <nav className="landing__links">
        <Link to="/projects">Projects ↗</Link>
        <Link to="/work">Work ↗</Link>
        <Link to="/beyond">Beyond Code ↗</Link>
        <Link to="/about">About ↗</Link>
        <Link to="/contact">Contact ↗</Link>
      </nav>
    </section>
  );
}
