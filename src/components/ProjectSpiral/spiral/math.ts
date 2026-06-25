export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(Math.max(v, min), max);

// Frame-rate-independent easing factor, matching the source's `1 - pow(1 - k, delta * c)`.
export const easeFactor = (k: number, delta: number, c: number): number =>
  1 - Math.pow(1 - k, delta * c);
