// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Probability driver: cumulative bar fill runs sequentially (not in parallel);
// a label appears once its segment fills, the percentage counts up, then the
// takeaway follows. Everything writes CSS vars on <html>, no React state.

import { clamp01, smoothstep } from "./props";

type Candidate = {
  index: number;
  word: string;
  share: number;
  drawn: number;
  seg: string;
  el: HTMLElement;
};

/** Bar progress window (tweak `probability-sequence`). */
const BAR_IN = 0;
const BAR_END = 0.42;
const TAKEAWAY_IN = 0.48;
const TAKEAWAY_END = 0.72;

export function startProbability() {
  const section = document.querySelector<HTMLElement>(".probability");
  const inner = section?.querySelector<HTMLElement>(".probability__inner");
  const sticky = section?.querySelector<HTMLElement>(".probability__sticky");
  const list = section?.querySelector<HTMLElement>(".probability__candidates");
  const accent = section?.querySelector<HTMLElement>("[data-probability-accent]");
  if (!section || !inner || !sticky || !list || !accent) return () => {};

  const items = Array.from(list.querySelectorAll<HTMLElement>("[data-probability-index]"));
  if (items.length === 0) return () => {};

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const candidates: Candidate[] = items.map((el, order) => {
    const style = getComputedStyle(el);
    return {
      index: Number(el.dataset.probabilityIndex ?? order),
      word: el.querySelector<HTMLElement>(".probability__candidate-word")?.textContent?.trim() ?? "",
      share: Number(el.dataset.probabilityShare ?? 0),
      drawn: Number(el.dataset.probabilityDrawn ?? 0),
      seg: style.getPropertyValue("--seg").trim(),
      el,
    };
  });

  const valueEls = candidates.map((c) => c.el.querySelector<HTMLElement>("[data-probability-value]"));

  /* Segment width: `share` on desktop, `drawn` below 900px. */
  const columnShares = () => {
    const compact = window.innerWidth < 900;
    return candidates.map((c) => (compact ? c.drawn : c.share));
  };

  let colsText = "";
  const applyColumns = () => {
    const shares = columnShares();
    const next = shares.join(",");
    if (next === colsText) return;
    colsText = next;
    shares.forEach((s, i) => root.style.setProperty(`--probability-col-${i}`, `${(100 * s).toFixed(2)}fr`));
  };

  /* Cache the last write so style is not flooded every frame. */
  const lastFill = candidates.map(() => -1);
  const lastValueIn = candidates.map(() => -1);
  const lastLabel = candidates.map(() => -1);
  const lastPercent = candidates.map(() => -1);
  let lastTakeaway = -1;

  const accentWord = (word: string, seg: string) => {
    if (accent.textContent === word) return;
    accent.textContent = word;
    accent.style.color = seg;
  };

  const setActive = (index: number) => {
    if (index < 0) {
      section.removeAttribute("data-probability-active");
      candidates.forEach((c) => c.el.removeAttribute("data-probability-on"));
      accentWord(candidates[0].word, candidates[0].seg);
      accent.style.removeProperty("color");
      return;
    }
    section.dataset.probabilityActive = String(index);
    candidates.forEach((c, i) => {
      if (i === index) c.el.setAttribute("data-probability-on", "true");
      else c.el.removeAttribute("data-probability-on");
    });
    accentWord(candidates[index].word, candidates[index].seg);
  };

  const bindings = items.map((el, order) => {
    const activate = () => setActive(order);
    el.addEventListener("pointerenter", activate);
    el.addEventListener("focus", activate);
    return { el, activate };
  });

  const reset = () => setActive(-1);
  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !list.contains(next)) reset();
  };
  list.addEventListener("pointerleave", reset);
  list.addEventListener("focusout", onFocusOut);

  const measure = () => ({
    sectionTop: section.offsetTop,
    span: Math.max(section.offsetHeight - sticky.offsetHeight, 1),
  });

  let raf = 0;

  const tick = () => {
    const { sectionTop, span } = measure();
    const progress = clamp01((window.scrollY - sectionTop) / span);
    const gate = reduce ? 1 : smoothstep(BAR_IN, BAR_END, progress);

    let cursor = 0;
    const shares = columnShares();

    for (let i = 0; i < candidates.length; i += 1) {
      const share = Math.max(shares[i], 0.001);
      /* Cumulative fill: segment i starts only after the previous one finishes. */
      const fill = reduce ? 1 : clamp01((gate - cursor) / share);
      cursor += share;

      const valueIn = reduce ? 1 : smoothstep(0.01, 0.12, fill);
      const label = reduce ? 1 : smoothstep(0.22, 0.68, fill);
      const percent = Math.round(100 * candidates[i].share * fill);

      if (Math.abs(fill - lastFill[i]) >= 0.002) {
        lastFill[i] = fill;
        root.style.setProperty(`--probability-fill-${i}`, fill.toFixed(4));
      }
      if (Math.abs(valueIn - lastValueIn[i]) >= 0.002) {
        lastValueIn[i] = valueIn;
        root.style.setProperty(`--probability-value-in-${i}`, valueIn.toFixed(3));
      }
      if (Math.abs(label - lastLabel[i]) >= 0.002) {
        lastLabel[i] = label;
        root.style.setProperty(`--probability-label-${i}`, label.toFixed(3));
      }
      if (percent !== lastPercent[i]) {
        lastPercent[i] = percent;
        const el = valueEls[i];
        if (el) {
          el.textContent = `${percent}%`;
          el.dataset.probabilityValue = String(percent);
        }
      }
    }

    const takeaway = reduce ? 1 : smoothstep(TAKEAWAY_IN, TAKEAWAY_END, progress);
    if (Math.abs(takeaway - lastTakeaway) >= 0.002) {
      lastTakeaway = takeaway;
      root.style.setProperty("--probability-takeaway-in", takeaway.toFixed(3));
    }

    raf = requestAnimationFrame(tick);
  };

  applyColumns();
  setActive(-1);
  window.addEventListener("resize", applyColumns);
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", applyColumns);
    list.removeEventListener("pointerleave", reset);
    list.removeEventListener("focusout", onFocusOut);
    bindings.forEach(({ el, activate }) => {
      el.removeEventListener("pointerenter", activate);
      el.removeEventListener("focus", activate);
    });
    for (let i = 0; i < candidates.length; i += 1) {
      root.style.removeProperty(`--probability-col-${i}`);
      root.style.removeProperty(`--probability-fill-${i}`);
      root.style.removeProperty(`--probability-value-in-${i}`);
      root.style.removeProperty(`--probability-label-${i}`);
    }
    root.style.removeProperty("--probability-takeaway-in");
    section.removeAttribute("data-probability-active");
    accent.style.removeProperty("color");
  };
}
