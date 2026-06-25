import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { projects } from "../ProjectSpiral/projects";
import { Scramble } from "./Scramble";
import "./Loader.css";

const MIN_TIME = 2800; // ms — never let the loader just flash
const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Steps = {
  fonts: boolean;
  textures: number;
  mounted: boolean;
  ready: boolean;
};

export function Loader({ onComplete }: { onComplete: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  const realProgress = useRef(0);
  const displayProgress = useRef(0);
  const startTime = useRef(performance.now());
  const completedRef = useRef(false);

  const totalImages = projects.length;
  const [steps, setSteps] = useState<Steps>({
    fonts: false,
    textures: 0,
    mounted: false,
    ready: false,
  });

  // --- real asset preload (fonts weighted 0.2, images 0.8) ---
  useEffect(() => {
    let loadedImages = 0;
    let fontsDone = false;
    const update = () => {
      realProgress.current =
        (fontsDone ? 0.2 : 0) + (loadedImages / totalImages) * 0.8;
    };

    projects.forEach((p) => {
      const img = new Image();
      img.onload = img.onerror = () => {
        loadedImages += 1;
        update();
        setSteps((s) => ({ ...s, textures: loadedImages }));
      };
      img.src = p.image;
    });

    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      fontsDone = true;
      update();
      setSteps((s) => ({ ...s, fonts: true }));
    });
  }, [totalImages]);

  // --- eased counter + completion check ---
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      displayProgress.current +=
        (realProgress.current - displayProgress.current) * 0.05;
      const pct = Math.min(100, Math.round(displayProgress.current * 100));
      if (counterRef.current)
        counterRef.current.textContent = String(pct).padStart(3, "0");
      if (barRef.current)
        barRef.current.style.transform = `scaleX(${displayProgress.current})`;

      const elapsed = performance.now() - startTime.current;
      const done =
        realProgress.current >= 0.999 &&
        displayProgress.current > 0.985 &&
        elapsed > MIN_TIME;

      if (done && !completedRef.current) {
        completedRef.current = true;
        setSteps((s) => ({ ...s, mounted: true, ready: true }));
        exit();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exit = () => {
    const root = rootRef.current;
    if (counterRef.current) counterRef.current.textContent = "100";
    if (barRef.current) barRef.current.style.transform = "scaleX(1)";

    if (!root || prefersReducedMotion()) {
      onComplete();
      return;
    }
    const ctx = gsap.context(() => {
      gsap
        .timeline({ onComplete })
        .to(
          [".loader__top", ".loader__log", ".loader__marquee"],
          {
            autoAlpha: 0,
            y: -24,
            duration: 0.45,
            stagger: 0.05,
            ease: "power2.in",
          },
          0,
        )
        .to(
          ".loader__count",
          {
            autoAlpha: 0,
            y: -70,
            scale: 1.08,
            transformOrigin: "right bottom",
            duration: 0.5,
            ease: "power2.in",
          },
          0.1,
        )
        .to(root, { yPercent: -100, duration: 1.0, ease: "expo.inOut" }, 0.4);
    }, root);
    // safety: ensure cleanup if unmounted mid-exit
    void ctx;
  };

  return (
    <div ref={rootRef} className="loader" role="status" aria-label="Loading">
      <span className="loader__progress">
        <span ref={barRef} className="loader__progress-fill" />
      </span>
      <div className="loader__grid" aria-hidden="true" />
      <div className="loader__grain" aria-hidden="true" />

      <div className="loader__inner">
        <header className="loader__top">
          <h1 className="loader__name">
            <Scramble text="PRABH" className="loader__name-line" delay={120} />
            <Scramble text="SINGH" className="loader__name-line" delay={280} />
          </h1>
          <div className="loader__meta">
            <Scramble text="PORTFOLIO" delay={220} />
            <span className="loader__dim">© 2026</span>
          </div>
        </header>

        <ul className="loader__log">
          <li className="loader__line is-on">
            <span className="loader__prompt">&gt;</span> prabh.lol{" "}
            <span className="loader__dim">v2</span>
          </li>
          <li className={`loader__line${steps.fonts ? " is-on" : ""}`}>
            <span className="loader__tick">✓</span> fonts loaded
          </li>
          <li className={`loader__line${steps.textures > 0 ? " is-on" : ""}`}>
            <span className="loader__tick">✓</span> textures{" "}
            <span className="loader__dim">
              {steps.textures}/{totalImages}
            </span>
          </li>
          <li className={`loader__line${steps.mounted ? " is-on" : ""}`}>
            <span className="loader__tick">✓</span> spiral mounted
          </li>
          <li className={`loader__line${steps.ready ? " is-on" : ""}`}>
            ready <span className="loader__cursor">▮</span>
          </li>
        </ul>

        <div className="loader__count">
          <span className="loader__count-label">loading</span>
          <span className="loader__count-num">
            <span ref={counterRef}>000</span>
            <span className="loader__count-pct">%</span>
          </span>
        </div>
      </div>

      <div className="loader__marquee" aria-hidden="true">
        <div className="loader__marquee-track">
          <span>
            LOADING ASSETS — PRABH SINGH — SOFTWARE × DATA — ST JOHN&apos;S, NL —
            IMAGINE • DESIGN • CODE —&nbsp;
          </span>
          <span>
            LOADING ASSETS — PRABH SINGH — SOFTWARE × DATA — ST JOHN&apos;S, NL —
            IMAGINE • DESIGN • CODE —&nbsp;
          </span>
        </div>
      </div>
    </div>
  );
}
