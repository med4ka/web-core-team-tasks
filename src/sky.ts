// Sunset sky palette: the single source for the WebGL sky plane and clouds.
// Stops run top (0%) to bottom (100%) of the viewport; the same hex values are
// mirrored by the --sky-* tokens in styles/global.css. Keep both in sync.

export type SkyStop = { at: number; hex: string };

export const SKY_STOPS: readonly SkyStop[] = [
  { at: 0, hex: "#6B7DB3" },
  { at: 30, hex: "#C48FA8" },
  { at: 60, hex: "#F2A06A" },
  { at: 85, hex: "#F7C48B" },
  { at: 100, hex: "#FBE6C8" },
];

/** Canvas clear color; the sky plane covers it, so this is only a fallback. */
export const SKY_CLEAR = SKY_STOPS[2].hex;

/** Cloud tint: near-white warmed so the halftone does not read blue on orange. */
export const CLOUD_TINT = "#FFF1E0";

/** Warm shadow the halftone dots fall back to. */
export const CLOUD_SHADE = "#E4CBB4";

export function hexToRgb01(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
