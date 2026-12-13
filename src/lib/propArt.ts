// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

/* Procedural hanging-prop cutouts. Transparent SVG used twice: as the
   halftone image AND as the border silhouette (alpha is read by the shader).
   No binary assets; everything is drawn here.

   Frame: the on-screen prop quad is always 0.75 aspect (width 0.75×height),
   while the source PNG has wide transparent margins so the content reads at
   only ±0.63 width and ±0.94 quad height. The SVG here mimics that margin:
   content is kept within x 115–505, y 24–776 of a 620×800 canvas. */

const INK = "#1f2322";
const PAPER = "#faf7f0";
const PURPLE = "#7b3f8f";
const DEEP_PURPLE = "#4a2456";
const ORANGE = "#ef7038";
const ORANGE_DEEP = "#c9552b";
const YELLOW = "#f2b02e";
const RED = "#e0503a";
const SKIN = "#e3bb95";

const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  )}`;

/** Intrinsic size per prop — used to rasterize the canvas before upload. */
export const propArtSize = {
  briefcase: [620, 800],
  dumpster: [620, 800],
  skydiver: [896, 1216],
} as const;

const CANOPY_LEFT = 115;
const CANOPY_RIGHT = 505;
const CANOPY_CENTER = (CANOPY_LEFT + CANOPY_RIGHT) / 2; // 310
const GORES = 5;

/* Umbrella canopy: domed inside (not a flat cap) with a scalloped lower edge
   and gore seams from peak to valley. Content width 390 (x 115–505). */
const canopy = (fill: string, shade: string, top: number, height: number) => {
  const bottom = top + height;
  const scallop = height * 0.17;
  const seg = (CANOPY_RIGHT - CANOPY_LEFT) / GORES;
  let edge = "";
  for (let i = 0; i < GORES; i += 1) {
    const x0 = CANOPY_RIGHT - seg * i;
    const x1 = x0 - seg;
    edge += ` Q ${(x0 + x1) / 2} ${bottom + scallop} ${x1} ${bottom}`;
  }
  let seams = "";
  for (let i = 1; i < GORES; i += 1) {
    const x = CANOPY_LEFT + seg * i;
    seams += `<path d="M${CANOPY_CENTER} ${top + 6} L ${x} ${bottom}" stroke="${INK}" stroke-width="3" opacity=".26"/>`;
  }
  return `
  <path d="M${CANOPY_LEFT} ${bottom} C ${CANOPY_LEFT + 4} ${top + height * 0.2} ${CANOPY_CENTER - 88} ${top} ${CANOPY_CENTER} ${top}
    C ${CANOPY_CENTER + 88} ${top} ${CANOPY_RIGHT - 4} ${top + height * 0.2} ${CANOPY_RIGHT} ${bottom}${edge} Z" fill="${fill}"/>
  <path d="M${CANOPY_LEFT + 26} ${top + height * 0.34} C ${CANOPY_LEFT + 70} ${top + height * 0.08} ${CANOPY_CENTER - 40} ${top + height * 0.02} ${CANOPY_CENTER + 10} ${top + height * 0.02}
    C ${CANOPY_CENTER - 60} ${top + height * 0.2} ${CANOPY_LEFT + 60} ${top + height * 0.5} ${CANOPY_LEFT + 34} ${bottom - scallop * 0.3} Z"
    fill="${shade}" opacity=".42"/>
  ${seams}`;
};

/* Three cords from the canopy valleys to the hang point. */
const ropes = (top: number, height: number, left: [number, number], mid: [number, number], right: [number, number]) => {
  const bottom = top + height;
  const seg = (CANOPY_RIGHT - CANOPY_LEFT) / GORES;
  const valleys = [CANOPY_LEFT + seg * 1.2, CANOPY_CENTER, CANOPY_RIGHT - seg * 1.2];
  return `
  <path d="M${valleys[0]} ${bottom} L ${left[0]} ${left[1]}" stroke="${INK}" stroke-width="5" fill="none"/>
  <path d="M${valleys[1]} ${bottom + 6} L ${mid[0]} ${mid[1]}" stroke="${INK}" stroke-width="5" fill="none"/>
  <path d="M${valleys[2]} ${bottom} L ${right[0]} ${right[1]}" stroke="${INK}" stroke-width="5" fill="none"/>`;
};

/* Gold coins spilling downward — used by the briefcase. */
const coins = (cx: number, cy: number) => {
  const drops: [number, number, number][] = [
    [-46, 0, 21],
    [24, 14, 23],
    [86, -6, 20],
    [-18, 58, 22],
    [52, 70, 21],
    [-70, 92, 18],
    [12, 122, 20],
    [-34, 152, 17],
    [44, 176, 16],
    [-8, 208, 14],
    [-52, 232, 12],
    [26, 252, 11],
  ];
  const discs = drops
    .map(([dx, dy, r]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="${r}"/>`)
    .join("");
  const shine = drops
    .slice(0, 6)
    .map(([dx, dy, r]) => `<ellipse cx="${cx + dx}" cy="${cy + dy - r * 0.3}" rx="${r * 0.5}" ry="${r * 0.24}"/>`)
    .join("");
  return `
  <g fill="${YELLOW}" stroke="${INK}" stroke-width="4">${discs}</g>
  <g fill="${PAPER}" opacity=".5">${shine}</g>`;
};

