import { Vector2 } from "three";
import { clamp } from "./math";

export type ControlsOptions = {
  /** keep the cylinder slowly drifting when idle (faithful to the original) */
  idleDrift?: boolean;
};

/**
 * Custom wheel/touch inertia integrator — a 1:1 port of the reference site's
 * Controls class (see CARD-ANIMATION-SPEC.md §4). NOT Lenis.
 *
 * - wheel/touch add to `targetWheelDeltaY` (a velocity), clamped to ±2
 * - velocity decays ×0.9 each frame and eases into `wheelDeltaY`
 * - `scrollOffset` integrates `wheelDeltaY` (velocity -> position)
 * - signed integration => reversing input reverses the spin
 */
export class Controls {
  easing = 0.1;
  minWheelSpeed = 0.002;
  wheelDirection = 1;
  wheelDeltaY = 0;
  targetWheelDeltaY = 0;
  scrollOffset = 0;
  normalizedMouse = new Vector2(0, 0);

  isTouchDevice =
    typeof window !== "undefined" &&
    ("ontouchstart" in window || navigator.maxTouchPoints > 0);

  private readonly el: HTMLElement;
  private readonly idleDrift: boolean;

  private touchLastY = 0;
  private touchActive = false;

  constructor(el: HTMLElement, options: ControlsOptions = {}) {
    this.el = el;
    this.idleDrift = options.idleDrift ?? true;
    this.addListeners();
  }

  private addListeners() {
    this.el.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("mousemove", this.onMouseMove);
    this.el.addEventListener("touchstart", this.onTouchStart, { passive: true });
    this.el.addEventListener("touchmove", this.onTouchMove, { passive: false });
    this.el.addEventListener("touchend", this.onTouchEnd);
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.targetWheelDeltaY += e.deltaY * 0.00015;
    this.targetWheelDeltaY = clamp(this.targetWheelDeltaY, -2, 2);
    this.wheelDirection = e.deltaY > 0 ? 1 : -1;
  };

  private onMouseMove = (e: MouseEvent) => {
    const rect = this.el.getBoundingClientRect();
    this.normalizedMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.normalizedMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  private onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    this.touchLastY = t.clientY;
    this.touchActive = true;
  };

  private onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t || !this.touchActive) return;
    e.preventDefault();
    const dy = this.touchLastY - t.clientY; // drag up => scroll forward
    this.touchLastY = t.clientY;
    this.targetWheelDeltaY += dy * 0.0009;
    this.targetWheelDeltaY = clamp(this.targetWheelDeltaY, -2, 2);
    if (dy !== 0) this.wheelDirection = dy > 0 ? 1 : -1;
  };

  private onTouchEnd = () => {
    this.touchActive = false;
  };

  update() {
    this.wheelDeltaY += (this.targetWheelDeltaY - this.wheelDeltaY) * this.easing;
    this.scrollOffset += this.wheelDeltaY;
    if (Math.abs(this.targetWheelDeltaY) < this.minWheelSpeed) {
      this.targetWheelDeltaY = this.idleDrift
        ? this.wheelDirection * this.minWheelSpeed
        : 0;
    }
    this.targetWheelDeltaY *= 0.9;
  }

  destroy() {
    this.el.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("mousemove", this.onMouseMove);
    this.el.removeEventListener("touchstart", this.onTouchStart);
    this.el.removeEventListener("touchmove", this.onTouchMove);
    this.el.removeEventListener("touchend", this.onTouchEnd);
  }
}
