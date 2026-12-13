// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

/* Procedural chart props (no binary assets). Each SVG doubles as the halftone
   mask, so shapes stay flat and alpha-tight. */

const INK = "#1f2322";
const PAPER = "#faf7f0";

const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  )}`;

export const chartArt = {
  /* hand-drawn question mark */
  asking: svg(
    426,
    768,
    `<path d="M104 258c0-96 50-160 118-160s120 62 120 140c0 66-36 104-80 140-30 26-44 48-44 88" fill="none" stroke="${INK}" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/><circle cx="222" cy="628" r="32" fill="${INK}"/>`,
  ),
  /* closed hardcover, spine to the left */
  reading: svg(
    497,
    768,
    `<rect x="62" y="46" width="374" height="676" rx="20" fill="${INK}"/><rect x="140" y="82" width="280" height="604" rx="4" fill="${PAPER}"/><rect x="62" y="46" width="54" height="676" rx="20" fill="${INK}"/><line x1="128" y1="70" x2="128" y2="698" stroke="${PAPER}" stroke-width="8"/><line x1="164" y1="122" x2="396" y2="122" stroke="${INK}" stroke-width="6" opacity="0.35"/><line x1="164" y1="152" x2="396" y2="152" stroke="${INK}" stroke-width="6" opacity="0.35"/>`,
  ),
  /* fountain pen, angled */
  writing: svg(
    600,
    400,
    `<g transform="translate(300 200) rotate(24)"><rect x="-236" y="-34" width="310" height="68" rx="22" fill="${INK}"/><rect x="-232" y="-48" width="104" height="12" rx="6" fill="${INK}"/><rect x="-38" y="-38" width="18" height="76" rx="4" fill="${PAPER}"/><path d="M-20-34 96-15 96 15-20 34Z" fill="${INK}"/><path d="M96-15 190 0 96 15Z" fill="${INK}"/><line x1="120" y1="0" x2="184" y2="0" stroke="${PAPER}" stroke-width="6"/><circle cx="112" cy="0" r="7" fill="${PAPER}"/></g>`,
  ),
};
