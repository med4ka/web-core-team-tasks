/* Aset paper stage. Kertas + dua sketsa masih prosedural (SVG), sedangkan
   dua alat memakai berkas PNG milik user di `public/`.

   Catatan kompromi: acuan memakai foto kertas + sketsa PNG; klon menggambar
   garis sendiri. Shader hanya butuh luminance sketsa, jadi latar putih. */

const INK = "#232424";
const CREAM = "#f5f0e2";
const RULE = "#b9c7d6";
const MARGIN = "#d9705f";

const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  )}`;

/** Kertas catatan bergaris — quad 1:1, isi penuh (alpha 1). */
function notePaper() {
  let rules = "";
  for (let y = 132; y < 1254; y += 46) {
    rules += `<line x1="70" y1="${y}" x2="1184" y2="${y}" stroke="${RULE}" stroke-width="2.2" opacity="0.75"/>`;
  }
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" viewBox="0 0 1254 1254">
      <rect width="1254" height="1254" fill="${CREAM}"/>
      <rect x="58" y="46" width="1138" height="1162" fill="#faf7ee"/>
      <rect x="52" y="40" width="1150" height="1174" fill="none" stroke="#e2d9c4" stroke-width="4"/>
      ${rules}
      <line x1="150" y1="46" x2="150" y2="1208" stroke="${MARGIN}" stroke-width="2.6" opacity="0.6"/>
    </svg>`,
  )}`;
}

/** Sketsa "kulkas" ala peserta — persegi tinggi, slot atas, dua bulatan. */
function fridgeSketch() {
  return svg(
    3000,
    4000,
    `<rect width="3000" height="4000" fill="#ffffff"/>
     <g fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">
       <path d="M980 560 q0 -120 120 -120 h800 q120 0 120 120 v2900 q0 120 -120 120 h-800 q-120 0 -120 -120 z"/>
       <rect x="1150" y="690" width="700" height="180" rx="60"/>
       <line x1="980" y1="1120" x2="2020" y2="1120"/>
       <path d="M1040 1500 h920" stroke-dasharray="30 26"/>
       <circle cx="1280" cy="1880" r="90"/>
       <circle cx="1660" cy="1880" r="90"/>
       <path d="M1080 2300 q160 -160 340 0 q160 160 340 0" />
       <path d="M1080 2700 h860"/>
       <path d="M1080 3000 h860" stroke-dasharray="26 22"/>
       <line x1="1980" y1="1340" x2="1980" y2="1700"/>
     </g>
     <path d="M760 3440 h1480" stroke="#e8e4dc" stroke-width="18" stroke-linecap="round"/>`,
  );
}

/** Sketsa "cegah membusuk" — toples bertutup + botol kecil + glyph panah. */
function foodSketch() {
  return svg(
    3000,
    4000,
    `<rect width="3000" height="4000" fill="#ffffff"/>
     <g fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">
       <path d="M1040 1340 h880 v1620 q0 130 -130 130 h-620 q-130 0 -130 -130 z"/>
       <rect x="1120" y="1160" width="720" height="190" rx="50"/>
       <path d="M1040 1330 h880"/>
       <path d="M1120 1740 q180 -140 380 0 q180 140 360 0"/>
       <path d="M1160 2020 h680" stroke-dasharray="28 24"/>
       <path d="M1160 2160 h680" stroke-dasharray="28 24"/>
       <circle cx="1260" cy="2480" r="80"/>
       <circle cx="1480" cy="2380" r="80"/>
       <circle cx="1710" cy="2480" r="80"/>
       <path d="M2140 2420 h360 l40 660 q6 130 -130 130 h-180 q-136 0 -130 -130 z"/>
       <path d="M2160 2330 h320 l26 100 h-372 z"/>
       <path d="M2200 2660 h260 M2200 2800 h260" stroke-dasharray="22 20"/>
       <circle cx="700" cy="2620" r="190"/>
       <path d="M700 2430 v-150 M700 2430 h210" />
       <path d="M870 2400 l70 30 -70 30" />
     </g>
     <path d="M700 3400 h1500" stroke="#e8e4dc" stroke-width="18" stroke-linecap="round"/>`,
  );
}

export const paperArt = {
  paper: notePaper(),
  fridge: fridgeSketch(),
  food: foodSketch(),
  /* Alat memakai berkas PNG milik user, bukan gambar prosedural. Warna asli
     dipertahankan: `toolFragmentShader` hanya menambah butir halftone tipis
     (`uHalftone`) dan cincin outline, tidak lagi memposterisasi. */
  pen: "/pulpen.png",
  scissors: "/gunting.png",
} as const;

/** Ukuran intrinsik — dipakai rasterisasi kanvas sebelum upload.
    Untuk aset PNG nilainya harus sama dengan dimensi berkas asli, kalau tidak
    `drawImage` akan menskalakan ulang dan butir halftone ikut melebur. */
export const paperArtSize = {
  paper: [1254, 1254],
  fridge: [3000, 4000],
  food: [3000, 4000],
  pen: [640, 640],
  scissors: [600, 600],
} as const;
