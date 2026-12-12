// Generator halftone gunung dari potret asli (public/mountain.png).
//
// Kenapa di-bake, bukan shader runtime:
//  - titik halftone harus punya ukuran yang tepat & stabil (3-5px di desktop);
//    shader WebGL per-frame menambah biaya compositing di footer.
//  - aset statis bisa diverifikasi piksel-per-piksel oleh probe `_shots/b17tone.mjs`.
//
// Dua varian, dua berkas:
//   left  -> public/mountain-halftone.png
//   right -> public/mountain-halftone-right.png  (sumber dicerminkan)
//
// Siluet TIDAK lagi hasil satu penempatan affine aset yang sama. Diukur
// (`_shots/b31det.mjs` + `_shots/b32prof.mjs`) bahwa tepi acuan tidak bisa
// ditiru skala+geser tunggal: lereng kiri acuan turun landai 0..470 px
// sedangkan asetnya menanjak tajam. Jadi tepi atas tiap aset DIPETAKAN ke
// profil acuan (`prof` di bawah), lalu tekstur foto di dalamnya dipetakan
// vertikal per kolom: tepi atas foto -> tepi atas profil, kaki foto -> kaki
// aset. Titiknya tetap dibangkitkan di ruang keluaran, jadi kisi 4px tidak
// ikut melar — hanya nadanya yang ikut foto.
//
// Pemakaian: node tools/halftone-mountain.mjs [left|right] [cell]

import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const SRC = path.resolve("public/mountain.png");
// Frame acuan pada 1440x900 dengan puncak terrain di y=0 (sama seperti
// `_shots/b31det.mjs`). Dipakai HANYA sebagai medan nada frekuensi-rendah:
// foto sumber tidak punya zona terang/gelap yang sejajar dengan acuan
// (salju di tepi atas foto, sedangkan acuan gelap di sana), jadi kurva nada
// global tidak bisa menutup selisihnya. Tekstur tetap dari foto.
const REF_IMG = path.resolve("_reference/shots/ref-12-100.png");
const VARIANT = process.argv[2] === "right" ? "right" : "left";
const CELL = Number(process.argv[3] ?? 4);

// Tepi atas gunung acuan, koordinat terrain (terrain top = 0), diukur
// `_shots/b32prof.mjs` dari `_reference/shots/ref-12-100.png` per 10px.
const REF = [
  [0, 224], [10, 218], [20, 210], [30, 204], [40, 199], [50, 195],
  [60, 187], [70, 181], [80, 169], [90, 158], [100, 142], [110, 129],
  [120, 120], [130, 112], [140, 104], [150, 94], [160, 89], [170, 74],
  [180, 64], [190, 52], [200, 40], [210, 35], [220, 28], [230, 28],
  [240, 32], [250, 43], [260, 49], [270, 61], [280, 71], [290, 74],
  [300, 104], [310, 107], [320, 115], [330, 124], [340, 137], [350, 141],
  [360, 147], [370, 155], [380, 175], [390, 187], [400, 204], [410, 232],
  [420, 252], [430, 282], [440, 287], [450, 304], [460, 320], [470, 340],
  [780, 351], [790, 351], [800, 351], [810, 351], [820, 351], [830, 351],
  [840, 351], [850, 351], [860, 351], [870, 351], [880, 351], [890, 349],
  [900, 330], [910, 316], [920, 300], [930, 285], [940, 272], [950, 259],
  [960, 251], [970, 238], [980, 227], [990, 217], [1000, 206], [1010, 195],
  [1020, 173], [1030, 157], [1040, 134], [1050, 107], [1060, 83], [1070, 63],
  [1080, 50], [1090, 35], [1100, 21], [1110, 11], [1120, 6], [1130, 0],
  [1440, 0],
];
const pick = (from, to) => REF.filter(([x]) => x >= from && x <= to);

