# CARD-ANIMATION-SPEC.md
### Reverse-engineered spec of the pacomepertant.com "spiral" project carousel

> **Source of truth:** this spec is derived by reading the site's actual de-minified
> Nuxt bundle (`/_nuxt/rgzkqdZW.js`, 2.5 MB), not by guessing from video. Every number,
> formula, and shader below is quoted from that source. Where I infer intent I say so.

---

## 0. TL;DR — what it actually is

It is **not** CSS 3D transforms. It is a **Three.js WebGL scene**:

- A single full-screen `<canvas>` rendered by a custom Three.js "Experience" (the classic
  Bruno Simon *threejs-journey* architecture: `Experience` → `World` → `ProjectPlane`,
  plus `Camera`, `Controls`, `Time`, `Resources`).
- Each project is a **textured plane** (`PlaneGeometry(1, 1, 8, 8)`) placed on a **vertical
  cylinder / helix**. Scroll spins the cylinder; the card on the front of the cylinder
  faces the camera and "bulges" toward you; cards rotate away to the sides and recede.
- Smooth scroll is **NOT Lenis** for this carousel. Lenis exists in the bundle but the
  carousel uses a **custom wheel-inertia integrator** inside a `Controls` class
  (velocity → friction → integrated offset). This is important and we match it exactly.
- There is a `spiral` ⇄ `list` toggle (top-center). We replicate **spiral** only. `list`
  is a plain DOM text list of titles; documented but not built.

Stack on the original: Nuxt 3 (Vue) + Three.js + Howler (sound) + GSAP (page transitions).

---

## 1. Scene setup (exact values from source)

### Camera (`class Camera`)
```js
new PerspectiveCamera(
  sizes.width < 900 ? 45 : 35,   // fov: 35° desktop, 45° mobile (wider to fit)
  width / height,                // aspect
  0.1,                           // near
  100                            // far
)
camera.position.set(0, 0, 8);    // straight on, looking down -Z at the origin
// no controls / no lookAt change — camera is static, the cylinder moves
```

### Geometry (shared across all cards)
```js
const geo = new PlaneGeometry(1, 1, 8, 8); // 8×8 subdivisions → smooth vertex-shader bend
```
Per-card transform scale: `mesh.scale.set(1.7, 1, 1)` → cards are **1.7 : 1** (landscape).
Shader uniform `uPlaneSizes = vec2(1.7, 1)` matches, used for `object-fit: cover` UV math.

### The card list is DOUBLED
```js
const all = [...projects, ...projects];      // e.g. 9 projects → 18 planes
const projectsCount = projects.length * 2;   // = 18
```
Doubling + modulo wrapping (below) is what makes the loop seamless and infinite — there is
always a card entering as another exits; you can scroll forever in either direction.

---

## 2. The placement math (THE core — quoted verbatim, then explained)

Per-card constants (class fields):
```
baseScaleX = 1.7   baseScaleY = 1
verticalGap = 0.5      // vertical climb per card index
angleGap    = 0.85     // radians of cylinder rotation per card index (~48.7°)
baseRadius  = 2        // cylinder radius
centerIndex = floor(projectsCount / 2)
```

`ProjectPlane.update()` runs every frame:
```js
let N = this.index - controls.scrollOffset;            // scroll shifts every card's slot
N = ((N % count) + count) % count;                     // wrap into [0, count)
const B = N - centerIndex;                             // signed offset from center slot

const U = B * verticalGap - 0.8 - hiddenProgress * g;  // Y position (g = ±1.5, see §5)
const G = baseRadius * (1 - hiddenProgress / 2);        // radius (shrinks while hidden)
const V = B * angleGap;                                 // angle around cylinder

this.position.set(Math.cos(V) * G,   // x
                  U,                  // y
                  Math.sin(V) * G);   // z
this.rotation.y = -V + Math.PI / 2;   // face radially OUTWARD from the cylinder axis
```

### What this produces (the geometry of the effect)
- All cards live on a **cylinder of radius 2 around the vertical (Y) axis**, each at angle
  `V = B·0.85` and height `U = B·0.5 …`. Because both angle AND height advance with `B`, it
  is technically a **helix**, but with a small pitch so it reads as a gently curving column.
- `rotation.y = π/2 − V` makes each plane's normal point **radially outward** from the axis.
- The **front of the cylinder** (the point nearest the camera) is at angle `V = π/2`, i.e.
  world position `(0, U, +2)`. The card there has `rotation.y = 0` → it faces the camera
  **flat-on**: this is the big, legible, "bulging" center card.
- Cards to either side have `V` moving away from `π/2`; they swing around the cylinder, so
  their normal turns away from camera → **foreshortened, tilted, edge-on toward the ends**,
  and their `z = sin(V)·2` decreases → they **recede** (smaller via perspective). This is
  exactly the "inner surface of a cylinder bending backward" look.

