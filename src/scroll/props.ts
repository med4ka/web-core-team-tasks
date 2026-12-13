// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Hanging-prop progress store, written by the DOM drivers (Statement/Finale)
// and read in useFrame inside the three canvas. No React state, no re-renders.

export type PropAnchor = {
  /** element center, viewport px */
  x: number;
  y: number;
  /** element height, px (used by the skydiver for scale) */
  height: number;
  ready: boolean;
};

const anchor = (): PropAnchor => ({ x: 0, y: 0, height: 0, ready: false });

export const props = {
  statement: { briefcase: 0, dumpster: 0, exit: 0 },
  finale: { fall: 0, enter: 0 },
  anchors: {
    cost: anchor(),
    effort: anchor(),
    skydiver: anchor(),
  },
};

export const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

/** smoothstep: 0 at edge0, 1 at edge1. */
export const smoothstep = (edge0: number, edge1: number, x: number) => {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const measureAnchor = (el: Element | null, target: PropAnchor) => {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.width > 0 && r.height > 0) {
    target.x = r.left + r.width / 2;
    target.y = r.top + r.height / 2;
    target.height = r.height;
    target.ready = true;
  }
};
