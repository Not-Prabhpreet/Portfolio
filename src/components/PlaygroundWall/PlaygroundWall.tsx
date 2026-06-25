import { useEffect, useRef, useState } from "react";
import { Wall } from "./wall/Wall";
import { StoryReveal } from "./StoryReveal";
import { playgroundItems, type PlaygroundItem } from "./playgroundItems";
import "./PlaygroundWall.css";

function supportsWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext("webgl") || c.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

type PlaygroundWallProps = {
  /** true when off-screen — pauses the render loop */
  paused?: boolean;
};

export default function PlaygroundWall({ paused = false }: PlaygroundWallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wallRef = useRef<Wall | null>(null);
  const [fallback, setFallback] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<PlaygroundItem | null>(null);

  useEffect(() => {
    if (!supportsWebGL()) {
      setFallback(true);
      return;
    }
    setFallback(false);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;

    const wall = new Wall(canvas, playgroundItems, {
      reducedMotion,
      isTouch,
      paused,
      onSelect: setSelected,
    });
    wallRef.current = wall;
    return () => {
      wall.destroy();
      wallRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    wallRef.current?.setPaused(paused);
  }, [paused]);

  if (fallback) {
    return (
      <section className="wall-fallback" aria-label="Beyond Code">
        <ul className="wall-fallback__grid">
          {playgroundItems.map((it) => (
            <li key={it.src} className="wall-fallback__cell">
              <button type="button" onClick={() => setSelected(it)}>
                {it.type === "video" || /\.(mp4|webm|mov)$/i.test(it.src) ? (
                  <video src={it.src} muted loop autoPlay playsInline />
                ) : (
                  <img src={it.src} alt={it.caption ?? ""} loading="lazy" />
                )}
              </button>
            </li>
          ))}
        </ul>
        {selected && (
          <StoryReveal item={selected} onClose={() => setSelected(null)} />
        )}
      </section>
    );
  }

  return (
    <section className="wall" aria-label="Beyond Code">
      <canvas ref={canvasRef} className="wall__canvas" />
      <div className="wall__hint">drag · scroll · click</div>
      {selected && (
        <StoryReveal item={selected} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}
