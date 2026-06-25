import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./ViewNav.css";

export type ViewNavItem<T extends string> = { key: T; label: string };

type ViewNavProps<T extends string> = {
  items: ViewNavItem<T>[];
  active: T;
  onChange: (key: T) => void;
  className?: string;
};

/** Segmented control with a magic-move indicator that slides to the active item. */
export function ViewNav<T extends string>({
  items,
  active,
  onChange,
  className,
}: ViewNavProps<T>) {
  const btnRefs = useRef(new Map<T, HTMLButtonElement>());
  const [indicator, setIndicator] = useState({ x: 0, w: 0, ready: false });

  const measure = useCallback(() => {
    const el = btnRefs.current.get(active);
    if (el) setIndicator({ x: el.offsetLeft, w: el.offsetWidth, ready: true });
  }, [active]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    // re-measure once the mono webfont swaps in (label widths change)
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <div className={`viewnav${className ? ` ${className}` : ""}`} role="tablist">
      <span
        className="viewnav__indicator"
        style={{
          transform: `translateX(${indicator.x}px)`,
          width: indicator.w,
          opacity: indicator.ready ? 1 : 0,
        }}
        aria-hidden="true"
      />
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={item.key === active}
          ref={(el) => {
            if (el) btnRefs.current.set(item.key, el);
            else btnRefs.current.delete(item.key);
          }}
          className={`viewnav__btn${item.key === active ? " is-active" : ""}`}
          onClick={() => onChange(item.key)}
        >
          <span className="viewnav__dot" aria-hidden="true" />
          <span className="viewnav__label">{item.label}</span>
        </button>
      ))}
    </div>
  );
}
