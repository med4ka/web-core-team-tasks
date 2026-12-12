# Elevation

**A scroll-driven essay about applied attention, built as a hand-made scrollytelling page.**

Built as a Web Core Team task for GDGoC.

[Live demo: URL TO BE ADDED]

Elevation is a single-page React site that carries one long-form essay through a sequence of scroll-linked scenes: a falling camera through a WebGL cloud field, halftone props that hang from the page, a paper stage you can crumple and cut, an animated probability chart, and a halftone mountain footer. There is no CMS, no backend, and no page router. The essay copy lives in one file, and the motion lives in small DOM drivers that write CSS custom properties and plain JavaScript state each frame.

## Screenshots

![Hero](docs/screenshot-hero.png)

![Mountains](docs/screenshot-mountains.png)

![Portrait](docs/screenshot-portrait.png)

The three images above are not in the repository yet. Add them under `docs/` with exactly these names.

## What Elevation Does

- **Locks the page until the intro finishes.** A preloader holds scroll, then plays a 1450 ms intro ramp and fades the masthead in.
- **Reveals prose word by word.** Each word gets its own opacity and blur value based on its line position and the scroll offset, so paragraphs resolve in reading order.
- **Flies a camera through a cloud field.** Two fixed WebGL canvases share one camera rig: an opaque background canvas with the sky plane and two cloud fields, and a transparent foreground canvas with two more cloud fields plus the props. Both canvases sit behind the text.
- **Hangs 3D props from sticky sections.** A briefcase, a dumpster, and a parachuting figure are drawn on planes inside the foreground canvas and positioned from measured DOM anchors, so the 3D objects track real text.
- **Turns a paper stage into an interaction.** Two paper sheets respond to click (crumple) and to dragging a pen or scissors across them (cut or draw), with the tool following the pointer.
- **Animates a probability bar.** Candidate bars fill cumulatively on scroll, percentage labels count up, and hovering or focusing a candidate swaps the highlighted word in the heading.
- **Draws a hand-made chart.** Three SVG lines (asking, reading, writing) draw themselves as the figure enters the viewport, with icon heads that ride the line ends.
- **Fans out a set of artifact cards.** Five artifact images plus the portrait are positioned every frame from the portrait's bounding box and spread into a fan as the section scrolls, each with a CSS halftone dot overlay masked by its own image.
- **Spawns cards from a spectrum slider.** Dragging between "too familiar" and "too radical" throws new cards into the page, with a different pool per side.
- **Composes a halftone mountain footer.** Two baked halftone PNGs form the left and right massifs, with sky, clouds, haze, and a band at the base, plus a parallax offset driven by footer position.
- **Shows a scrolling altitude readout.** A fixed HUD counts down from 30,000 ft against total page scroll.

## What's Deliberately Simplified

- **No backend.** The contact form and the subscribe button in the footer card are front-end only: submitting the form sets a local "sent" state and nothing leaves the browser. No email service, no server. The email field relies on the browser's built-in `required` and `type="email"` checks.
- **The mountain assets are baked offline, not generated at runtime.** `tools/halftone-mountain.mjs` rasterises the source photo into two halftone PNGs and writes them into `public/`. The page only ever loads the finished PNGs.
- **That bake depends on unpublished reference material.** The script uses `_reference/shots/ref-12-100.png` as a low-frequency tone field and a silhouette profile. `_reference/` is excluded from this repository, so the script cannot run from a fresh clone as-is.
- **Several illustrations are drawn procedurally instead of sourced as photos.** Paper sheets, sketches, the briefcase, the dumpster, the parachutist, the chart icons, and the spectrum cards are SVG data URIs built in code.
- **The essay copy is data, not code.** Brand, byline, and all prose live in `src/content/essay.ts`; nothing else hard-codes them, so the page can be re-pointed at different text without touching components.
- **Reduced motion is handled as a static fallback.** Drivers check `prefers-reduced-motion` and jump to end states rather than playing shorter animations.
- **No automated test suite.** Correctness was checked manually with type checking, a production build, and a set of local screenshot probes that are not part of this repository.

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI | React 19 (`react`, `react-dom`) |
| 3D and shaders | three.js 0.186, @react-three/fiber 9 |
| Language | TypeScript 5.9 (strict, `noEmit`) |
| Build | Vite 7, `@vitejs/plugin-react` |
| Styling | Hand-written CSS in `src/styles`, driven by custom properties |
| Type | Fraunces, Inter Tight, JetBrains Mono via Google Fonts |
| Asset baking (dev only) | `puppeteer-core` driving a local Chrome install |

## Architecture

Scroll is the only continuous input, apart from pointer events on the paper stage and the spectrum slider. The continuous work is split into small modules in `src/scroll/` that measure DOM elements and write either a CSS custom property on `<html>` or a field on a shared plain object (`flight`, `props`, `paper`). The 3D layer reads those values in `useFrame`. Per-frame scroll values never enter React state; only discrete events do, such as the spectrum slider position, the spawned cards, and the form's sent flag.