/* Tapered limb: polyline + per-point width → one closed path. Used for the
   skydiver so arms/legs narrow at the wrist/ankle instead of staying tubes. */
const limb = (
  points: readonly (readonly [number, number])[],
  widths: readonly number[],
) => {
  const edge = (side: 1 | -1) =>
    points.map(([x, y], i) => {
      const prev = points[i - 1] ?? points[i];
      const next = points[i + 1] ?? points[i];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      const off = (widths[i] / 2) * side;
      return `${(x + (-dy / len) * off).toFixed(1)} ${(y + (dx / len) * off).toFixed(1)}`;
    });
  return `M${edge(1).join(" L ")} L ${edge(-1).reverse().join(" L ")} Z`;
};

/* Freefall skydiver, arch pose seen from front-below. Drawn twice: an ink
   layer (union silhouette, thick outline) then the color layer on top, so
   limb joints do not show an ink line inside the body.

   The prop renders only ~170px tall on screen, so the anatomy stays chunky:
   wide limbs, few details, thin outer ink. Slim limbs let the ink swallow the
   color and the figure reads as a stick person. */
const skydiverFigure = (outline: boolean) => {
  const coat = outline ? INK : ORANGE;
  const deep = outline ? INK : ORANGE_DEEP;
  const line = outline ? 22 : 9;
  const parts = `
    <path d="${limb([[420, 688], [356, 866], [326, 1008]], [98, 78, 62])}" fill="${coat}" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round"/>
    <path d="${limb([[476, 688], [540, 866], [570, 1008]], [98, 78, 62])}" fill="${coat}" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round"/>
    <path d="${limb([[372, 400], [238, 494], [170, 612]], [78, 62, 50])}" fill="${coat}" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round"/>
    <path d="${limb([[524, 400], [658, 474], [734, 562]], [78, 62, 50])}" fill="${coat}" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round"/>
    <path d="M344 380 C 332 444 328 528 366 646 C 374 680 380 700 386 714 L 510 714 C 516 700 522 680 530 646 C 568 528 564 444 552 380 Z" fill="${coat}" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round"/>
    <circle cx="448" cy="256" r="122" fill="${coat}" stroke="${INK}" stroke-width="${line}"/>`;
  if (outline) return parts;

  return `${parts}
    <path d="M388 470 C 380 524 382 590 396 640" stroke="${INK}" stroke-width="7" opacity=".22" fill="none"/>
    <path d="M508 462 C 516 516 516 582 502 634" stroke="${INK}" stroke-width="7" opacity=".22" fill="none"/>
    <path d="M344 388 C 350 418 356 440 362 462 L 534 462 C 540 440 546 418 552 388 Z" fill="${deep}"/>
    <path d="M448 718 L 448 396" stroke="${INK}" stroke-width="8" opacity=".32"/>
    <path d="M378 392 L 518 706 M 518 392 L 378 706" stroke="${INK}" stroke-width="24" stroke-linecap="round"/>
    <rect x="410" y="492" width="76" height="58" rx="9" fill="${YELLOW}" stroke="${INK}" stroke-width="10" transform="rotate(-45 448 520)"/>
    <ellipse cx="352" cy="866" rx="52" ry="44" fill="${YELLOW}" stroke="${INK}" stroke-width="10"/>
    <ellipse cx="544" cy="866" rx="52" ry="44" fill="${YELLOW}" stroke="${INK}" stroke-width="10"/>
    <path d="M286 980 L 362 980 L 378 1048 Q 380 1082 344 1082 L 292 1082 Q 264 1082 268 1048 Z" fill="${INK}"/>
    <path d="M276 1058 L 374 1058" stroke="${PAPER}" stroke-width="8" opacity=".32"/>
    <path d="M610 980 L 534 980 L 518 1048 Q 516 1082 552 1082 L 604 1082 Q 632 1082 628 1048 Z" fill="${INK}"/>
    <path d="M620 1058 L 522 1058" stroke="${PAPER}" stroke-width="8" opacity=".32"/>
    <circle cx="170" cy="612" r="40" fill="${INK}"/>
    <circle cx="734" cy="562" r="40" fill="${INK}"/>
    <g transform="rotate(-14 782 480)">
      <rect x="712" y="372" width="140" height="216" rx="20" fill="${INK}"/>
      <rect x="726" y="392" width="112" height="156" rx="8" fill="${PAPER}" opacity=".92"/>
      <circle cx="782" cy="568" r="10" fill="${RED}"/>
    </g>
    <ellipse cx="448" cy="288" rx="74" ry="70" fill="${SKIN}"/>
    <path d="M338 258 C 350 152 546 152 558 258" stroke="${INK}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M362 296 C 384 380 512 380 534 296" stroke="${INK}" stroke-width="10" fill="none" opacity=".75"/>
    <circle cx="420" cy="276" r="8" fill="${INK}"/>
    <circle cx="476" cy="276" r="8" fill="${INK}"/>
    <path d="M428 314 Q 448 326 468 314" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
};

export const propArt = {
  /* open briefcase with a purple umbrella, spilled coins */
  briefcase: svg(
    620,
    800,
    `${canopy(PURPLE, DEEP_PURPLE, 24, 236)}
     ${ropes(24, 236, [232, 366], [310, 372], [388, 366])}
     <path d="M244 366 L 232 322 L 300 306 L 312 356 Z" fill="${PURPLE}"/>
     <path d="M250 360 L 242 328 L 296 315 L 305 354 Z" fill="${DEEP_PURPLE}" opacity=".7"/>
     <path d="M378 360 L 390 320 L 322 306 L 310 356 Z" fill="${PURPLE}"/>
     <path d="M372 354 L 381 326 L 327 315 L 318 354 Z" fill="${DEEP_PURPLE}" opacity=".7"/>
     <rect x="286" y="352" width="50" height="26" rx="12" fill="none" stroke="${INK}" stroke-width="11"/>
     <path d="M238 372 L 384 372 L 396 486 L 226 486 Z" fill="${INK}"/>
     <rect x="238" y="372" width="146" height="20" fill="${PURPLE}"/>
     <rect x="300" y="404" width="26" height="34" rx="5" fill="${YELLOW}"/>
     <rect x="226" y="462" width="170" height="24" fill="${INK}"/>
     <circle cx="264" cy="474" r="13" fill="${PURPLE}"/>
     <circle cx="360" cy="474" r="13" fill="${PURPLE}"/>
     ${coins(316, 500)}`,
  ),

  /* burning trash container with an orange umbrella */
  dumpster: svg(
    620,
    800,
    `${canopy(ORANGE, RED, 52, 208)}
     ${ropes(52, 208, [244, 452], [310, 462], [380, 452])}
     <path d="M186 456 C 150 392 206 356 178 300 C 240 342 244 402 226 456 Z" fill="${RED}"/>
     <path d="M262 462 C 232 372 300 332 276 250 C 344 300 350 380 320 462 Z" fill="${ORANGE}"/>
     <path d="M350 460 C 336 398 388 366 372 306 C 428 344 432 402 408 460 Z" fill="${YELLOW}"/>
     <path d="M228 460 C 214 416 242 394 230 360 C 266 386 268 422 254 460 Z" fill="${YELLOW}"/>
     <path d="M308 462 C 300 428 324 410 316 386 C 344 404 344 430 334 462 Z" fill="${PAPER}" opacity=".8"/>
     <path d="M170 470 L 462 470 L 476 512 L 158 512 Z" fill="${INK}"/>
     <path d="M164 512 L 470 512 L 492 668 L 142 668 Z" fill="${INK}"/>
     <rect x="182" y="536" width="270" height="14" fill="${PAPER}" opacity=".2"/>
     <rect x="196" y="600" width="242" height="14" fill="${PAPER}" opacity=".2"/>
     <path d="M196 620 L 204 662 M 300 620 L 302 662 M 404 620 L 396 662" stroke="${PAPER}" stroke-width="6" opacity=".18"/>
     <path d="M180 668 L 158 726 M 452 668 L 474 726" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>
     <circle cx="156" cy="738" r="17" fill="${INK}"/>
     <circle cx="476" cy="738" r="17" fill="${INK}"/>`,
  ),

  /* freefall skydiver holding a phone — used near the finale. Arch pose seen
     from the front; helmet, harness, two legs tapering into boots. */
  skydiver: svg(
    896,
    1216,
    /* ~7% margin per side so the border silhouette (offset -0.03/-0.035, scale
       1.075) renders as a thin rim, not a double shadow. */
    `<g transform="translate(448 608) scale(0.86) translate(-448 -608)">
       ${skydiverFigure(true)}
       ${skydiverFigure(false)}
     </g>`,
  ),
};
