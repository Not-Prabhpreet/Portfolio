# PLAYGROUND-WALL-SPEC.md
### Reverse-engineered spec of the yutaabe.com/playground infinite curved image wall

> Method (same as the spiral/list specs): values quoted from the site's actual minified
> Astro bundles — primarily `/_astro/index.Bi8bYVNW.js` (the `playground` module) plus
> `stage.b6O6OWly.js` (the Three.js stage). No live browser here, so behaviors are read
> from source rather than screenshotted; inferences are marked. Your own dragging of the
> real site confirms the feel.

---

## 0. TL;DR — what it is

- **Three.js** WebGL (confirmed: `projectionMatrix/modelViewMatrix`, Three stage). NOT CSS.
- A **flat** grid of textured quads (tiles) in an ortho-ish scene — **the tiles themselves
  are not curved**. The curvature is a **full-screen post-process pass** (render scene to an
  FBO, then warp it with a sphere distortion whose strength is driven by drag velocity).
- Free 2D panning by dragging; a constant slow **upward auto-drift**; **infinite wrap** via a
  packed rectangle + a 3×3 replica tiling + modulo-wrapped group position.
- Tiles are images that periodically **crossfade-swap**; a cyan hover glow; GSAP intro/exit.

---

## 1. FREE 2D PANNING + INERTIA (quoted)

Drag adds deltas to a target; the actual scroll eases toward it (that lerp *is* the inertia —
there's no separate fling-velocity integrator):
```js
scroll(dx, dy) { this.targetX += dx; this.targetY += dy; }   // _isSp (mobile/special) locks X

// per frame:
const px = scrollX, py = scrollY;
scrollX += (targetX - scrollX) * 0.08;   // damping / glide
scrollY += (targetY - scrollY) * 0.08;
const frameMove = Math.hypot(scrollX - px, scrollY - py);
this._velocity += (frameMove - this._velocity) * 0.4;   // smoothed speed (drives curvature)
```
- Pan is **fully 2D** — up/down/left/right/diagonal (drag deltas go to both axes).
- On release, `target` stops changing and `scroll` glides into it at `0.08` → momentum settle.
- A subtle **camera-zoom dolly** reacts to motion:
```js
zoomTarget = isTouch ? 1
           : isExpanded ? 1
           : isDragging ? 0.92
           : 1 - Math.min(velocity/30, 0.1);     // pulls back slightly when flinging
zoom += (zoomTarget - zoom) * (zoomTarget > zoom ? 0.18 : 0.14);
camera.zoom = zoom * introZoom;
```

---

## 2. AUTO-UPWARD DRIFT (quoted)

In the render loop, once the intro is done (`_autoScroll = true`) and not on touch:
```js
const t = Math.min(0.05, (now - lastFrameMs) / 1000);  // dt clamp
this._time += t;
if (this._autoScroll && !this._isTouch) this.targetY -= 0.15;  // constant upward creep
```
- The drift writes to the **same `targetY`** the user's drag writes to, so user input simply
  adds on top of / fights the drift — they share one target, blended by the `0.08` glide.
- Drift is **off on touch**. Speed `0.15` units/frame (≈ 9 u/s @60fps).

---

## 3. VELOCITY-DRIVEN CURVATURE (the signature — quoted)

Render the wall into an FBO, then draw a fullscreen quad through this post shader:
```glsl
uniform sampler2D uScene;
uniform float uStrength;     // sphere/barrel amount
uniform float uRadialBlur;   // zoom blur amount
#define SAMPLES <8 desktop / 4 special>
void main() {
  if (uStrength < 0.001 && uRadialBlur < 0.001) { gl_FragColor = texture2D(uScene, vUv); return; }
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  float rSphere = mix(r, sin(r * PI * 0.5), uStrength * 0.7);   // <-- barrel bulge
  vec2 uv = (r > 0.001) ? (c / r * rSphere) * 0.5 + 0.5 : vUv;
  uv = clamp(uv, 0.0, 1.0);
  // radial (zoom) blur, stronger toward edges
  vec2 dir = uv - vec2(0.5);
  float amt = dot(dir,dir) * uRadialBlur;   // dist^2 * strength
  vec4 acc = vec4(0.0);
  for (int i = 0; i < SAMPLES; i++) {
    float k = float(i) / float(SAMPLES - 1);
    acc += texture2D(uScene, uv - dir * k * amt);
  }
  gl_FragColor = acc / float(SAMPLES);
}
```
**Velocity → strength mapping** (eased every frame, in `postRender`):
```js
if (isTouch) { uStrength = 0; uRadialBlur = 0; }       // flat on touch
else {
  distTarget = Math.min(velocity / 75, 0.25);          // cap 0.25
  distStrength += (distTarget - distStrength) * 0.1;    // ease in/out
  uStrength.value = distStrength;
  const b = Math.min(velocity / 20, 0.07);              // blur cap 0.07
  radialBlur += (b - radialBlur) * 0.07;
  uRadialBlur.value = radialBlur;
}
renderer.setRenderTarget(null);
renderer.render(postScene, orthoCam);
```
- **Center** of the bulge = screen center (0.5, 0.5).
- Distortion **relaxes to near-flat at rest** (velocity→0 ⇒ strength→0 ⇒ early-out passthrough).
- The "motion blur" is this **radial zoom blur** (8 samples). **No chromatic aberration**
  exists in the shader — that was a reasonable guess but the source doesn't do it.
- FBO is created at `min(devicePixelRatio, 1)` scale (perf), linear filter, RGBA.

---

## 4. INFINITE WRAP (quoted)

- All tiles are packed (BSP/masonry split) into one rectangle of size `packW × packH`.
- **Each tile gets a 3×3 replica set** — for `O,S ∈ {-1,0,1}` (excluding 0,0) a clone mesh at
  `position(x + O*packW, y + S*packH)`. So every tile exists 9× in a 3×3 block.
- The whole `gridGroup` is offset by scroll, **modulo-wrapped** to the pack size:
```js
const a = scrollX - Math.round(scrollX / packW) * packW;
const n = scrollY - Math.round(scrollY / packH) * packH;
gridGroup.position.x = a;
gridGroup.position.y = -n;
```
- Result: a seamless, edgeless field with **no per-frame culling/recycling** — just the pack ×9.
  Cheap because the tile count is modest; the 3×3 guarantees coverage as it wraps.

---

## 5. TILES & ANIMATED TILES

- Each tile = `PlaneGeometry` + `ShaderMaterial`, **cover-fit** via `uRepeat/uOffset` computed
  from tile aspect vs image aspect (`rx,ry,ox,oy`).
- **Crossfade swap:** every tile has a `nextSwitchT` timer; on fire it loads a second texture
  into `uTexB` and tweens `uMix 0→1` (then promotes B→A). This periodic image-swap is what
  reads as "alive" across the wall.
- **Hover:** cyan edge glow `rgb(0.188,0.722,1.0)` (line `smoothstep(0.985,1.0)` + bloom +
  `sin(uHoverTime*3)` pulse), plus an optional grayscale mix `uGrayscale`. Raycast picks tiles.
- **Animated loops:** I did **not** find `<video>`/`VideoTexture`/`.mp4` in the playground
  bundle — the wall's motion is mostly the crossfade-swaps + the curvature. The specific
  looping art tiles (particle/glitch/paw) are likely separate effect-shader textures (the
  sibling `index.DTZ4osvG.js` holds elaborate per-effect shaders: a fluid "sumi-e" reveal, a
  pixel-cell paw effect, etc.) used elsewhere. **For our build we'll support per-tile looping
  `<video>` (VideoTexture)** as the practical way to get your animated tiles — flagged as an
  approximation of the original's mechanism.

## 6. SHIFT "LIGHTS OUT" (Game of Life)

- Not located in the bundles I pulled (no `shiftKey`/`conway`/`MEOW` hits in playground/Layout).
  The `fe` shader I found is the **exit pixel-dissolve** (per-cell `threshold = yNorm*(1-jitter)
  + rand*jitter`, `discard` until `uProgress` passes — a bottom-up pixelated wipe), not the
  cellular automata. Per the task this mode is **optional → I'll stub it** (keypress hook +
  counters scaffold) and note it, rather than guess the automata.