const VARIANTS = {
  // Kotak tampil dalam px pada 1440x900, koordinat terrain. Dihitung dari
  // profil acuan: kiri terlihat di x 0..470, kaki kiri di luar layar.
  left: {
    out: path.resolve("public/mountain-halftone.png"),
    mirror: false,
    // Box dulu berhenti di x560, jadi lembah tengah x560..790 = langit polos.
    // Padahal acuan punya tinta di sana: strip y740..860 terukur L 117..155
    // sd ~50 (klon: L 233 sd 15 = latar halaman). Profil acuan juga menyebut
    // tepi atas lembah datar y~351 dari x470 sampai x780 (tabel REF melompat
    // 470 -> 780 justru karena garisnya datar). Jadi lembah itu gunung rendah
    // berkabut, bukan langit. Box diperpanjang ke x790 supaya menutupnya;
    // x772..790 menumpuk di bawah aset kanan (yang mulai mengisi di x772
    // dengan profil 356) jadi tidak ada jahitan.
    box: [-140, 20, 930, 920],
    // Bentuk acuan tetap, tapi tingginya dimampatkan 0.872 terhadap garis
    // lembah (y 356): puncak acuan y 28 -> y 68. Alasan: `box` mulai di y 20,
    // jadi y 28 cuma 8px dari baris 0 aset — puncak menempel tepi atas dan
    // terbaca sebagai potongan rata (`_shots/m02alpha.mjs`: 17 kolom baris 8
    // identik). Di y 68 puncak punya 48px ruang. Plato acuan [220,28]..[230,28]
    // diganti puncak runcing di x 226.
    // Kaki kiri turun landai ke garis lembah. Ujung kanan (x760..790) sedikit
    // di bawah profil aset kanan (y 359..361 vs 358) supaya tertutup rapi.
    prof: [
      [-140, 322],
      [0, 240.9], [10, 235.7], [20, 228.7], [30, 223.5], [40, 219.1],
      [50, 215.6], [60, 208.6], [70, 203.4], [80, 192.9], [90, 183.3],
      [100, 169.3], [110, 158.1], [120, 150.2], [130, 143.2], [140, 136.3],
      [150, 127.6], [160, 123.2], [170, 110.1], [180, 101.4], [190, 90.9],
      [200, 80.4], [210, 75.9], [219, 71.2], [226, 67.9], [233, 71],
      [240, 73.5], [250, 83.1], [260, 88.4], [270, 98.8], [280, 107.6],
      [290, 110.1], [300, 136.3], [310, 138.9], [320, 145.9], [330, 153.8],
      [340, 165.1], [350, 168.6], [360, 173.8], [370, 180.9], [380, 198.2],
      [390, 208.6], [400, 223.5], [410, 247.9], [420, 265.3], [430, 291.4],
      [440, 295.8], [450, 310.6], [460, 324.6], [470, 342],
      [500, 343.8], [560, 347.3], [620, 350.8], [680, 352.5], [730, 356],
      [760, 359], [790, 361],
    ],
    detail: 12,
    probes: [
      ["Ltop", 20, 150, 120, 120],
      ["Lmid", 120, 300, 200, 200],
      ["Lapex", 180, 60, 120, 120],
    ],
  },
  right: {
    out: path.resolve("public/mountain-halftone-right.png"),
    mirror: true,
    box: [740, -60, 820, 1100],
    // 740..771 langit (lembah), 772..1112 di balik kartu ungu (tepi kartu
    // y 350 -> profil 352..356 supaya tidak menyembul), 1130.. puncak.
    //
    // Tabel lama `...pick(900,1430), [1560,0]` berakhir `y=0` = baris atas aset
    // (box mulai `BY=-60`), dan karena `0 + 60 = baris 60` aset jatuh PERSIS di
    // tepi atas `.ground__terrain`, puncak kanan tampil sebagai garis rata
    // selebar 433 kolom (`_shots/m02alpha.mjs`). Acuan memang menabrak tepi
    // frame, tapi di panggung 900px itu terbaca sebagai potongan.
    // Sekarang puncak runcing di x 1345 dengan `y=60` = baris 120 aset: 120px
    // dari baris atas (syarat >= 40) dan 60px DI BAWAH tepi atas terrain, jadi
    // tidak ada piksel opak yang menyentuh tepi klip.
    prof: [
      [740, -1], [771, -1],
      [772, 356], [950, 355], [1112, 352],
      [1130, 352], [1150, 320], [1170, 286], [1190, 250], [1210, 214],
      [1230, 180], [1250, 148], [1270, 118], [1290, 94], [1310, 76],
      [1328, 65], [1345, 60], [1362, 67], [1380, 78], [1400, 94],
      [1425, 112], [1450, 132], [1480, 158], [1520, 190], [1560, 220],
    ],
    detail: 12,
    probes: [
      ["Rtop", 1150, 0, 180, 160],
      ["Rmid", 1180, 300, 180, 180],
    ],
  },
};

