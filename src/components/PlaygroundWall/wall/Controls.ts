export type ControlsHandlers = {
  onDrag: (dx: number, dy: number) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onPointer: (clientX: number, clientY: number) => void;
  onTap: (clientX: number, clientY: number) => void;
};

const TAP_MOVE = 6; // px
const TAP_TIME = 400; // ms

/** Pointer/touch drag → pan deltas, plus pointer position for hover raycast. */
export class Controls {
  isDragging = false;
  private el: HTMLElement;
  private h: ControlsHandlers;
  private last = { x: 0, y: 0 };
  private down = { x: 0, y: 0, t: 0 };

  constructor(el: HTMLElement, handlers: ControlsHandlers) {
    this.el = el;
    this.h = handlers;
    el.addEventListener("pointerdown", this.onDown);
    window.addEventListener("pointermove", this.onMove);
    window.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointerleave", this.onUp);
    el.addEventListener("wheel", this.onWheel, { passive: false });
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    // line mode (Firefox) reports small deltas — scale up
    const k = (e.deltaMode === 1 ? 16 : 1) * 0.8;
    // wheel "navigates": scroll down/right reveals content below/right
    this.h.onDrag(-e.deltaX * k, -e.deltaY * k);
  };

  private onDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.last.x = e.clientX;
    this.last.y = e.clientY;
    this.down.x = e.clientX;
    this.down.y = e.clientY;
    this.down.t = performance.now();
    this.h.onDragStart();
  };

  private onMove = (e: PointerEvent) => {
    this.h.onPointer(e.clientX, e.clientY);
    if (!this.isDragging) return;
    const dx = e.clientX - this.last.x;
    const dy = e.clientY - this.last.y;
    this.last.x = e.clientX;
    this.last.y = e.clientY;
    this.h.onDrag(dx, dy);
  };

  private onUp = () => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.h.onDragEnd();
    // a tap = pointer barely moved, released quickly
    const moved = Math.hypot(this.last.x - this.down.x, this.last.y - this.down.y);
    if (moved < TAP_MOVE && performance.now() - this.down.t < TAP_TIME) {
      this.h.onTap(this.last.x, this.last.y);
    }
  };

  destroy() {
    this.el.removeEventListener("pointerdown", this.onDown);
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerup", this.onUp);
    this.el.removeEventListener("pointerleave", this.onUp);
    this.el.removeEventListener("wheel", this.onWheel);
  }
}
