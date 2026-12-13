// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Global scroll store, no React state: read in useFrame to avoid re-renders.
export const flight = {
  /** 0..1 page-wide scroll progress */
  progress: 0,
  /** 0..1 progress once .closing starts above the viewport */
  closingAt: 0.949,
  /** scrolled pixels */
  y: 0,
  /** viewport height, px */
  vh: 1,
};
