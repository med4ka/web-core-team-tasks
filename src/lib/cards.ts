// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

/* Procedural spawn cards for the spectrum (no binary assets).
   Each entry renders as a data-URI SVG and is also reused as the halftone
   mask, so every shape is flat and alpha-tight. */

const INK = "#1f2322";
const PAPER = "#faf7f0";
const ACCENT = "#e0503a";
const YELLOW = "#f2b02e";
const PURPLE = "#7b3f8f";

const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  )}`;

export const cardArt = {
  /* ruled page + tick badge */
  minutes: {
    aspect: "3 / 4",
    art: svg(
      420,
      560,
      `<rect x="46" y="34" width="328" height="492" rx="14" fill="${PAPER}" stroke="${INK}" stroke-width="16"/>
       ${[0, 1, 2, 3]
         .map(
           (i) =>
             `<line x1="96" y1="${140 + i * 62}" x2="${330 - (i % 2) * 46}" y2="${140 + i * 62}" stroke="${INK}" stroke-width="14" stroke-linecap="round" opacity="${i > 3 ? 0.3 : 0.55}"/>`,
         )
         .join("")}
       <circle cx="318" cy="452" r="62" fill="${YELLOW}"/>
       <path d="M286 452 310 478 352 428" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  /* code brackets + spark */
  editor: {
    aspect: "4 / 3",
    art: svg(
      560,
      420,
      `<rect x="34" y="34" width="492" height="352" rx="18" fill="${PAPER}" stroke="${INK}" stroke-width="16"/>
       <path d="M196 128 128 210 196 292" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M364 128 432 210 364 292" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
       <line x1="308" y1="104" x2="252" y2="316" stroke="${ACCENT}" stroke-width="20" stroke-linecap="round"/>
       <path d="M470 78 486 44 502 78 536 94 502 110 486 144 470 110 436 94Z" fill="${YELLOW}"/>`,
    ),
  },
  /* speech bubble */
  chat: {
    aspect: "1 / 1",
    art: svg(
      440,
      440,
      `<path d="M74 66h292a36 36 0 0 1 36 36v168a36 36 0 0 1-36 36H196l-78 74v-74H74a36 36 0 0 1-36-36V102a36 36 0 0 1 36-36Z" fill="${PAPER}" stroke="${INK}" stroke-width="18" stroke-linejoin="round"/>
       <line x1="108" y1="150" x2="332" y2="150" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
       <line x1="108" y1="196" x2="332" y2="196" stroke="${PURPLE}" stroke-width="16" stroke-linecap="round"/>
       <line x1="108" y1="242" x2="256" y2="242" stroke="${INK}" stroke-width="16" stroke-linecap="round" opacity="0.5"/>`,
    ),
  },
  /* checklist + arrow */
  agent: {
    aspect: "3 / 1.6",
    art: svg(
      600,
      320,
      `<rect x="30" y="26" width="540" height="268" rx="18" fill="${PAPER}" stroke="${INK}" stroke-width="16"/>
       ${[0, 1, 2]
         .map(
           (i) =>
             `<rect x="76" y="${76 + i * 68}" width="38" height="38" rx="8" fill="${i < 2 ? PURPLE : "none"}" stroke="${INK}" stroke-width="12"/>
              <line x1="140" y1="${95 + i * 68}" x2="${360 - i * 40}" y2="${95 + i * 68}" stroke="${INK}" stroke-width="14" stroke-linecap="round" opacity="${i < 2 ? 0.75 : 0.35}"/>`,
         )
         .join("")}
       <path d="M470 160 506 160M506 160 484 138M506 160 484 182" fill="none" stroke="${ACCENT}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  /* workspace panel proposing an action */
  room: {
    aspect: "4 / 3",
    art: svg(
      560,
      420,
      `<rect x="34" y="34" width="492" height="352" rx="18" fill="${PAPER}" stroke="${INK}" stroke-width="16"/>
       <rect x="72" y="86" width="140" height="248" rx="10" fill="none" stroke="${INK}" stroke-width="12" opacity="0.5"/>
       <rect x="240" y="86" width="248" height="120" rx="10" fill="none" stroke="${INK}" stroke-width="12" opacity="0.5"/>
       <rect x="240" y="230" width="248" height="104" rx="52" fill="${PURPLE}"/>
       <circle cx="292" cy="282" r="16" fill="${PAPER}"/>
       <line x1="330" y1="282" x2="450" y2="282" stroke="${PAPER}" stroke-width="16" stroke-linecap="round"/>`,
    ),
  },
  /* two voices facing each other */
  colleague: {
    aspect: "1 / 1",
    art: svg(
      440,
      440,
      `<circle cx="140" cy="150" r="66" fill="${INK}"/>
       <path d="M36 366c0-58 46-104 104-104s104 46 104 104" fill="${INK}"/>
       <circle cx="310" cy="170" r="58" fill="${YELLOW}"/>
       <path d="M212 366c0-54 44-98 98-98s98 44 98 98" fill="${YELLOW}"/>
       <path d="M300 60h28l18-24v24h14a20 20 0 0 1 20 20v34a20 20 0 0 1-20 20h-60a20 20 0 0 1-20-20V80a20 20 0 0 1 20-20Z" fill="none" stroke="${ACCENT}" stroke-width="12" stroke-linejoin="round" transform="translate(-88 96)"/>`,
    ),
  },
  /* something without a name yet: dashed outline */
  unnamed: {
    aspect: "3 / 4",
    art: svg(
      420,
      560,
      `<path d="M210 62c92 0 158 70 158 156 0 62-32 100-32 152 0 42-24 92-58 118H142c-34-26-58-76-58-118 0-52-32-90-32-152C52 132 118 62 210 62Z" fill="none" stroke="${INK}" stroke-width="18" stroke-dasharray="34 26" stroke-linejoin="round"/>
       <circle cx="210" cy="238" r="42" fill="${ACCENT}"/>
       <line x1="210" y1="330" x2="210" y2="420" stroke="${INK}" stroke-width="18" stroke-linecap="round" stroke-dasharray="30 24"/>`,
    ),
  },
};
