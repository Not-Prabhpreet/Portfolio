// rAF loop with a delta clamped to 50ms (matches the source), so eases never jump.
export class Time {
  delta = 16;
  elapsed = 0;
  private lastTime = performance.now();
  private rafId: number | null = null;
  private running = false;
  private readonly onTick: (delta: number) => void;

  constructor(onTick: (delta: number) => void) {
    this.onTick = onTick;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop();
  }

  private loop = () => {
    if (!this.running) return;
    const now = performance.now();
    this.delta = Math.min(now - this.lastTime, 50);
    this.lastTime = now;
    this.elapsed += this.delta;
    this.onTick(this.delta);
    this.rafId = requestAnimationFrame(this.loop);
  };

  stop() {
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}
