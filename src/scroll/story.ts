// Driver pembukaan: satu loop rAF menulis variabel CSS masthead + HUD.
// Rumus diambil dari acuan (bundle @1032694) supaya rasa reveal-nya sama.

import { flight } from "./flight";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const band = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);

export const story = {
  /** progres pemuatan pembukaan 0..1 */
  load: 0,
};

let rampStart = 0;

/** Dipanggil saat preloader selesai: mulai ramp 1450 ms. */
export function beginStory() {
  if (rampStart === 0) rampStart = performance.now();
}

export function startStoryDriver() {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // tulis hanya kalau nilainya berubah, supaya idle tidak invalidasi style
  const cache: Record<string, string> = {};
  const put = (key: string, value: string) => {
    if (cache[key] === value) return;
    cache[key] = value;
    root.style.setProperty(key, value);
  };

  let load = reduce || window.scrollY > 8 ? 1 : 0;
  let current = 0;
  let world = 0;
  let target = 0;
  let worldTarget = 0;
  let lifted = false;
  let raf = 0;
  let last = performance.now();
  const mounted = last;

  let groundEl: HTMLElement | null = null;
  let closingEl: HTMLElement | null = null;
  let groundH = 0;

  const measure = () => {
    const masthead = document.querySelector<HTMLElement>(".masthead");
    groundEl = document.querySelector<HTMLElement>(".ground");
    closingEl = document.querySelector<HTMLElement>(".closing");
    groundH = groundEl?.offsetHeight ?? 0;
    const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    if (closingEl) {
      flight.closingAt = clamp01(closingEl.offsetTop / max);
    }
    const top = masthead?.offsetTop ?? 0;
    const span = Math.max(
      (masthead?.offsetHeight ?? document.documentElement.scrollHeight) -
        window.innerHeight,
      1,
    );
    target = clamp01((window.scrollY - top) / span);
    worldTarget = window.scrollY / Math.max(window.innerHeight, 1);
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;

    if (reduce || window.scrollY > 8) {
      load = 1;
    } else if (rampStart > 0 && load < 1) {
      load = Math.min((now - rampStart) / 1450, 1);
    }

    const f = reduce ? 1 : 1 - Math.exp(-7 * dt);
    current += (target - current) * f;
    world += (worldTarget - world) * f;
    story.load = load;
    flight.y = world * window.innerHeight;
    flight.vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    flight.progress = max > 0 ? clamp01((world * window.innerHeight) / max) : 0;

    // jaring aman: kalau preloader tidak pernah memanggil beginStory
    if (rampStart === 0 && now - mounted > 3500) rampStart = now;

    if (!lifted && (load >= 0.62 || now - mounted > 6000)) {
      lifted = true;
      root.classList.add("is-revealed");
      root.classList.remove("is-locked");
    }

    const logo = easeOut(band(load, 0.42, 0.72));
    const dek = easeOut(band(load, 0.53, 0.84));
    const meta = easeOut(band(load, 0.65, 0.95));
    const cueLoad = easeOut(band(load, 0.76, 1));
    const dekExit = band(current, 0.42, 0.66);
    const metaExit = band(current, 0.54, 0.78);
    const cueExit = band(current, 0.03, 0.12);
    const track = easeOut(band(load, 0.28, 0.65));
    const labelIn = easeOut(band(load, 0.4, 0.72));
    const valueIn = easeOut(band(load, 0.52, 0.9));

    put("--masthead-logo-opacity", logo.toFixed(4));
    put("--masthead-logo-blur", `${((1 - logo) * 8).toFixed(2)}px`);
    put("--masthead-logo-scale", (0.96 + 0.04 * logo).toFixed(4));
    put("--masthead-dek-exit", dekExit.toFixed(4));
    put("--masthead-meta-exit", metaExit.toFixed(4));
    put("--masthead-dek-opacity", Math.min(dek, 1 - dekExit).toFixed(4));
    put("--masthead-dek-blur", `${((1 - dek) * 10 + 12 * dekExit).toFixed(2)}px`);
    put("--masthead-dek-y", `${((1 - dek) * 1.1 - 1.25 * dekExit).toFixed(3)}em`);
    put("--masthead-meta-opacity", Math.min(meta, 1 - metaExit).toFixed(4));
    put("--masthead-meta-blur", `${((1 - meta) * 9 + 10 * metaExit).toFixed(2)}px`);
    put("--masthead-meta-y", `${((1 - meta) * 0.8 - metaExit).toFixed(3)}em`);
    put("--masthead-scroll-load", cueLoad.toFixed(4));
    put("--masthead-scroll-exit", cueExit.toFixed(4));

    put("--elevation-track-load", track.toFixed(4));
    // Full opacity: solid ink at 58% measured 2.53:1 on the darkest sky stop.
    // Solid ink needs the label at 1.0 to clear 4.5:1 (4.60 on #6b7db3).
    put("--elevation-label-opacity", labelIn.toFixed(4));
    put("--elevation-value-opacity", valueIn.toFixed(4));
    put("--elevation-value-blur", `${((1 - valueIn) * 7).toFixed(2)}px`);

    const gTop = groundEl ? groundEl.getBoundingClientRect().top : Infinity;
    const vh = Math.max(window.innerHeight, 1);
    const cover = clamp01(1 - gTop / vh);
    put("--ground-cover", cover.toFixed(4));

    // Parallax gunung & awan. `--ground-cover` jenuh di 1 begitu kaki halaman
    // mencapai atas viewport, jadi tidak bisa dipakai sebagai penggerak
    // berkelanjutan. Di sini dipakai jarak tempuh penuh: dari puncak `.ground`
    // menyentuh dasar viewport (p=0) sampai kakinya keluar layar (p=1).
    //
    // Arah: halaman naik, jadi lapisan yang lebih jauh harus TERTINGGAL —
    // diberi offset Y positif (turun). Puncak kanan lebih jauh dari kiri
    // (60vw vs 54vw, ditarik -10vw), jadi bergerak lebih lambat: 0.062vh vs
    // 0.105vh. Awan adalah lapisan terdekat: offset negatif supaya naik lebih
    // cepat dari halaman, plus sedikit geser samping.
    //
    // PENTING: offset puncak DIBULATKAN ke piksel utuh. Titik halftone di aset
    // adalah grid 4px yang nyaris 1:1 dengan layar; translate pecahan memaksa
    // GPU meresample ulang layer dan bilinear itu menghapus saturasi titik
    // (terukur sat 68 di aset -> 49 di render). Awan boleh pecahan — dia
    // memang blur.
    const span = vh + groundH;
    const p = reduce ? 0 : clamp01((vh - gTop) / Math.max(span, 1));
    put("--peak-l", `${Math.round(p * vh * 0.062)}px`);
    put("--peak-r", `${Math.round(p * vh * 0.105)}px`);
    put("--cloud-y", `${(-p * vh * 0.16).toFixed(2)}px`);
    put("--cloud-x", `${(p * vh * 0.018).toFixed(2)}px`);

    raf = requestAnimationFrame(frame);
  };

  measure();
  raf = requestAnimationFrame(frame);
  window.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", measure);
    window.removeEventListener("resize", measure);
    root.classList.remove("is-revealed");
    for (const key of Object.keys(cache)) root.style.removeProperty(key);
  };
}