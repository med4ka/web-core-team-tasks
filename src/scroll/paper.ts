// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Shared paper-stage store: written by the DOM driver, read in useFrame. No React state.

export type PaperMode = "crumple" | "cut";

export type PaperSheet = {
  ready: boolean;
  /** absolute page position, px */
  centerX: number;
  centerY: number;
  width: number;
  height: number;
};

export type PaperAnim = {
  seen: number;
  elapsed: number;
  mode: PaperMode;
  inkReset: boolean;
};

export type PaperTool = {
  hovered: boolean;
  dragging: boolean;
  pointerX: number;
  pointerY: number;
  contactX: number;
  contactY: number;
  offsetX: number;
  offsetY: number;
  /** smoothed tool position, viewport px (written by useFrame) */
  posX: number;
  posY: number;
  travel: number;
  startX: number;
  startY: number;
};

const sheet = (): PaperSheet => ({ ready: false, centerX: 0, centerY: 0, width: 0, height: 0 });

const anim = (): PaperAnim => ({ seen: 0, elapsed: -1, mode: "crumple", inkReset: false });

export const tool = (): PaperTool => ({
  hovered: false,
  dragging: false,
  pointerX: 0,
  pointerY: 0,
  contactX: 0,
  contactY: 0,
  offsetX: 0,
  offsetY: 0,
  posX: 0,
  posY: 0,
  travel: 0,
  startX: 0,
  startY: 0,
});

export const paper = {
  sheets: [sheet(), sheet()] as [PaperSheet, PaperSheet],
  anims: [anim(), anim()] as [PaperAnim, PaperAnim],
  tools: { pen: tool(), scissors: tool() },
  /** click/cut counter; the paper stage reacts when it increments. */
  counters: [0, 0] as [number, number],
  modes: ["crumple", "crumple"] as [PaperMode, PaperMode],
};

export const measureSheet = (el: Element | null, target: PaperSheet) => {
  if (!el) return;
  const r = el.getBoundingClientRect();
  target.ready = r.width > 0 && r.height > 0;
  if (!target.ready) return;
  target.centerX = r.left + r.width / 2;
  target.centerY = r.top + window.scrollY + r.height / 2;
  target.width = r.width;
  target.height = r.height;
};
