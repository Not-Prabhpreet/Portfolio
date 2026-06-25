import { useEffect, useRef } from "react";
import gsap from "gsap";
import { playgroundItems, type PlaygroundItem } from "./playgroundItems";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isVideo = (item: PlaygroundItem) =>
  item.type === "video" || /\.(mp4|webm|mov)$/i.test(item.src);

export function StoryReveal({
  item,
  onClose,
}: {
  item: PlaygroundItem;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);

  const index = playgroundItems.findIndex((i) => i.src === item.src);
  const indexLabel = String(index + 1).padStart(2, "0");

  // entrance
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (prefersReducedMotion()) {
      gsap.set(root, { autoAlpha: 1 });
      gsap.set(root.querySelectorAll(".story__word-inner"), { yPercent: 0 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .from(".story__backdrop", { autoAlpha: 0, duration: 0.4 })
        .from(
          ".story__panel",
          { autoAlpha: 0, y: 32, scale: 0.98, duration: 0.6, ease: "power3.out" },
          "-=0.2",
        )
        .fromTo(
          ".story__media",
          { clipPath: "inset(0 0 100% 0)" },
          { clipPath: "inset(0% 0 0 0)", duration: 0.85, ease: "power3.inOut" },
          "-=0.4",
        )
        .from(
          ".story__head > *",
          { autoAlpha: 0, y: 16, stagger: 0.08, duration: 0.5, ease: "power2.out" },
          "-=0.55",
        )
        .from(
          ".story__word-inner",
          { yPercent: 115, duration: 0.7, stagger: 0.035, ease: "power3.out" },
          "-=0.4",
        )
        .from(
          ".story__foot > *",
          { autoAlpha: 0, y: 14, stagger: 0.08, duration: 0.5, ease: "power2.out" },
          "-=0.35",
        );
    }, root);
    return () => ctx.revert();
  }, []);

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={rootRef} className="story" role="dialog" aria-modal="true">
      <button
        type="button"
        className="story__backdrop"
        aria-label="Close"
        onClick={close}
      />

      <div className="story__panel">
        <button
          type="button"
          className="story__close"
          aria-label="Close"
          onClick={close}
        >
          ✕
        </button>

        <div className="story__media-wrap">
          <div className="story__media">
            {isVideo(item) ? (
              <video
                className="story__media-el"
                src={item.src}
                muted
                loop
                autoPlay
                playsInline
              />
            ) : (
              <img
                className="story__media-el"
                src={item.src}
                alt={item.caption ?? ""}
                decoding="async"
              />
            )}
          </div>
        </div>

        <div className="story__content">
          <div className="story__head">
            <span className="story__tag">Beyond Code</span>
            <span className="story__index">{indexLabel}</span>
          </div>

          {item.caption && (
            <h2 className="story__caption" aria-label={item.caption}>
              {item.caption.split(" ").map((w, i) => (
                <span className="story__word" key={i} aria-hidden="true">
                  <span className="story__word-inner">{w}</span>{" "}
                </span>
              ))}
            </h2>
          )}

          <div className="story__foot">
            {item.date && <span className="story__date">{item.date}</span>}

            {item.people && item.people.length > 0 && (
              <ul className="story__people">
                {item.people.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}

            {item.coords && (
              <a
                className="story__loc"
                href={`https://www.google.com/maps?q=${item.coords[0]},${item.coords[1]}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="story__loc-pin">◎</span>
                {item.coords[0].toFixed(4)}, {item.coords[1].toFixed(4)}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