The render layers, back to front:

| Layer | z-index | What it holds |
| --- | --- | --- |
| `.flight-canvas--background` | 0 | Opaque sky plane and both background cloud fields |
| `.flight-canvas--foreground` | 4 | Transparent canvas: foreground clouds, statement props, skydiver, swans, paper stage |
| `.masthead` | 5 | Title block |
| Text sections (`.article-intro`, `.article-block`, `.statement`, `.finale`, `.imagination-chart`, `.probability`, `.prompt-split`, `.closing`) | 6 | Prose and interactive text scenes |
| `.ground` | 7 | Footer and the terrain stage |
| `.loewy-maya` | 8 | Card fan and MAYA quote |
| `.altitude-hud` | 10 | Fixed altitude readout |
| `.maya-spectrum` | 20 | Spectrum slider and spawned cards |
| `.preloader` | 100 | Intro cover |

Both canvases are `position: fixed`, full viewport height, and `pointer-events: none`. They mount the same camera component, which reads `flight.y` from the story driver. The foreground canvas is where DOM anchors matter: `src/scroll/propDrivers.ts` measures the statement tags and the finale heading, and `src/three/HangingProp.tsx` converts those boxes into world positions inside `useFrame`.

The halftone mountains are the only large binary art that is generated rather than drawn in code. `tools/halftone-mountain.mjs` finds the sky in the source photo, maps the photo's texture onto a measured silhouette profile column by column, and rasterises a halftone grid with a default cell pitch of 4 px into fixed-size canvases, producing `public/mountain-halftone.png` and `public/mountain-halftone-right.png`. CSS places them with exact `vw` and percentage boxes and sets `image-rendering: pixelated` so the dot grid stays crisp.

## Browser Support and Performance

**Requires JavaScript and WebGL 2.** The page is an empty `<div id="root">` until `src/main.tsx` mounts, and three.js r163 and later throw on a WebGL 1 context, so a browser without WebGL 2 cannot create the renderer. The 3D layer has no fallback of its own: no error boundary, no static substitute image, and no draw-on-canvas path in `src/`. The text, chart, probability bars, and footer are plain DOM and do not depend on the canvases.

**Modern CSS, no transpilation step.** There is no PostCSS or autoprefixer config, and Vite's build target is `es2022`. The stylesheets use `color-mix()`, `100svh`, `dvh` behind `@supports (height: 1dvh)`, and `animation-timeline: view()` behind `@supports` as a progressive enhancement for the closing block. Browsers that fail those feature queries fall back to the plain declarations.

**Reduced motion is honoured in both layers.** Nine modules in `src/` read `prefers-reduced-motion: reduce` at startup and take the static path (cloud wobble and grain off, word reveal set to final state, and so on), and six `@media (prefers-reduced-motion: reduce)` blocks in the stylesheets remove transitions and animations.

**Pointer and touch.** The paper tools and the spectrum slider use pointer events, with `setPointerCapture` on drag so a pointer can leave the element mid-gesture. CSS sets `touch-action: none` on the paper tool target and `touch-action: pan-y` on the slider, so dragging the tool does not scroll the page while dragging the slider still does. Every scroll listener is registered with `{ passive: true }`.

**Rendering budget.** Two fixed WebGL 2 contexts run at once: the background canvas caps device pixel ratio at 1.6 and the foreground at 1.5, both with antialiasing and `powerPreference: "high-performance"`. On a 1440x900 viewport the page is roughly 20,100 px tall, so the work is scroll-driven rather than timer-driven. The JavaScript ships as one chunk of about 1.26 MB (352 kB gzip) with no route-level splitting, because the site is a single page. The build reports the >500 kB chunk warning.

## Getting Started

Requires Node `^20.19.0` or `>=22.12.0` (the range Vite 7 declares) and npm.

```bash
npm install
npm run dev        # Vite dev server on http://localhost:5180
npm run typecheck  # tsc --noEmit
npm run build      # tsc --noEmit && vite build, output in dist/
npm run preview    # serve the production build
```

The dev server listens on port 5180, set in `vite.config.ts`. It is not a strict port, so Vite moves to the next free port if 5180 is taken.

To regenerate the mountain PNGs, run the bake script with the same CLI arguments it defines:

```bash
node tools/halftone-mountain.mjs left 4
node tools/halftone-mountain.mjs right 4
```

The first argument is the variant (`left` or `right`, default `left`) and the second is the halftone cell size in pixels (default `4`). Each run overwrites its output in `public/` and also writes preview crops into `_shots/b16/`. The script needs `puppeteer-core`, a local Chrome at the path hard-coded in `CHROME`, `public/mountain.png`, and `_reference/shots/ref-12-100.png`; that last file is not published, so the bake is a maintainer-only step. Individual tone constants can be overridden through environment variables such as `PL`, `PD`, `RAD`, `EDGE`, `LK0`, and `IK0`.

