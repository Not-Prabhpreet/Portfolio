import { useEffect, useRef, useState } from "react";
import type { Project } from "./projects";
import { lerp } from "./spiral/math";

type TrailItem = { id: string; image: string };

/**
 * Cursor-following thumbnail preview for the list view (port of UiCursorImage,
 * see LIST-VIEW-SPEC.md §3): damped trailing position, eased scale, and a stack
 * of up to 5 recent thumbnails.
 */
export function CursorPreview({ project }: { project: Project | null }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<TrailItem[]>([]);

  const target = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0 });
  const scale = useRef(0);
  const projectRef = useRef<Project | null>(project);
  projectRef.current = project;

  // push a thumbnail into the trail when the hovered project changes
  useEffect(() => {
    if (!project) return;
    setItems((prev) => {
      if (prev[prev.length - 1]?.image === project.image) return prev;
      const next = [...prev, { id: crypto.randomUUID(), image: project.image }];
      if (next.length > 5) next.shift();
      return next;
    });
  }, [project]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let raf = 0;
    const loop = () => {
      pos.current.x = lerp(pos.current.x, target.current.x, 0.1);
      pos.current.y = lerp(pos.current.y, target.current.y, 0.1);
      scale.current = lerp(scale.current, projectRef.current ? 1 : 0.5, 0.07);
      const w = wrapperRef.current;
      if (w) {
        w.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) translate(-25%, -75%) scale(${scale.current})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`cursor-preview${project ? "" : " is-hidden"}`}
      aria-hidden="true"
    >
      {items.map((it) => (
        <img key={it.id} className="cursor-preview__img" src={it.image} alt="" />
      ))}
    </div>
  );
}
