// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Hanging-prop DOM driver: one rAF per section writes numbers to the shared
// object (src/scroll/props.ts) plus CSS tag vars; the canvas reads them.

import { measureAnchor, props, smoothstep } from "./props";

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

export function startStatementProps() {
  const section = document.querySelector<HTMLElement>(".statement");
  const sticky = section?.querySelector<HTMLElement>(".statement__sticky");
  const cost = section?.querySelector<HTMLElement>(".statement__tag--cost");
  const effort = section?.querySelector<HTMLElement>(".statement__tag--effort");
  if (!section || !sticky) return () => {};

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;
  let aText = "";
  let bText = "";

  const frame = () => {
    tick();
    raf = requestAnimationFrame(frame);
  };

  const tick = () => {
    const top = section.offsetTop;
    const n = Math.max(section.offsetHeight - (sticky.offsetHeight || window.innerHeight), 1);
    const i = window.scrollY - top;
    const r = clamp(i, 0, n);
    const screenY = (-(i - r) + window.innerHeight / 2) / window.innerHeight;
    const t = r / n;
    const compact = window.innerWidth <= 767;

    const tagAIn = compact ? 0.11 : 0.36;
    const tagAEnd = compact ? 0.23 : 0.6;
    const tagBIn = compact ? 0.2 : 0.5;
    const tagBEnd = compact ? 0.34 : 0.78;

    const briefcase = reduce
      ? +(t > tagAIn)
      : smoothstep(Math.max(0, tagAIn - 0.18), Math.max(0.01, tagAEnd - 0.04), t);
    const dumpster = reduce
      ? +(t > tagBIn)
      : smoothstep(Math.max(0, tagBIn - 0.18), Math.max(0.01, tagBEnd - 0.04), t);
    const exit = reduce
      ? +(screenY < -0.1)
      : Math.max(
          1 - smoothstep(-0.4, 0.1, screenY),
          compact ? smoothstep(0.6, 0.94, t) : 0,
        );

    props.statement.briefcase = briefcase;
    props.statement.dumpster = dumpster;
    props.statement.exit = exit;
    measureAnchor(cost ?? null, props.anchors.cost);
    measureAnchor(effort ?? null, props.anchors.effort);

    const nextA = briefcase.toFixed(3);
    const nextB = dumpster.toFixed(3);
    if (nextA !== aText) {
      aText = nextA;
      root.style.setProperty("--statement-tag-a", nextA);
    }
    if (nextB !== bText) {
      bText = nextB;
      root.style.setProperty("--statement-tag-b", nextB);
    }
  };

  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    root.style.removeProperty("--statement-tag-a");
    root.style.removeProperty("--statement-tag-b");
  };
}
export function startSkydiverProp() {
  const section = document.querySelector<HTMLElement>(".finale");
  const heading = section?.querySelector<HTMLElement>(".finale__heading");
  if (!section || !heading) return () => {};

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;

  const frame = () => {
    const span = Math.max(section.offsetHeight - window.innerHeight, 1);
    const r = clamp(window.scrollY - section.offsetTop, 0, span);
    props.finale.fall = reduce ? 0 : r / span;
    measureAnchor(heading, props.anchors.skydiver);
    /* `ready` doubles as the canvas render switch. A heading rect still has size
       far off-screen, so the 3D scale can grow huge and cover other sections.
       Turn it off when the finale is not visible. */
    const box = heading.getBoundingClientRect();
    props.anchors.skydiver.ready =
      box.height > 0 && box.bottom > -400 && box.top < window.innerHeight + 400;
    raf = requestAnimationFrame(frame);
  };

  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
