import { useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>*+";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type ScrambleProps = {
  text: string;
  className?: string;
  /** ms before the decode starts */
  delay?: number;
};

/** Animates text by cycling random glyphs that resolve left-to-right (the "decode" effect). */
export function Scramble({ text, className, delay = 0 }: ScrambleProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) {
      el.textContent = text;
      return;
    }

    let raf = 0;
    let frame = 0;
    const startAt = performance.now() + delay;
    const settleFrames = text.length * 3;

    const tick = () => {
      if (performance.now() < startAt) {
        raf = requestAnimationFrame(tick);
        return;
      }
      frame += 1;
      const revealed = Math.floor((frame / settleFrames) * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        if (text[i] === " ") {
          out += " ";
        } else if (i < revealed) {
          out += text[i];
        } else {
          out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
      }
      el.textContent = out;
      if (revealed < text.length) {
        raf = requestAnimationFrame(tick);
      } else {
        el.textContent = text;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, delay]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