const CFG = VARIANTS[VARIANT];
const b64 = fs.readFileSync(SRC).toString("base64");
const refB64 = fs.readFileSync(REF_IMG).toString("base64");

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();

const TUNE = {
  PL: +(process.env.PL ?? 196),
  PD: +(process.env.PD ?? 150),
  RAD: +(process.env.RAD ?? 0.51),
  RP: +(process.env.RP ?? 0.28),
  EDGE: +(process.env.EDGE ?? 0.75),
  ANGR: +(process.env.ANGR ?? 16),
  ANGG: +(process.env.ANGG ?? 164),
  ANGB: +(process.env.ANGB ?? 135),
  PPR: +(process.env.PPR ?? 171),
  PPG: +(process.env.PPG ?? 171),
  PPB: +(process.env.PPB ?? 143),
  PBR: +(process.env.PBR ?? 142),
  PBG: +(process.env.PBG ?? 165),
  PBB: +(process.env.PBB ?? 82),
  IKR: +(process.env.IKR ?? 13),
  IKG: +(process.env.IKG ?? 13),
  IKB: +(process.env.IKB ?? 13),
  SPR: +(process.env.SPR ?? 0.02),
  LK0: +(process.env.LK0 ?? 0.14),
  LK1: +(process.env.LK1 ?? 0.52),
  IK0: +(process.env.IK0 ?? 13),
  IK1: +(process.env.IK1 ?? 0),
  IMIN: +(process.env.IMIN ?? 0.18),
};
const result = await page.evaluate(
  async ({ b64, refB64, CFG, CELL, TUNE }) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();

    const SW = img.naturalWidth;
    const SH = img.naturalHeight;
    const src = document.createElement("canvas");
    src.width = SW;
    src.height = SH;
    const sctx = src.getContext("2d", { willReadFrequently: true });
    sctx.drawImage(img, 0, 0);
    const sd = sctx.getImageData(0, 0, SW, SH).data;

    const lumAt = (x, y) => {
      const i = (y * SW + x) * 4;
      return 0.299 * sd[i] + 0.587 * sd[i + 1] + 0.114 * sd[i + 2];
    };

    // --- 1. matte ---------------------------------------------------------
    // Foto tanpa alpha (langit 255,255,255 pekat). Banjir dari tepi lewat
    // piksel putih; yang tak terjangkau = badan gunung (termasuk salju).
    const WHITE = 246;
    const sky = new Uint8Array(SW * SH);
    const stack = [];
    const pushIfSky = (x, y) => {
      const p = y * SW + x;
      if (sky[p]) return;
      if (lumAt(x, y) < WHITE) return;
      sky[p] = 1;
      stack.push(p);
    };
    for (let x = 0; x < SW; x++) {
      pushIfSky(x, 0);
      pushIfSky(x, SH - 1);
    }
    for (let y = 0; y < SH; y++) {
      pushIfSky(0, y);
      pushIfSky(SW - 1, y);
    }
    while (stack.length) {
      const p = stack.pop();
      const x = p % SW;
      const y = (p - x) / SW;
      if (x > 0) pushIfSky(x - 1, y);
      if (x < SW - 1) pushIfSky(x + 1, y);
      if (y > 0) pushIfSky(x, y - 1);
      if (y < SH - 1) pushIfSky(x, y + 1);
    }

    // Tepi atas foto per kolom: dipakai sebagai jangkar atas pemetaan vertikal.
    const sTop = new Int32Array(SW).fill(SH);
    for (let x = 0; x < SW; x++) {
      for (let y = 0; y < SH; y++) {
        if (!sky[y * SW + x]) {
          sTop[x] = y;
          break;
        }
      }
    }

    // --- 2. kanvas keluaran ----------------------------------------------
    const [BX, BY, OW, OH] = CFG.box;
    const out = document.createElement("canvas");
    out.width = OW;
    out.height = OH;
    const octx = out.getContext("2d", { willReadFrequently: true });
    const od = octx.createImageData(OW, OH);

    // --- 3. medan pucat (salju) -------------------------------------------
    // Dulu low-pass radius 9 sumber-px: terlalu sempit, jadi tambalan putih
    // kecil-kecil — di layar terbaca sebagai glitter, bukan zona pucat. Sekarang
    // bidang luminans diperkecil ke 120px (drawImage = kotak-rata) lalu
    // diinterpolasi bilinear: blur selebar ~1/6 lebar foto, landai, murah.
    const PW = 120;
    const PH = Math.max(8, Math.round((PW * SH) / SW));
    // Rata-rata HANYA dari piksel badan gunung. Versi lama memakai drawImage apa
    // adanya, jadi langit putih 255 ikut masuk: setiap tepi puncak jadi "pucat"
    // (ink turun, kertas terang). Itu sumber puncak klon jauh lebih terang dari
    // acuan (lum 134-154 vs 57-60).
    const psum = new Float64Array(PW * PH);
    const pcnt = new Uint32Array(PW * PH);
    for (let y = 0; y < SH; y++) {
      const gy = Math.min(PH - 1, Math.floor((y * PH) / SH));
      for (let x = 0; x < SW; x++) {
        if (sky[y * SW + x]) continue;
        // Rim anti-alias 1-2px di tepi siluet foto berwarna 233-246; kalau ikut
        // dirata-rata, bin teratas jadi "pucat" dan puncak klon terang.
        if (y - sTop[x] < 4) continue;
        const L = lumAt(x, y);
        if (L > 205) continue; // sisa halo putih / kertas, bukan salju
        const gx = Math.min(PW - 1, Math.floor((x * PW) / SW));
        const k = gy * PW + gx;
        psum[k] += L;
        pcnt[k]++;
      }
    }
    const pale = new Float32Array(PW * PH);
    for (let k = 0; k < pale.length; k++) pale[k] = pcnt[k] ? psum[k] / pcnt[k] : -1;
    // Sel kosong (langit murni) diisi dari tetangga valid, beberapa lintasan.
    for (let pass = 0; pass < 24; pass++) {
      let holes = 0;
      for (let k = 0; k < pale.length; k++) psum[k] = -1;
      for (let y = 0; y < PH; y++)
        for (let x = 0; x < PW; x++) {
          const k = y * PW + x;
          if (pale[k] >= 0) { psum[k] = pale[k]; continue; }
          let s = 0, n = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const yy = y + dy, xx = x + dx;
              if (yy < 0 || yy >= PH || xx < 0 || xx >= PW) continue;
              const v2 = pale[yy * PW + xx];
              if (v2 >= 0) { s += v2; n++; }
            }
          if (n) psum[k] = s / n;
          else { psum[k] = -1; holes++; }
        }
      pale.set(psum);
      if (!holes) break;
    }
    for (let k = 0; k < pale.length; k++) if (pale[k] < 0) pale[k] = 128;
    const paleLum = (sx, sy) => {
      const u = Math.min(PW - 1, Math.max(0, (sx / (SW - 1)) * (PW - 1)));
      const v = Math.min(PH - 1, Math.max(0, (sy / (SH - 1)) * (PH - 1)));
      const x0 = Math.floor(u), y0 = Math.floor(v);
      const x1 = Math.min(PW - 1, x0 + 1), y1 = Math.min(PH - 1, y0 + 1);
      const fx = u - x0, fy = v - y0;
      const l = (X, Y) => pale[Y * PW + X];
      return (
        l(x0, y0) * (1 - fx) * (1 - fy) +
        l(x1, y0) * fx * (1 - fy) +
        l(x0, y1) * (1 - fx) * fy +
        l(x1, y1) * fx * fy
      );
    };

    // --- 4. profil tepi atas ----------------------------------------------
    const profAt = (X) => {
      const p = CFG.prof;
      if (X <= p[0][0]) return p[0][1];
      if (X >= p[p.length - 1][0]) return p[p.length - 1][1];
      let i = 0;
      while (i < p.length - 2 && p[i + 1][0] < X) i++;
      const [x0, y0] = p[i];
      const [x1, y1] = p[i + 1];
      if (y0 < 0 || y1 < 0) return -1;
      return y0 + ((y1 - y0) * (X - x0)) / (x1 - x0);
    };
    const hash2 = (a, b) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const vnoise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf);
      const v = yf * yf * (3 - 2 * yf);
      const a = hash2(xi, yi), b = hash2(xi + 1, yi);
      const c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const smoothstep = (a, b, x) => {
      const t = clamp01((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };

    // --- 3b. medan nada acuan ---------------------------------------------
    // Luminans acuan dirapatkan ke 1/8 skala (kotak-rata), jadi hanya zona
    // besar yang diambil; detail tetap milik foto. Diinterpolasi bilinear.
    const RQ = 8;
    const refImg = new Image();
    refImg.src = "data:image/png;base64," + refB64;
    await refImg.decode();
    const RW = refImg.naturalWidth, RH = refImg.naturalHeight;
    const rw = Math.ceil(RW / RQ), rh = Math.ceil(RH / RQ);
    const rc = document.createElement("canvas");
    rc.width = rw; rc.height = rh;
    const rctx = rc.getContext("2d", { willReadFrequently: true });
    rctx.drawImage(refImg, 0, 0, rw, rh);
    const rd = rctx.getImageData(0, 0, rw, rh).data;
    const refLum = new Float32Array(rw * rh);
    for (let i = 0; i < refLum.length; i++) {
      refLum[i] = 0.299 * rd[i * 4] + 0.587 * rd[i * 4 + 1] + 0.114 * rd[i * 4 + 2];
    }
    const refLumAt = (px, py) => {
      const u = Math.min(rw - 1, Math.max(0, (px / RW) * rw - 0.5));
      const v = Math.min(rh - 1, Math.max(0, (py / RH) * rh - 0.5));
      const x0 = Math.floor(u), y0 = Math.floor(v);
      const x1 = Math.min(rw - 1, x0 + 1), y1 = Math.min(rh - 1, y0 + 1);
      const fx = u - x0, fy = v - y0;
      const L = (X, Y) => refLum[Y * rw + X];
      return (
        L(x0, y0) * (1 - fx) * (1 - fy) +
        L(x1, y0) * fx * (1 - fy) +
        L(x0, y1) * (1 - fx) * fy +
        L(x1, y1) * fx * fy
      );
    };
    // Balikkan model tampilan: luminans hasil -> ltEff. Kisi titik 4px tidak
    // pernah menutup rapat (sudut sel tetap kertas), jadi model maju harus
    // memuat kebocoran kertas. Diukur: ink=1 -> ~14% kertas, ink=0.85 -> ~21%.
    // Tanpa istilah ini seluruh nada keluar 8-24 luminans terlalu terang.
    // Kertas BERTINTA, bukan krem netral. Acuan: celah antar-titik tetap
    // berwarna (pita terang meanRGB 170,184,112 -> kroma 72; p25 kroma pita
    // tengah 115), jadi kroma tinggi tidak boleh bergantung pada titik saja.
    // Kertas lama (244,240,230, kroma 14) menahan p25 kroma di ~60.
    const PAPER_LUM = TUNE.PL;
    const PAPER_DARK = TUNE.PD;
    // Kertas ikut nada: lebih gelap di batu (PD ~140), pucat di salju/sky (PL ~205).
    // Diukur b68cell: kertas Rtop lum 142, Ltop 156, Lmid 174, Lapex 170.
    const paperMean = (t) => PAPER_DARK + (PAPER_LUM - PAPER_DARK) * smoothstep(0.0, 0.55, t);
    const fwdLum = (t) => {
      const ink = clamp01((0.76 - t) / 0.4);
      const leak = Math.min(0.75, TUNE.LK0 + TUNE.LK1 * (1 - ink));
      return paperMean(t) * leak + (TUNE.IK0 + TUNE.IK1 * t) * (1 - leak);
    };
    const tLut = new Float32Array(256);
    {
      let ti = 0;
      for (let l = 0; l < 256; l++) {
        while (ti < 1 && fwdLum(ti + 0.002) < l) ti += 0.002;
        const a = fwdLum(ti), b = fwdLum(Math.min(1, ti + 0.002));
        const f = b > a ? clamp01((l - a) / (b - a)) : 0;
        tLut[l] = Math.min(1, ti + 0.002 * f);
      }
    }

    // Tepi atas per kolom keluaran + gerigi halus 1-3px supaya tidak terbaca
    // sebagai poli-garis 10px hasil pengukuran.
    const topOut = new Float32Array(OW);
    for (let x = 0; x < OW; x++) {
      const t = profAt(BX + x + 0.5);
      if (t < 0) {
        topOut[x] = Infinity;
        continue;
      }
      const n =
        (vnoise((BX + x) / 41, 3.7) - 0.5) * 2.6 +
        (vnoise((BX + x) / 9.3, 8.3) - 0.5) * 1.7;
      topOut[x] = t + n - BY;
    }

    // --- 4b. baris opak pertama per kolom --------------------------------
    // Tabel `prof` diukur per 10px, jadi lerengnya berupa tangga: satu nilai
    // bisa bertahan puluhan kolom (mis. lembah [470,342]..[790,361] turun 1px
    // tiap 20 kolom). Itu yang terbaca sebagai "puncak dipotong rata", dan
    // `_shots/m02alpha.mjs` mengukurnya: 433 kolom berturut-turut mulai di
    // baris yang sama. Dua penjaga di sini:
    //  1. APEX_FLOOR: baris opak pertama tidak boleh < 40 di kolom mana pun,
    //     jadi ujung runcing selalu punya >= 40px ruang dari baris 0 aset.
    //  2. RUN_CAP: deret nilai identik dipotong di 4 kolom dengan geser +-1px.
    //     Bukan hiasan: tanpa ini siluet tetap punya segmen lurus > 6 kolom
    //     walau tabelnya sudah miring, karena pembulatan ke baris piksel.
    const RUN_CAP = 4;
    const APEX_FLOOR = 40;
    const topPx = new Int32Array(OW).fill(-1);
    for (let x = 0; x < OW; x++) {
      if (!Number.isFinite(topOut[x])) continue;
      topPx[x] = Math.max(APEX_FLOOR, Math.ceil(topOut[x] - 0.5));
    }
    for (let x = 0, run = 0; x < OW; x++) {
      if (topPx[x] < 0) { run = 0; continue; }
      if (x > 0 && topPx[x] === topPx[x - 1]) run++;
      else run = 1;
      if (run > RUN_CAP) {
        topPx[x] = Math.max(APEX_FLOOR, topPx[x] + (x % 2 ? 1 : -1));
        run = 1;
      }
    }

    // --- 5. raster --------------------------------------------------------
    // Acuan = TIGA layar halftone TERPISAH, satu per kanal. Diukur
    // `_shots/b118lattice.mjs` pada ref-12-100: pitch 7.3px, puncak
    // autokorelasi biner 16deg / 164deg / 135deg, bimodal 87-90%, endpoint
    // tinta ~13 NETRAL dan kertas 171/171/143. Jadi warna keluar dari rosette
    // antar layar, bukan dari tinta berwarna di atas satu kisi (model lama:
    // kroma median 44 vs acuan 117 karena ketiga kanal sefase).
    const SCREEN = [TUNE.ANGR, TUNE.ANGG, TUNE.ANGB].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return { cos: Math.cos(a), sin: Math.sin(a) };
    });
    const PITCH = CELL;
    const k = SW / OW;
    const sampleLum = (sx, sy) => {
      const r = Math.max(1, Math.round(k * 0.5));
      let sum = 0, n = 0;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          sum += lumAt(
            Math.min(SW - 1, Math.max(0, sx + dx)),
            Math.min(SH - 1, Math.max(0, sy + dy)),
          );
          n++;
        }
      }
      return sum / n;
    };

    // Probe nada: kotak koordinat HALAMAN (sama dengan _shots/b39mask.mjs),
    // dikonversi ke ruang aset. Rata-rata ltEff/pale/ink per kotak supaya
    // penyebab puncak pucat bisa dibaca langsung, bukan ditebak.
    const probes = (CFG.probes ?? []).map(([n, px, py, pw, ph]) => ({
      n,
      x0: px - BX,
      y0: py - BY,
      x1: px - BX + pw,
      y1: py - BY + ph,
      s: [0, 0, 0, 0, 0],
      c: 0,
    }));
    const inProbe = (x, y) => {
      for (const p of probes) if (x >= p.x0 && x < p.x1 && y >= p.y0 && y < p.y1) return p;
      return null;
    };

    for (let y = 0; y < OH; y++) {
      for (let x = 0; x < OW; x++) {
        const t = topPx[x];
        if (t < 0) continue;
        // Alpha = siluet (profil), bukan kerapatan titik: batu tergelap tidak
        // boleh jadi lubang transparan. Tepi diberi 1px lembek.
        const edge = y - t;
        if (edge < 0) continue;
        const matte = edge < 1.5 ? 0.6 + 0.267 * edge : 1;

        // Kolom sumber: lurus (kiri) atau dicerminkan (kanan).
        const u = Math.min(SW - 1, Math.max(0, Math.round(((x + 0.5) * SW) / OW)));
        const sx = CFG.mirror ? SW - 1 - u : u;
        const s0 = sTop[sx];
        if (s0 >= SH - 2) continue;
        // Pemetaan vertikal per kolom: tepi atas foto -> tepi atas profil.
        const denom = OH - 1 - t;
        const syRaw = denom > 1 ? s0 + ((y - t) * (SH - 1 - s0)) / denom : s0;
        const sy = Math.min(SH - 1, Math.max(s0, Math.round(syRaw)));

        // Nada. ltEff = campuran nada lokal + medan pucat, supaya zona terang
        // mulus (acuan: zona pucat lum 170, bright 71%, dark 3.6%).
        // Detail foto: selisih lokal terhadap medan pucat foto. Amplitudo kecil
        // (CFG.detail) karena medan acuan sudah punya sebaran nada; detail
        // besar membuat sebaran jadi dwimodal (dark 73% vs acuan 59%,
        // mid 21% vs 40%).
        const pale = clamp01(paleLum(sx, sy) / 255);
        const l0 = clamp01(sampleLum(sx, sy) / 255);
        const targetLum = Math.min(246, Math.max(8, refLumAt(BX + x, BY + y) + (l0 - pale) * CFG.detail - 8));
        const ltEff = tLut[Math.round(targetLum)];

        // Tutupan titik: acuan batu atas nyaris 100% tertinta (bright 1-2%),
        // batu tengah ~83% (bright 17%), zona pucat ~20% (bright 71%).
        // Radius turunan: area titik = pi*k^2*v, jadi v = tutupan.
        const ink = Math.max(TUNE.IMIN, clamp01((0.76 - ltEff) / 0.4));
        if (edge >= 1.5) {
          const pr = inProbe(x, y);
          if (pr) {
            pr.s[0] += ltEff;
            pr.s[1] += pale;
            pr.s[2] += ink;
            pr.s[3] += targetLum;
            pr.s[4] += l0;
            pr.c++;
          }
        }
        // Endpoint NETRAL. Acuan: tinta 4-13 dan kertas 143-171 di ketiga
        // kanal (`b118lattice`), jadi kertas & tinta praktis kelabu. Warna
        // TIDAK berasal dari tinta berwarna, tapi dari rosette tiga layar
        // bersudut berbeda: satu piksel bisa tertinta di R, berkertas di G.
        // Kertas bergeser hue menurut nada: zona gelap netral-kekuningan
        // (171/171/143, kroma 28), zona terang zaitun pekat (142/165/82,
        // kroma 83 — diukur b68cell di pita terang acuan). Tanpa ini kroma
        // pita terang mentok ~100 padahal acuan 135.
        const kTint = smoothstep(0.45, 0.9, ltEff);
        const PP = [
          TUNE.PPR + (TUNE.PBR - TUNE.PPR) * kTint,
          TUNE.PPG + (TUNE.PBG - TUNE.PPG) * kTint,
          TUNE.PPB + (TUNE.PBB - TUNE.PPB) * kTint,
        ];
        const IK = [TUNE.IKR, TUNE.IKG, TUNE.IKB];
        const ppLum = 0.299 * PP[0] + 0.587 * PP[1] + 0.114 * PP[2];
        const ikMean = (IK[0] + IK[1] + IK[2]) / 3;
        const paperBase = paperMean(ltEff);
        const inkBase = TUNE.IK0 + TUNE.IK1 * ltEff;
        const paper = PP.map((p) => paperBase * (p / ppLum));
        const inkCol = IK.map((k) => inkBase * (k / ikMean));

        const i = (y * OW + x) * 4;
        let covR = 0, covG = 0, covB = 0;
        for (let c = 0; c < 3; c++) {
          const s = SCREEN[c];
          const uc = x * s.cos + y * s.sin;
          const wc = -x * s.sin + y * s.cos;
          const cellU = Math.floor(uc / PITCH);
          const cellW = Math.floor(wc / PITCH);
          const du = uc - (cellU + 0.5) * PITCH;
          const dw = wc - (cellW + 0.5) * PITCH;
          const jx = (hash2(cellU * 1.37 + 3.1 + c * 17.7, cellW * 2.11 + 9.4 + c * 5.3) - 0.5) * 0.62;
          const jy = (hash2(cellU * 2.73 + 5.7 + c * 9.1, cellW * 1.19 + 1.3 + c * 23.9) - 0.5) * 0.62;
          const duj = du - jx;
          const dwj = dw - jy;
          const dist = Math.sqrt(duj * duj + dwj * dwj);
          // Tutupan per kanal boleh digeser sedikit (TUNE.SPR) supaya rosette
          // punya arah warna, bukan cuma bintik acak.
          const v = clamp01(ink + TUNE.SPR * (c === 0 ? -1 : c === 1 ? 1 : 0));
          const radius = TUNE.RAD * PITCH * Math.pow(v, TUNE.RP);
          const cov = smoothstep(radius + TUNE.EDGE, radius - TUNE.EDGE, dist) * matte;
          if (c === 0) covR = cov;
          else if (c === 1) covG = cov;
          else covB = cov;
        }
        // Over per-kanal dengan endpoint netral: kroma keluar dari selisih
        // fasa antar layar, persis seperti cetak halftone tiga pelat.
        od.data[i] = Math.round(paper[0] * (1 - covR) + inkCol[0] * covR);
        od.data[i + 1] = Math.round(paper[1] * (1 - covG) + inkCol[1] * covG);
        od.data[i + 2] = Math.round(paper[2] * (1 - covB) + inkCol[2] * covB);
        od.data[i + 3] = Math.round(clamp01(matte) * 255);
      }
    }
    octx.putImageData(od, 0, 0);

    let opaque = 0;
    for (let i = 3; i < od.data.length; i += 4) if (od.data[i] > 8) opaque++;

    const previews = [];
    const crops = [
      ["peak", Math.round(OW * 0.3), Math.round(OH * 0.12), 380, 260],
      ["foot", Math.round(OW * 0.1), Math.round(OH * 0.7), 380, 260],
    ];
    for (const [name, cx, cy, cw, ch] of crops) {
      const p2 = document.createElement("canvas");
      p2.width = cw;
      p2.height = ch;
      const c2 = p2.getContext("2d");
      c2.imageSmoothingEnabled = false;
      c2.drawImage(out, cx, cy, cw, ch, 0, 0, cw, ch);
      previews.push({ name, dataUrl: p2.toDataURL("image/png") });
    }

    return {
      src: [SW, SH],
      out: [OW, OH],
      cell: CELL,
      alphaFraction: +(opaque / (OW * OH)).toFixed(4),
      probes: probes.map((p) => ({
        n: p.n,
        ltEff: +(p.s[0] / (p.c || 1)).toFixed(2),
        pale: +(p.s[1] / (p.c || 1)).toFixed(2),
        ink: +(p.s[2] / (p.c || 1)).toFixed(2),
        target: +(p.s[3] / (p.c || 1)).toFixed(0),
        l0: +(p.s[4] / (p.c || 1)).toFixed(2),
      })),
      // PNG bukan WebP: chroma subsampling 4:2:0 merata-ratakan warna titik 4px.
      dataUrl: out.toDataURL("image/png"),
      previews,
    };
  },
  { b64, refB64, CFG, CELL, TUNE },
);

const buf = Buffer.from(result.dataUrl.split(",")[1], "base64");
fs.writeFileSync(CFG.out, buf);
const previewDir = path.resolve("_shots/b16");
fs.mkdirSync(previewDir, { recursive: true });
for (const p of result.previews) {
  fs.writeFileSync(
    path.join(previewDir, `ht-${VARIANT}-${p.name}.png`),
    Buffer.from(p.dataUrl.split(",")[1], "base64"),
  );
}

console.log(
  JSON.stringify(
    {
      outFile: path.relative(process.cwd(), CFG.out),
      outKB: +(buf.length / 1024).toFixed(1),
      variant: VARIANT,
      src: result.src,
      out: result.out,
      cell: result.cell,
      alphaFraction: result.alphaFraction,
      probes: result.probes,
    },
    null,
    1,
  ),
);

await browser.close();
