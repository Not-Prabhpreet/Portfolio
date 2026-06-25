import { useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import gsap from "gsap";
import { Nav } from "./components/Nav/Nav";
import { WebGLHost } from "./components/WebGLHost";
import { Loader } from "./components/Loader/Loader";
import Landing from "./pages/Landing";
import Work from "./pages/Work";
import About from "./pages/About";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import "./App.css";

const DARK_PATHS = ["/projects", "/beyond"];
const isDark = (path: string) => DARK_PATHS.includes(path);

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function AppShell() {
  const location = useLocation();
  const [displayed, setDisplayed] = useState(location);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [loaded, setLoaded] = useState(
    () => sessionStorage.getItem("entered") === "1",
  );

  // page transition: wipe-cover -> swap -> wipe-away
  useEffect(() => {
    if (location.pathname === displayed.pathname) return;
    const overlay = overlayRef.current;
    if (!overlay || prefersReducedMotion()) {
      setDisplayed(location);
      return;
    }
    overlay.dataset.theme = isDark(location.pathname) ? "dark" : "light";
    const tl = gsap.timeline();
    tl.set(overlay, { visibility: "visible", yPercent: 100 })
      .to(overlay, { yPercent: 0, duration: 0.5, ease: "power3.inOut" })
      .add(() => setDisplayed(location))
      .to(overlay, { yPercent: -100, duration: 0.5, ease: "power3.inOut" }, "+=0.05")
      .set(overlay, { visibility: "hidden", yPercent: 100 });
    return () => {
      tl.kill();
    };
  }, [location, displayed.pathname]);

  const onEntered = () => {
    setLoaded(true);
    sessionStorage.setItem("entered", "1");
  };

  return (
    <>
      <Nav />
      <WebGLHost activePath={displayed.pathname} />

      <main className="app-main">
        <Routes location={displayed}>
          <Route path="/" element={<Landing />} />
          <Route path="/projects" element={null} />
          <Route path="/beyond" element={null} />
          <Route path="/work" element={<Work />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <div ref={overlayRef} className="transition" data-theme="light" />

      {!loaded && <Loader onComplete={onEntered} />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
