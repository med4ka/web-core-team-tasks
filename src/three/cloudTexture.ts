import * as THREE from "three";

/**
 * Sprite "awan cumulus" prosedural (bebas lisensi) — pengganti cloud-bank.png.
 *
 * Bentuk cumulus: DASAR DATAR (base ~v0.20) + gundukan di atasnya, tepi
 * berbulu. Langit tetap terlihat di atas & di antara awan.
 *
 * RGB = kecerahan (dipakai shader untuk posterisasi + halftone),
 * alpha = siluet berbulu (0 di bawah base → dasar rata).
 *
 * Tekstur 2:1 karena plane di-scale (1 × 0.5).
 */
export function makeCloudTexture(seed = 1, width = 1024): THREE.CanvasTexture {
  const height = Math.round(width / 2);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  const data = image.data;

  // --- PRNG deterministik ------------------------------------------------
  let s = (seed * 2654435761) >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // --- value noise -------------------------------------------------------
  const table = new Float32Array(256 * 256);
  for (let i = 0; i < table.length; i++) table[i] = rand();
  const at = (x: number, y: number) => table[((y & 255) << 8) | (x & 255)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise2 = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = smooth(x - xi);
    const yf = smooth(y - yi);
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * xf;
    const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * xf;
    return top + (bot - top) * yf;
  };
  const fbm = (x: number, y: number) => {
    let v = 0;
    let amp = 0.5;
    let freq = 1;
    for (let o = 0; o < 4; o++) {
      v += noise2(x * freq, y * freq) * amp;
      freq *= 2.17;
      amp *= 0.5;
    }
    return v;
  };
  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0: number, e1: number, v: number) => {
    const t = clamp01((v - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  // --- profil atas awan (cumulus) ---------------------------------------
  // Sprite 2:1 (lebar:tinggi) → lebar dalam u harus ~2x tinggi dalam v supaya
  // gumpalan terlihat GEMUK, bukan menara. Siluet = union max() dari gumpalan
  // (kembang kol), tiap gumpalan = union max() beberapa bulge → puncak bulat
  // berbenjol, dengan lembah dangkal di antaranya.
  type Bump = { cx: number; rx: number; amp: number };
  const base = 0.16; // v dasar rata (kaki awan)

  const clumps: { bumps: Bump[]; cx: number }[] = [];
  const want = 3 + Math.floor(rand() * 2); // 3–4 gumpalan gemuk
  let x = 0.06;
  while (clumps.length < want && x < 0.84) {
    const w = 0.24 + rand() * 0.14; // lebar gumpalan (u) → 0.48–0.76× tingginya
    const cx = Math.min(0.88, x + w / 2);
    const mid = 1 - Math.abs(cx - 0.5) * 2; // lebih tinggi di tengah
    const H = 0.20 + 0.16 * mid + rand() * 0.10;
    const bumps: Bump[] = [{ cx, rx: w * 0.46, amp: H }];
    const subs = 2 + Math.floor(rand() * 2);
    for (let k = 0; k < subs; k++) {
      bumps.push({
        cx: cx + (rand() - 0.5) * w * 0.62,
        rx: w * (0.22 + rand() * 0.16),
        amp: H * (0.62 + rand() * 0.30),
      });
    }
    clumps.push({ bumps, cx });
    x = cx + w / 2 + 0.005 + rand() * 0.03; // celah tipis
  }

  // profil edge per kolom (union gaussian) + wobble halus, lalu blur ringan.
  const profile = new Float32Array(width);
  for (let px = 0; px < width; px++) {
    const u = px / (width - 1);
    let h = 0;
    for (let i = 0; i < clumps.length; i++) {
      const cb = clumps[i].bumps;
      let local = 0;
      for (let j = 0; j < cb.length; j++) {
        const B = cb[j];
        const dx = (u - B.cx) / B.rx;
        const g = B.amp * Math.exp(-dx * dx);
        if (g > local) local = g;
      }
      if (local > h) h = local;
    }
    const wob = (fbm(u * 9.0, 3.1) - 0.5) * 0.05;
    profile[px] = base + Math.min(h, 0.66) + wob;
  }
  const blurR = Math.max(2, Math.round(width * 0.006));
  const smoothProfile = new Float32Array(width);
  for (let px = 0; px < width; px++) {
    let sum = 0;
    let cnt = 0;
    for (let k = -blurR; k <= blurR; k++) {
      const q = Math.min(width - 1, Math.max(0, px + k));
      sum += profile[q];
      cnt++;
    }
    smoothProfile[px] = sum / cnt;
  }

  const feather = 0.025;
  for (let py = 0; py < height; py++) {
    // v: 0 = bawah kanvas (dasar), 1 = atas (puncak); cocok dgn flipY bawaan
    const v = 1 - py / (height - 1);
    for (let px = 0; px < width; px++) {
      const u = px / (width - 1);
      const edge = smoothProfile[px];

      // alpha: padat di bawah edge, pudar di atasnya (tepi berbulu)
      let alpha = smoothstep(edge + feather, edge - feather, v);
      // dasar rata: pudar ke bawah base
      alpha *= smoothstep(base - feather, base + feather * 1.4, v);
      // ujung kiri/kanan memudar
      alpha *= smoothstep(0.02, 0.14, u) * smoothstep(0.98, 0.86, u);

      // luminansi: puncak hampir putih, badan lebih gelap (biar halftone muncul)
      const hn = clamp01((v - base) / Math.max(edge - base, 0.001)); // 0 dasar,1 puncak
      const shade = fbm(u * 6.0, v * 5.0);
      const fine = fbm(u * 26.0 + 11.3, v * 22.0 - 4.7);
      const light = clamp01(
        0.62 +
          0.34 * hn +
          (shade - 0.5) * 0.22 +
          (fine - 0.5) * 0.20 -
          0.06 * (1 - hn),
      );

      const i4 = (py * width + px) * 4;
      data[i4] = Math.round(255 * light);
      data[i4 + 1] = Math.round(255 * light);
      data[i4 + 2] = Math.round(255 * Math.min(1, light + 0.012));
      data[i4 + 3] = Math.round(255 * alpha);
    }
  }

  ctx.putImageData(image, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