### CURVATURE / PROTRUSION (Phase-3 item 1) — two layers
1. **Per-card convex bulge** (vertex shader): `newPosition.z = sin(uv.x · π) · 0.2`.
   Pushes the middle of each card 0.2 units along its local facing direction → every card is
   slightly **barrel-curved toward the viewer**, flattest at the legible center card.
2. **Whole-ribbon sideways bow** (vertex shader, view space):
   `viewPosition.x += pow(worldPosition.y, 2.0) · 0.1`.
   Cards farther from vertical center (large |worldY|) are pushed sideways on screen — the
   column bends into the soft **S / arc** you see, instead of a straight vertical stack.

---

## 3. The custom shaders (quoted)

### Vertex shader (does the bend + velocity skew)
```glsl
#define PI 3.14159265359
uniform float uScrollSpeed;          // = signed, eased scroll velocity (see §4)

void main() {
  vec3 worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 newPosition = position;
  newPosition.z = sin(uv.x * PI) * 0.2;                 // (1) convex bulge per card

  vec4 modelPosition = modelMatrix * vec4(newPosition, 1.0);
  vec4 viewPosition  = viewMatrix * modelPosition;
  viewPosition.x += pow(worldPosition.y, 2.0) * 0.1;    // (2) ribbon sideways bow
  viewPosition.x += sin(uv.y * PI) * uScrollSpeed * 2.0;// (3) velocity lean (direction!)

  gl_Position = projectionMatrix * viewPosition;
  vUv = uv;
}
```

### Fragment shader (texture cover + hover zoom + reveal mask)
- `object-fit: cover` UV remap using `uPlaneSizes` (1.7,1) vs `uImageSizes` (texture w,h).
- Hover: `uZoom = 1 + 0.05·hover`, and a darken `mix(color, black, uColorStrength)` where
  `uColorStrength = 0.55·hover`.
- **Reveal / hide**: a rounded-rect **Signed Distance Field** grows the card from nothing:
  ```glsl
  float reveal = clamp(uRevealProgress, 0.0, 1.0);
  vec2  revealSize = vec2(reveal);
  float radius = 0.05 * reveal;                 // corner radius scales with reveal
  float sdf   = roundedRectSDF(vUv, revealSize, radius);
  float alpha = 1.0 - smoothstep(0.0, 0.002, sdf);
  alpha *= smoothstep(0.1, 1.0, uRevealProgress);
  ```
- 3×3 Gaussian blur tap kernel (offset `40/1024`) is in the shader for a soft sample.
- Material: `transparent: true`, `side: DoubleSide` (you can see card backs as they flip).

---

## 4. Scroll input → motion (Controls class — quoted)

```js
// constructor defaults
easing = 0.1;  minWheelSpeed = 0.002;  wheelDirection = 1;
wheelDeltaY = 0;  targetWheelDeltaY = 0;  scrollOffset = 0;

onWheel(e) {
  this.targetWheelDeltaY += e.deltaY * 0.00015;             // wheel adds to target velocity
  this.targetWheelDeltaY  = clamp(this.targetWheelDeltaY, -2, 2);
  this.wheelDirection     = e.deltaY > 0 ? 1 : -1;          // remember last direction
}

update() {  // every frame
  this.wheelDeltaY += (this.targetWheelDeltaY - this.wheelDeltaY) * this.easing; // ease velocity
  this.scrollOffset += this.wheelDeltaY;                    // INTEGRATE velocity → position
  if (Math.abs(this.targetWheelDeltaY) < this.minWheelSpeed)
    this.targetWheelDeltaY = this.wheelDirection * this.minWheelSpeed;           // idle drift
  this.targetWheelDeltaY *= 0.9;                            // friction decay
}
```
Then `ProjectPlane.update()` reads:
- `controls.scrollOffset` → drives `N` (which slot each card occupies → the spin/climb).
- `controls.wheelDeltaY` → fed to `uScrollSpeed` uniform (the velocity skew, shader line 3).

### Key behaviors this encodes
- **Inertia:** velocity (`wheelDeltaY`) eases toward target and the target decays ×0.9/frame,
  so the spiral keeps coasting and settles smoothly after you stop scrolling.
- **Never fully stops — idle auto-drift:** when velocity falls below `0.002` it is pinned to
  `wheelDirection · 0.002`, so the cylinder **always rotates slowly in the last direction**.