## Project Structure

```
src/
  main.tsx                 React root; imports both stylesheets
  App.tsx                  Page composition and driver startup
  content/essay.ts         All essay copy and section text
  lib/
    reveal.tsx             Word splitting and per-word scroll reveal
    cards.ts               Procedural SVG cards for the MAYA spectrum
    chartArt.ts            Procedural SVG icons for the chart
    paperArt.ts            Paper texture, sketches, tool image paths
    propArt.ts             Procedural SVG props (briefcase, dumpster, parachutist)
  scroll/
    flight.ts              Shared scroll store read by the 3D layer
    story.ts               Intro ramp, masthead, HUD, and footer parallax variables
    props.ts               Prop progress store and math helpers
    propDrivers.ts         Measures statement and finale anchors
    probability.ts         Probability bar and highlight driver
    paper.ts               Paper stage state
    paperDriver.ts         Pointer and click input for the paper stage
  sections/
    Prologue.tsx           Preloader, altitude HUD, masthead, intro, statement
    Body.tsx               Pilots, finale, chart, probability, chapters, paper split
    Epilogue.tsx           MAYA, spectrum, closing, footer
    LoewyFan.tsx           Halftone card fan around the portrait
  styles/
    global.css             Design tokens and base styles
    sections.css           All section layout, motion, and responsive rules
  three/
    CloudFlight.tsx        Canvas setup, camera rig, cloud fields
    cloudShaders.ts        Sky and cloud GLSL
    cloudTexture.ts        Seeded procedural cloud texture
    HangingProp.tsx        Statement props and parachutist
    PaperStage.tsx         Paper sheets and tools
    Goose.tsx              Swan sprites for the design-flight band
    paperShaders.ts        Paper and tool GLSL
    propShaders.ts         Prop, halo, and swan GLSL
    texture.ts             Shared texture helper and reduced-motion check

tools/
  halftone-mountain.mjs    Bakes the two mountain halftone PNGs with headless Chrome

public/
  favicon.svg              Site icon
  mountain.png             Source photo for the bake
  mountain-halftone.png    Baked left massif
  mountain-halftone-right.png  Baked right massif
  ortu.png                 Portrait used by the card fan and its halftone masks
  kereta.png               Card fan artifact
  mobil.png                Card fan artifact
  truck.png                Card fan artifact
  kulkas.png               Card fan artifact
  rokok.png                Card fan artifact
  Flying Swan.png          Swan sprite
  pulpen.png               Pen tool image
  gunting.png              Scissors tool image
  portrait.jpg             Unused

docs/                      README screenshots; add these three files
  screenshot-hero.png
  screenshot-mountains.png
  screenshot-portrait.png
```

## Credits and Inspiration

The visual and interaction direction is inspired by **Applied Imagination** by Pete Sena (https://applied-imagination.gpc.consulting/). That site is inspiration and a motion reference only; its markup, styles, and minified JavaScript are not part of this repository. The mechanism in several files was studied against the published bundle and rebuilt here: `src/lib/reveal.tsx`, `src/scroll/story.ts`, `src/scroll/probability.ts`, `src/scroll/props.ts`, `src/sections/LoewyFan.tsx`, `src/sections/Prologue.tsx`, `src/sections/Epilogue.tsx`, `src/styles/global.css`, `src/styles/sections.css`, `src/three/CloudFlight.tsx`, `src/three/cloudShaders.ts`, `src/three/HangingProp.tsx`, `src/three/PaperStage.tsx`, `src/three/paperShaders.ts`, `src/three/propShaders.ts`, `src/three/texture.ts`, `src/lib/paperArt.ts`, `src/lib/propArt.ts`, and `tools/halftone-mountain.mjs`.

The essay discusses the MAYA principle (most advanced yet acceptable) by Raymond Loewy; that is subject matter, not a borrowed asset.

The written essay, the site structure, and the procedural artwork were produced for this project.

AI-generated assets: [CONFIRM: which assets were generated with Gemini]

License: [TO BE DECIDED]

## Status

Working:

- Intro ramp, scroll lock, masthead reveal, and the altitude HUD.
- Word-by-word prose reveal with per-line measurement and blur.
- Both WebGL canvases: sky, four cloud bands, camera descent, and foreground/background depth.
- Statement props, parachutist, swan flight, and the paper stage with click-to-crumple and tool dragging.
- Probability bars, chart draw-on, MAYA card fan, spectrum slider, and the footer mountain composition.
- Responsive layout and a static fallback under `prefers-reduced-motion`.

Not done:

- The contact form and newsletter button do not send anything; there is no backend.
- No automated tests, no ESLint config, and no CI.
- The mountain bake cannot be reproduced from a fresh clone because its reference frame lives in `_reference/`.
- `public/portrait.jpg` is unreferenced and kept as-is.

---

*Built with React, TypeScript, Vite, three.js, and React Three Fiber.*
