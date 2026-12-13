// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Intro driver: one rAF loop writes the masthead and HUD CSS variables.
// The reveal curve is ported so the feel matches the original.

import { flight } from "./flight";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const band = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);

export const story = {
  /** intro load progress 0..1 */
  load: 0,
};

let rampStart = 0;

/** Called when the preloader finishes: starts the 1450 ms ramp. */
export function beginStory() {
  if (rampStart === 0) rampStart = performance.now();
}

export function startStoryDriver() {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // write only when the value changes, so idle frames do not invalidate style
  const cache: Record<string, string> = {};
  const put = (key: string, value: string) => {
    if (cache[key] === value) return;
    cache[key] = value;
    root.style.setProperty(key, value);
  };

  let load = reduce || window.scrollY > 8 ? 1 : 0;
  let current = 0;
  let world = 0;
  let target = 0;
  let worldTarget = 0;
  let lifted = false;
  let raf = 0;
  let last = performance.now();
  const mounted = last;

  let groundEl: HTMLElement | null = null;
  let closingEl: HTMLElement | null = null;
  let groundH = 0;

  const measure = () => {
    const masthead = document.querySelector<HTMLElement>(".masthead");
    groundEl = document.querySelector<HTMLElement>(".ground");
    closingEl = document.querySelector<HTMLElement>(".closing");
    groundH = groundEl?.offsetHeight ?? 0;
    const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    if (closingEl) {
      flight.closingAt = clamp01(closingEl.offsetTop / max);
    }
    const top = masthead?.offsetTop ?? 0;
    const span = Math.max(
      (masthead?.offsetHeight ?? document.documentElement.scrollHeight) -
        window.innerHeight,
      1,
    );
    target = clamp01((window.scrollY - top) / span);
    worldTarget = window.scrollY / Math.max(window.innerHeight, 1);
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;

    if (reduce || window.scrollY > 8) {
      load = 1;
    } else if (rampStart > 0 && load < 1) {
      load = Math.min((now - rampStart) / 1450, 1);
    }

    const f = reduce ? 1 : 1 - Math.exp(-7 * dt);
    current += (target - current) * f;
    world += (worldTarget - world) * f;
    story.load = load;
    flight.y = world * window.innerHeight;
    flight.vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    flight.progress = max > 0 ? clamp01((world * window.innerHeight) / max) : 0;

    // safety net: in case the preloader never calls beginStory
    if (rampStart === 0 && now - mounted > 3500) rampStart = now;

    if (!lifted && (load >= 0.62 || now - mounted > 6000)) {
      lifted = true;
      root.classList.add("is-revealed");
      root.classList.remove("is-locked");
    }

    const logo = easeOut(band(load, 0.42, 0.72));
    const dek = easeOut(band(load, 0.53, 0.84));
    const meta = easeOut(band(load, 0.65, 0.95));
    const cueLoad = easeOut(band(load, 0.76, 1));
    const dekExit = band(current, 0.42, 0.66);
    const metaExit = band(current, 0.54, 0.78);
    const cueExit = band(current, 0.03, 0.12);
    const track = easeOut(band(load, 0.28, 0.65));
    const labelIn = easeOut(band(load, 0.4, 0.72));
    const valueIn = easeOut(band(load, 0.52, 0.9));

    put("--masthead-logo-opacity", logo.toFixed(4));
    put("--masthead-logo-blur", `${((1 - logo) * 8).toFixed(2)}px`);
    put("--masthead-logo-scale", (0.96 + 0.04 * logo).toFixed(4));
    put("--masthead-dek-exit", dekExit.toFixed(4));
    put("--masthead-meta-exit", metaExit.toFixed(4));
    put("--masthead-dek-opacity", Math.min(dek, 1 - dekExit).toFixed(4));
    put("--masthead-dek-blur", `${((1 - dek) * 10 + 12 * dekExit).toFixed(2)}px`);
    put("--masthead-dek-y", `${((1 - dek) * 1.1 - 1.25 * dekExit).toFixed(3)}em`);
    put("--masthead-meta-opacity", Math.min(meta, 1 - metaExit).toFixed(4));
    put("--masthead-meta-blur", `${((1 - meta) * 9 + 10 * metaExit).toFixed(2)}px`);
    put("--masthead-meta-y", `${((1 - meta) * 0.8 - metaExit).toFixed(3)}em`);
    put("--masthead-scroll-load", cueLoad.toFixed(4));
    put("--masthead-scroll-exit", cueExit.toFixed(4));

    put("--elevation-track-load", track.toFixed(4));
    // Full opacity: solid ink at 58% measured 2.53:1 on the darkest sky stop.
    // Solid ink needs the label at 1.0 to clear 4.5:1 (4.60 on #6b7db3).
    put("--elevation-label-opacity", labelIn.toFixed(4));
    put("--elevation-value-opacity", valueIn.toFixed(4));
    put("--elevation-value-blur", `${((1 - valueIn) * 7).toFixed(2)}px`);

    const gTop = groundEl ? groundEl.getBoundingClientRect().top : Infinity;
    const vh = Math.max(window.innerHeight, 1);
    const cover = clamp01(1 - gTop / vh);
    put("--ground-cover", cover.toFixed(4));

    // Mountain and cloud parallax. `--ground-cover` saturates at 1 once the page
    // footer reaches the top of the viewport, so it cannot drive a continuous
    // move. This uses full travel instead: from when the `.ground` peak touches
    // the bottom of the viewport (p=0) until its foot leaves the screen (p=1).
    //
    // Direction: the page moves up, so farther layers must lag — they get a
    // positive Y offset (downward). The right peak is farther than the left
    // (60vw vs 54vw, pulled -10vw), so it moves slower: 0.062vh vs 0.105vh. The
    // clouds are the nearest layer: a negative offset makes them rise faster than
    // the page, plus a small sideways shift.
    //
    // IMPORTANT: peak offsets are rounded to whole pixels. The halftone dots in
    // the asset form a 4px grid that is nearly 1:1 with the screen; a fractional
    // translate forces the GPU to resample the layer, and that bilinear pass
    // removes dot saturation (measured 68 in the asset -> 49 rendered). Clouds
    // may use fractions — they are meant to be blurry.
    const span = vh + groundH;
    const p = reduce ? 0 : clamp01((vh - gTop) / Math.max(span, 1));
    put("--peak-l", `${Math.round(p * vh * 0.062)}px`);
    put("--peak-r", `${Math.round(p * vh * 0.105)}px`);
    put("--cloud-y", `${(-p * vh * 0.16).toFixed(2)}px`);
    put("--cloud-x", `${(p * vh * 0.018).toFixed(2)}px`);

    raf = requestAnimationFrame(frame);
  };

  measure();
  raf = requestAnimationFrame(frame);
  window.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", measure);
    window.removeEventListener("resize", measure);
    root.classList.remove("is-revealed");
    for (const key of Object.keys(cache)) root.style.removeProperty(key);
  };
}