- **SCROLL-DIRECTION SPIN (Phase-3 item 3):** `scrollOffset` integrates a *signed* velocity.
  Scroll down → `deltaY>0` → positive velocity → `scrollOffset` increases → `N` decreases for
  each card → cylinder spins one way. Scroll up → negative velocity → `scrollOffset`
  decreases → cylinder spins the **opposite** way. Reversing the wheel reverses the tumble.
  Simultaneously the sign of `uScrollSpeed` flips, so the per-card velocity lean
  (`sin(uv.y·π)·uScrollSpeed·2`) bows the cards the other way — a secondary direction cue.
- Touch: horizontal-ish drag maps to `targetWheelDeltaY` (clamped ±2); tap = click.

---

## 5. ENTER / EXIT & recycling (Phase-3 item 2)

There is **no culling/destroying**. Because of the doubled list + modulo wrap (`§2`), a card
that scrolls off one end **instantly reappears** at the other end of the cylinder at the next
slot. With the helix climb, cards visually **enter from the top/back** (small, tilted, far
`z`), swing forward through the flat center, then **exit toward the bottom**, turning edge-on
and receding — purely a consequence of the placement math as `N` advances.

**Reveal/hide (page enter / spiral⇄list toggle):**
- `reveal()` sets `hiddenTarget = 0`; `hide()` sets `hiddenTarget = 1`.
- `hiddenProgress` eases toward target: `1 - pow(1-0.05, delta*0.15)` per frame.
- While hidden: radius shrinks (`G = 2·(1 - hidden/2)`), the card is pushed vertically off
  (`- hidden·g`, `g = ±1.5`), and `uRevealProgress → 0` (SDF mask closes it to nothing).
- Staggered by group: `setTimeout(reveal, (i % 4) * 50)` on reveal, `(i % 4) * 30` on hide.

**Hover:** `setHovered(true/false)` → `hoverProgress` eases (`pow` ease, ~0.07–0.09/frame);
drives zoom (1.05×) and darken (0.55). Raycaster picks the plane under the cursor and only
counts a hit if the face normal faces the camera (front side only). Click on a hovered card →
route to `/projects/<slug>`, then `hideProjects()`.

---

## 6. Frame loop & timing
```
Time.delta = clamp(now - lastTime, _, 50ms)   // delta capped at 50ms to avoid jumps
each tick:  Controls.update()  →  World.update()  →  for each plane: plane.update()  →  render
```
All eases are written frame-rate-independent via `1 - pow(1 - k, delta·c)`, so behavior is
consistent at 60/120 Hz. We will preserve this.

---

## 7. UI furniture (from the DOM / Vue components)
- **Top-center toggle** `spiral ● list` (`ProjectViewSwitch`), plays a sound on switch.
- **Bottom-left**: focused card **title + year** label.
- **Bottom-right**: a **"+"** button (opens menu / detail).
- **Top-left**: animated logo orb. **Top-right**: `menu ●`.
- **Custom cursor**, ambient + hover + tick **sounds** (Howler) — optional for us.

---

## 8. Our build plan (and where we approximate)

**Stack:** Vite + React + TypeScript (the agreed rebuild) with **plain Three.js** inside one
self-contained React component (`<ProjectSpiral/>`). I will mirror the original's class split
(`Experience/World/ProjectPlane/Controls/Time`) in a framework-agnostic module the component
mounts — this is the most faithful 1:1 path. Not react-three-fiber (the original is
imperative; porting imperative→declarative would drift from the spec).

**Card data** = a simple typed array I can drop your projects into:
```ts
type Project = { title: string; year: string; slug: string; image: string; href: string };
```

**Matched exactly:** cylinder placement math, `rotation.y = π/2 − V`, both shader bends,
the velocity-integrating Controls (inertia + idle drift + direction-flip spin), doubled-list
seamless recycling, reveal SDF, hover zoom/darken, frame-rate-independent eases, the exact
constants (R=2, angleGap=0.85, verticalGap=0.5, fov 35/45, camera z=8).

**Deliberate approximations / changes:**
1. **Sound (Howler):** skipped by default (portfolio doesn't need an audio gate). Easy to add.
2. **Custom cursor + logo orb + entry gate:** out of scope for the component; can layer later.
3. **Routing on click:** original pushes a Nuxt route. Ours opens the project link
   (`href`, new tab) or a detail modal — your call.
4. **Reduced-motion / touch fallback (required):** if `prefers-reduced-motion` or no WebGL,
   render a **static responsive DOM grid/list** of the same project cards (image+title+year+
   link) — no canvas, no scroll-jacking. On touch we keep the spiral but driven by drag, and
   provide the list toggle as the accessible path.
5. **Texture count/perf:** lazy-load textures, cap pixel ratio at 2, dispose on unmount.

**Open question for you:** how many projects in the spiral? The original doubles its list; with
your current 8 (+ "a couple new") we'd have ~10 → 20 planes, which is comfortable.
