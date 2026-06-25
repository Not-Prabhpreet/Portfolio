# LIST-VIEW-SPEC.md
### Reverse-engineered spec of the pacomepertant.com "list" view + spiral/list toggle

> Companion to `CARD-ANIMATION-SPEC.md`. Same method: values quoted from the actual
> source — home route chunk `/_nuxt/BBsoHOxw.js` and its CSS `/_nuxt/index.D4O3qLO1.css`.
> I could not capture live hover screenshots (no interactive browser here), but I read the
> exact component logic + scoped CSS, which is more precise than screenshots. Your list
> screenshot confirms the resting layout.

---

## 0. How the page is wired

The home route renders three sibling pieces (the WebGL `<canvas>` lives one level up in the
layout and is shared):
```
<main>
  <LoaderTest/>      // preloader / entry gate  (relevant later — Loader section)
  <ProjectList/>     // the DOM list view (this spec)   data-v-80516469
  <Transition name="project-fade"><ProjectHover/></Transition> // the SPIRAL bottom pill  data-v-344a8251
</main>
```
- A Pinia store `useHomeViewStore()` holds `mode`, **default `"spiral"`** (`ref("spiral")`).
- A global `useHover()` store holds a boolean `hover` (true while the cursor is over the list).
- The toggle component `ProjectViewSwitch` (top-center) calls `setMode("spiral"|"list")` and,
  crucially, drives the WebGL too:
  - → `"spiral"`: `audio.play("spiral")` + `world.revealProjects()` (cards unfold back in)
  - → `"list"`:   `audio.play("list")`   + `world.hideProjects()`   (cards fold away)
- So a mode switch is a **cross-dissolve**: WebGL cards reveal/hide (staggered, from
  `CARD-ANIMATION-SPEC.md §5`) while the DOM list staggers in/out (below). Both visible
  briefly mid-transition.

---

## 1. LAYOUT (quoted CSS)

`.wrapper` (the list container):
```css
display:flex; flex-direction:column; align-items:center; text-align:center;
min-height:100vh; padding-block: calc(20vh - 60rem);   /* vertically centers the stack */
overflow-x:hidden; position:relative; width: <12 grid cols>;
```
`.project p` (each title):
```css
font-size: 60rem;            /* ~60px desktop; 40rem (~40px) under 900px */
font-weight: 500;
margin: 0; padding: calc(grid-gutter/2) 0;   /* vertical rhythm between titles */
cursor: pointer; pointer-events: auto;
transform-origin: top center;
transition: opacity .3s ease;
z-index: 10;
```
> Their `rem` is a viewport-scaled unit where `1rem ≈ 1px` at the design width, so read
> `60rem`≈60px, `40rem`≈40px, `330rem`≈330px, `12rem`≈12px. We'll use responsive `clamp()`.

A **vertical, horizontally + vertically centered stack of titles**, one per project, large
medium-weight type. Each title is a link to `/projects/<slug>`.

---

## 2. DEFAULT vs HOVER DIMMING (quoted CSS — the whole effect is CSS, no JS)

```css
/* rest: every title full opacity (default 1) */

@media (hover:hover) and (pointer:fine) {
  /* hovered title: instantly full-bright, no transition */
  .wrapper .project p:hover { opacity: 1; transition: none; }

  /* all OTHER titles fade down while any is hovered */
  .wrapper:has(.project p:hover) .project p:not(:hover) { opacity: .4; }
}
```
- **Active title opacity: `1`** (snaps bright instantly, `transition:none`).
- **Inactive titles opacity: `0.4`** (ease in over `.3s ease` via the base rule).
- Same text color throughout (white-ish); only **opacity** changes. No scale/weight/shift on
  the hovered item — it just stays bright while siblings dim. Implemented with `:has()`.
- JS side only plays a hover sound and sets the "currently hovered project" for the preview.

---

## 3. CURSOR-FOLLOWING PREVIEW (`UiCursorImage`, data-v-e208648f)

A small **`<img>`** preview (NOT video, NOT canvas) of the hovered project that trails the
cursor with damping, and keeps a short **stack/trail of recent thumbnails**.

**Element & CSS:**
```css
.cursor-wrapper { position:absolute; left:0; top:0; aspect-ratio:16/9; width:330rem(≈330px);
                  transform-origin:center; transition:opacity .3s var(--ease-expo-out);
                  pointer-events:none; z-index:0; }
.cursor-wrapper.hide { opacity:0; }
.cursor-image  { position:absolute; left:0; top:0; width:330px; aspect-ratio:16/9;
                 object-fit:cover; border-radius:12rem(≈12px); background:var(--bg-dark);
                 animation: fadeInScale .5s var(--ease-expo-out) forwards; }
@keyframes fadeInScale { 0%{opacity:0;transform:scale(0)} 100%{opacity:1;transform:scale(1)} }
```

