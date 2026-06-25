import { Link } from "react-router-dom";
import "./pages.css";

export default function NotFound() {
  return (
    <section className="page notfound">
      <div className="notfound__code">404</div>
      <p className="page__lead">This page wandered off the spiral.</p>
      <nav className="landing__links">
        <Link to="/">Back home ↗</Link>
      </nav>
    </section>
  );
}
