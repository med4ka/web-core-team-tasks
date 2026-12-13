// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Paper-stage DOM driver: measures the sheet box; a click crumples, dragging
// the tool cuts/draws. Writes to src/scroll/paper.ts, read in useFrame in the canvas.

import { measureSheet, paper } from "./paper";

type ToolName = "pen" | "scissors";

const TOOL_NAMES: ToolName[] = ["pen", "scissors"];

export function startPaperStage() {
  const cleanups: (() => void)[] = [];

  for (let index = 0; index < 2; index += 1) {
    const el = document.querySelector<HTMLElement>(`[data-prompt-paper="${index}"]`);
    if (!el) continue;
    const sheet = paper.sheets[index];

    const measure = () => measureSheet(el, sheet);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(document.documentElement);
    measure();
    window.addEventListener("resize", measure);
    document.fonts.ready.then(measure);

    const onClick = () => {
      if (paper.anims[index].elapsed >= 0) return;
      paper.modes[index] = "crumple";
      paper.counters[index] += 1;
      el.setAttribute("aria-pressed", "true");
    };
    el.addEventListener("click", onClick);

    cleanups.push(() => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      el.removeEventListener("click", onClick);
    });
  }

  for (const name of TOOL_NAMES) {
    const el = document.querySelector<HTMLElement>(`[data-prompt-tool="${name}"]`);
    if (!el) continue;
    const state = paper.tools[name];

    const onEnter = () => {
      state.hovered = true;
    };
    const onLeave = () => {
      if (!state.dragging) state.hovered = false;
    };
    const onDown = (event: PointerEvent) => {
      event.preventDefault();
      state.hovered = true;
      state.dragging = true;
      state.pointerX = event.clientX;
      state.pointerY = event.clientY;
      state.startX = event.clientX;
      state.startY = event.clientY;
      state.travel = 0;
      // Initial offset so the tool does not jump to the pointer; the smoothed
      // position is written per frame to posX/posY.
      state.offsetX = state.posX - event.clientX;
      state.offsetY = state.posY - event.clientY;
      el.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!state.dragging) return;
      state.pointerX = event.clientX;
      state.pointerY = event.clientY;
      state.travel = Math.max(
        state.travel,
        Math.hypot(event.clientX - state.startX, event.clientY - state.startY),
      );
    };
    const onUp = (event: PointerEvent) => {
      if (!state.dragging) return;
      state.pointerX = event.clientX;
      state.pointerY = event.clientY;
      state.dragging = false;
      state.hovered = el.matches(":hover");
      if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    cleanups.push(() => {
      state.hovered = false;
      state.dragging = false;
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