**JS behavior (rAF loop, quoted logic):**
```js
o = {x,y}            // eased/displayed position
u = {x,y}            // target = cursor pos relative to <body>
l = 0                // eased scale
loop():
  o.x = lerp(o.x, u.x, 0.1);  o.y = lerp(o.y, u.y, 0.1);    // damped trailing, factor 0.1
  l   = (project != null) ? lerp(l, 1, 0.07) : lerp(l, 0.5, 0.07); // scale -> 1 active, 0.5 idle
  if (l <= 0.01 && project == null) images = [];           // cull trail when fully gone
wrapper.style.transform =
  `translate3d(${o.x}px, ${o.y}px, 0) translate(-25%, -75%) scale(${l})`;
```
- **Damped trailing**, not pinned: position eases to the cursor at `0.1`/frame.
- **Anchor:** `translate(-25%, -75%)` from the cursor → preview sits up-and-slightly-left,
  hovering above the cursor.
- **Trail:** on each new hovered project, push a clone (with a uuid key) into an array, **max
  5**, skip if same slug as last. Each pushed `<img>` runs the `fadeInScale` entry; old ones
  remain stacked until the array is culled when the cursor leaves (scale→~0). This creates the
  layered "deck of recent thumbnails" feel as you sweep across titles.
- **Source:** `urlFor(thumbnail).width(512)` — a 512px-wide image, displayed at ~330px/16:9.
- **Enter/exit:** wrapper opacity `.3s expo-out` + per-image `fadeInScale .5s expo-out`.

---

## 4. MODE TRANSITION (GSAP, from JS) + the toggle

**ProjectList enter/leave** (`<Transition :css="false">` driven by GSAP):
```js
onEnter: gsap.fromTo('.project',
  { y:-30, opacity:0, scaleY:.5 },
  { y:0, opacity:1, scaleY:1, duration:.5, ease:'power3.out', stagger:.05, delay:.2 });
onLeave: gsap.fromTo('.project',
  { y:0, opacity:1 },
  { y:50, opacity:0, scaleY:.5, duration:.3, ease:'power3.out', stagger:.05 });
```
- Entering list: titles drop in from `y:-30`, `scaleY .5→1`, staggered `.05`, after `.2s`.
- Leaving list: titles fall to `y:50`, fade + squash, staggered `.05`.
- Simultaneously the WebGL spiral runs `hideProjects()`/`revealProjects()` (staggered fold).

**Toggle (`ProjectViewSwitch`)** — top-center: two buttons `spiral` ● `list` with a dot
separator; the active one is highlighted (`.button.active`). Plays a switch sound.

---

## 5. Our build plan (stack: existing Vite + React + TS)

New structure (the spiral component stays; we add a parent + list):
```
ProjectsSection.tsx     // owns mode state, renders switch + spiral + list, manages transition
ViewSwitch.tsx          // top-center spiral/list toggle
ProjectList.tsx         // centered titles + dimming + CursorPreview
CursorPreview.tsx       // cursor-following <img> trail (rAF lerp)
projects.ts             // UNCHANGED — single source feeds both views
```
- `ProjectSpiral` gets an `active` prop; on `active=false` it calls the engine's hide
  (fold cards) and on `true` reveals — reusing the existing `reveal()/hide()` per plane.
- **Single data source:** both views map `projects` from `projects.ts`. No duplication.

**Matched exactly:** centered type stack, opacity-only dimming (active 1 / inactive 0.4,
`.3s ease`, hovered snaps via `transition:none`, `:has()` selector), cursor-trailing preview
(lerp 0.1 position, scale ease 0.07 → 1/0.5, `-25%/-75%` anchor, max-5 thumbnail trail,
fadeInScale entry, 16:9 ~330px, 12px radius), spiral-default-on-load, the staggered
mode transition.

**Approximations / choices (flagging up front):**
1. **GSAP vs CSS for the title stagger:** I'll do the stagger with CSS transitions +
   per-index `transition-delay` (cubic-bezier ≈ `power3.out`) to avoid pulling in GSAP yet.
   Visually equivalent; easy to swap to GSAP later if you want the exact curve.
2. **Image vs Sanity CDN:** original pulls `urlFor(...).width(512)`; we use your local
   `project.image` thumbnails. (Your current thumbs are ~square, not 16:9 — they'll be
   `object-fit:cover` cropped to 16:9 in the preview, same as the original handles it.)
3. **No sound** (consistent with the spiral decision).
4. **Touch / no-hover fallback (my choice):** on touch / `pointer:coarse`, the list shows
   **all titles at full opacity with no dimming and no cursor preview** — exactly what the
   reference does under 900px (it gates the hover effects behind `hover:hover`). Tapping a
   title navigates. (Alternative if you'd rather: show a small inline thumbnail beside each
   title on mobile — say the word.)
5. **Toggle styling** approximated to match (small uppercase, dot separator, active brighter);
   not pixel-identical since its scoped CSS wasn't needed for behavior.