---

## 7. Frame loop order
```
render():  autoDrift -> ease scroll -> velocity -> camera zoom -> wrap gridGroup -> per-tile update
preRender(): renderer.setRenderTarget(fbo); clear
(scene renders to fbo)
postRender(): set uStrength/uRadialBlur from velocity; render postScene(quad) to screen
dt clamped to 50ms.
```

---

## 8. Our build plan (stack: existing Vite + React + TS + Three.js)

Self-contained `<PlaygroundWall/>` mirroring the original's structure:
```
PlaygroundWall.tsx     // React mount + reduced-motion/touch fallback
wall/Wall.ts           // scene, gridGroup, pack, 3x3 replicas, wrap, FBO + post pass
wall/Tile.ts           // textured quad, cover-fit, crossfade, hover
wall/Controls.ts       // pointer drag -> target deltas, velocity, auto-drift
wall/postShader.ts     // the sphere-warp + radial-blur fullscreen shader
playgroundItems.ts     // YOUR config array (one source of truth)
```
**Tile config** (room for the "Beyond Code" blog idea — caption/coords/people for a later
hover or click reveal):
```ts
type PlaygroundItem = {
  src: string;            // image or video url
  type?: "image" | "video";
  caption?: string;
  coords?: [number, number];
  people?: string[];
  date?: string;
};
```
**Matched exactly:** flat-grid + post-process sphere warp, `uStrength = ease(min(v/75,0.25),0.1)`,
`uRadialBlur = ease(min(v/20,0.07),0.07)`, the `0.08` pan glide + `0.4` velocity smoothing, the
`targetY -= 0.15` auto-drift sharing the target, the camera-zoom dolly, packW/packH + 3×3
replicas + modulo wrap, cover-fit tiles + crossfade + cyan hover.

**Approximations / choices (flagged):**
1. **Animated tiles via `<video>` (VideoTexture)** rather than the original's effect-shaders —
   practical, lets you drop in real clips; off-screen videos paused, capped concurrent plays.
2. **SHIFT Game-of-Life stubbed** (not found in bundle) — keypress + counters scaffolded, easy
   to flesh out later if you want it.
3. **No chromatic aberration** (original doesn't have it).
4. **Touch / reduced-motion fallback:** curvature off (`uStrength=0`), auto-drift off, plain 2D
   drag/scroll — exactly what the original does on touch.
5. Pack layout: I'll use a simple masonry/row pack (the original uses a BSP split); visually
   equivalent edgeless field, simpler to reason about. Can match BSP if you want it identical.
