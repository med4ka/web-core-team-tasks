// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Portrait fan, DOM-based. Six halftone cards are positioned per frame from
// the `.loewy-maya__portrait` rect; the formula is converted from vh to DOM px.

import { useEffect, useRef } from "react";
import { mayaSticky } from "../content/essay";

type Item = {
  art: string;
  x: number;
  y: number;
  width: number;
  aspect: number;
  rotation: number;
  fanX: number;
  fanY: number;
  fanRotation: number;
  bust?: boolean;
};

const ITEMS: Item[] = [
  { art: "/kereta.png", x: 0.5, y: 0.55, width: 0.46, aspect: 3 / 2, rotation: -8, fanX: 0.319, fanY: -0.19, fanRotation: -4 },
  { art: "/truck.png", x: 0.5, y: 0.55, width: 0.34, aspect: 4 / 3, rotation: 7, fanX: 0.357, fanY: 0.14, fanRotation: 9 },
  { art: "/mobil.png", x: 0.5, y: 0.55, width: 0.34, aspect: 4 / 3, rotation: -8, fanX: -0.319, fanY: -0.139, fanRotation: -8 },
  { art: "/kulkas.png", x: 0.5, y: 0.55, width: 0.24, aspect: 3 / 4, rotation: 5, fanX: 0.379, fanY: 0.36, fanRotation: 7 },
  { art: "/rokok.png", x: 0.5, y: 0.55, width: 0.22, aspect: 1, rotation: -5, fanX: -0.319, fanY: 0.267, fanRotation: -7 },
  { art: "/ortu.png", x: 0.5, y: 0.5, width: 0.46, aspect: 3 / 4, rotation: 0, fanX: 0, fanY: 0, fanRotation: 0, bust: true },
];

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function LoewyFan() {
  const host = useRef<HTMLDivElement>(null);
  const cards = useRef<Array<HTMLImageElement | null>>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const frame = () => {
      const el = host.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const pw = rect.width;
        const f = rect.top;
        const m = f + rect.height;
        const enter = 1 - smoothstep(0.76, 1.04, f / vh);
        const exit = smoothstep(-0.06, 0.18, m / vh);
        const opY = clamp(Math.min(enter, exit), 0, 1);
        const fan = reduce ? 0.35 : 1 - smoothstep(-0.1, 0.86, f / vh);
        const mf = vw <= 767 ? 0.62 : 1;

        for (let i = 0; i < ITEMS.length; i++) {
          const card = cards.current[i];
          if (!card) continue;
          const it = ITEMS[i];
          const spread = fan * mf;
          const cx = pw * (it.x + it.fanX * spread);
          const cy = rect.height * (it.y + it.fanY * spread);
          const cw = pw * it.width;
          const rot = it.rotation + it.fanRotation * spread;
          card.style.left = `${cx}px`;
          card.style.top = `${cy}px`;
          card.style.width = `${cw}px`;
          card.style.height = `${cw / it.aspect}px`;
          card.style.transform = `translate(-50%, -50%) rotate(${rot}deg)`;
          card.style.opacity = `${opY}`;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="loewy-maya__portrait" data-loewy-canvas="true" ref={host}>
      {ITEMS.map((it, i) => (
        <span
          key={i}
          ref={(node) => {
            cards.current[i] = node as unknown as HTMLImageElement | null;
          }}
          className={`loewy-maya__card${it.bust ? " loewy-maya__card--bust" : ""}`}
          style={{ zIndex: it.bust ? 7 : i + 1 }}
        >
          <img src={it.art} alt="" draggable={false} />
          <span
            className="loewy-maya__card-halftone"
            style={{
              WebkitMaskImage: `url(${it.art})`,
              maskImage: `url(${it.art})`,
            }}
          />
        </span>
      ))}
      <p className="loewy-maya__caption">
        {mayaSticky.caption}
        <br />
        Ilustrasi.
      </p>
    </div>
  );
}