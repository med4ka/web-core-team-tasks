import { useRef, useState, type CSSProperties } from "react";
import {
  maya,
  mayaSticky,
  spectrum,
  afterMaya,
  closing,
  footer,
  meta,
} from "../content/essay";
import { ScrollReveal, splitWords } from "../lib/reveal";
import { cardArt } from "../lib/cards";
import { LoewyFan } from "./LoewyFan";

/* ------------------------------------------------------------------ */
/* Principle intro                                                     */
/* ------------------------------------------------------------------ */

export function Maya() {
  return (
    <section
      className="article-block article-block--continued article-block--maya"
      aria-label="Prinsip Habibie"
    >
      <span className="type-label article-block__label">{maya.label}</span>
      <ScrollReveal as="h2" className="article-block__heading">
        {splitWords(maya.heading)}
      </ScrollReveal>
      <div className="article-block__body">
        {maya.paragraphs.map((p) => (
          <ScrollReveal as="p" key={p.slice(0, 20)}>
            {splitWords(p)}
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Principle sticky quote                                              */
/* ------------------------------------------------------------------ */

export function MayaSticky() {
  return (
    <section className="loewy-maya" aria-label="Prinsip Habibie">
      <div className="loewy-maya__inner">
        <div className="loewy-maya__copy">
          <span className="loewy-maya__label">{mayaSticky.label}</span>
          <h2 className="loewy-maya__heading">
            <span>Mulai dari</span>
            <span>
              <em>akhir</em>, selesai
            </span>
            <span>di awal.</span>
          </h2>
          <p className="loewy-maya__dek">{mayaSticky.dek}</p>
        </div>
        <LoewyFan />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Spectrum (draggable)                                                */
/* ------------------------------------------------------------------ */

type Card = {
  name: string;
  note: string;
  pos: number;
  era: string;
  art: { aspect: string; art: string };
};

const cards: Card[] = [
  { name: "Notulen otomatis", note: "Rapat yang sama, ringkasan lebih rapi", pos: 0.06, era: "2019", art: cardArt.minutes },
  { name: "Copilot di editor", note: "Menulis kalimat yang sudah kamu pikirkan", pos: 0.2, era: "2021", art: cardArt.editor },
  { name: "Kotak percakapan", note: "Antarmuka baru, kebiasaan lama", pos: 0.34, era: "2022", art: cardArt.chat },
  { name: "Agen yang menyelesaikan tugas", note: "Bukan menjawab, tapi mengerjakan", pos: 0.52, era: "2024", art: cardArt.agent },
  { name: "Ruang kerja yang mengusulkan", note: "Sistem yang menanyakan masalahnya dulu", pos: 0.68, era: "2025", art: cardArt.room },
  { name: "Rekan yang punya pendapat", note: "Bukan alat, tapi lawan berpikir", pos: 0.82, era: "2026", art: cardArt.colleague },
  { name: "Perangkat yang belum ada namanya", note: "Belum ada bentuk, sudah ada kebutuhan", pos: 0.94, era: "—", art: cardArt.unnamed },
];

const familiarCards = cards.filter((card) => card.pos < 0.5);
const radicalCards = cards.filter((card) => card.pos >= 0.5);

type Spawn = {
  id: number;
  side: "familiar" | "radical";
  card: Card;
  left: number;
  top: number;
  size: number;
  driftX: number;
  liftY: number;
  fallY: number;
  rotation: number;
  endRotation: number;
};

export function Spectrum() {
  const [value, setValue] = useState(50);
  const [spawns, setSpawns] = useState<Spawn[]>([]);
  const [spent, setSpent] = useState(false);
  const markerRef = useRef<HTMLSpanElement>(null);
  const prevValue = useRef(value);
  const familiarCursor = useRef(0);
  const radicalCursor = useRef(0);
  const nextId = useRef(0);

  const p = value / 100;
  const markSpent = () => setSpent(true);

  const handleChange = (next: number) => {
    markSpent();
    setValue(next);

    const still =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !markerRef.current ||
      Math.abs(next - prevValue.current) < 4;

    if (!still && markerRef.current) {
      const rect = markerRef.current.getBoundingClientRect();
      const side = next < 50 ? "familiar" : "radical";
      const pool = side === "familiar" ? familiarCards : radicalCards;
      const cursor = side === "familiar" ? familiarCursor : radicalCursor;
      const card = pool[cursor.current++ % pool.length];
      const dir = side === "familiar" ? -1 : 1;
      const top = rect.top + rect.height / 2;

      nextId.current += 1;
      const spawn: Spawn = {
        id: nextId.current,
        side,
        card,
        left: rect.left + rect.width / 2,
        top,
        size: Math.max(
          105,
          Math.min(window.innerWidth * (0.12 + 0.055 * Math.random()), 220),
        ),
        driftX: dir * (90 + 190 * Math.random()),
        liftY: -(60 + 95 * Math.random()),
        fallY: Math.max(300, window.innerHeight - top + 260),
        rotation: -8 + 16 * Math.random(),
        endRotation: dir * (28 + 42 * Math.random()),
      };
      setSpawns((list) => [...list.slice(-8), spawn]);
    }

    prevValue.current = next;
    window.dispatchEvent(
      new CustomEvent("maya-spectrum-change", { detail: { value: next } }),
    );
  };

  return (
    <section
      className="maya-spectrum"
      aria-labelledby="maya-spectrum-heading"
      data-maya-spectrum
    >
      <h2 id="maya-spectrum-heading" className="maya-spectrum__heading">
        {spectrum.heading}
      </h2>
      <div className="maya-spectrum__inner">
        <div className="maya-spectrum__labels" aria-hidden="true">
          <span
            className="maya-spectrum__label maya-spectrum__label--familiar"
            style={{ opacity: 0.64 + 0.36 * (1 - p) }}
          >
            {spectrum.left}
          </span>
          <span
            className="maya-spectrum__label maya-spectrum__label--radical"
            style={{ opacity: 0.64 + 0.36 * p }}
          >
            {spectrum.right}
          </span>
        </div>

        <div
          className="maya-spectrum__control"
          style={{ "--maya-progress": p } as CSSProperties}
        >
          <span className="maya-spectrum__track" aria-hidden="true" />
          <span ref={markerRef} className="maya-spectrum__marker" aria-hidden="true">
            <span className="maya-spectrum__divider" />
            <span className="maya-spectrum__node" />
            <span className="maya-spectrum__drag-cue" data-spent={spent}>
              {spectrum.cue}
            </span>
          </span>
          <input
            className="maya-spectrum__range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={value}
            aria-label="Geser antara terlalu akrab dan terlalu radikal"
            aria-valuetext={
              value < 36
                ? "Lebih dekat ke terlalu akrab"
                : value > 64
                  ? "Lebih dekat ke terlalu radikal"
                  : "Di antara terlalu akrab dan terlalu radikal"
            }
            onChange={(event) => handleChange(Number(event.target.value))}
            onPointerDown={markSpent}
          />
        </div>
      </div>

      <div className="maya-spectrum__spawn-layer" aria-hidden="true">
        {spawns.map((spawn) => (
          <span
            key={spawn.id}
            className={`maya-spectrum__spawn maya-spectrum__spawn--${spawn.side}`}
            style={
              {
                left: spawn.left,
                top: spawn.top,
                width: spawn.size,
                aspectRatio: spawn.card.art.aspect,
                "--spawn-drift-x": `${spawn.driftX}px`,
                "--spawn-lift-y": `${spawn.liftY}px`,
                "--spawn-fall-y": `${spawn.fallY}px`,
                "--spawn-rotation": `${spawn.rotation}deg`,
                "--spawn-end-rotation": `${spawn.endRotation}deg`,
              } as CSSProperties
            }
            onAnimationEnd={(event) => {
              if (event.target !== event.currentTarget) return;
              setSpawns((list) => list.filter((item) => item.id !== spawn.id));
            }}
          >
            <span className="maya-spectrum__spawn-backdrop" />
            <span className="maya-spectrum__spawn-image">
              <img src={spawn.card.art.art} alt="" draggable={false} />
            </span>
            <span className="maya-spectrum__spawn-halftone" />
            <span className="maya-spectrum__spawn-label">{spawn.card.name}</span>
          </span>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* After the principle                                                 */
/* ------------------------------------------------------------------ */

export function AfterMaya() {
  return (
    <section
      className="article-block article-block--continued article-block--after-maya-spectrum"
      aria-label="Setelah prinsip Habibie"
    >
      <div className="article-block__body">
        {afterMaya.map((block, i) => {
          if (block.kind === "h2") {
            return (
              <ScrollReveal
                as="h2"
                className="article-block__heading article-block__heading--section-break"
                key={i}
              >
                {splitWords(block.text)}
              </ScrollReveal>
            );
          }
          if (block.kind === "major") {
            return (
              <ScrollReveal
                as="h2"
                className="article-block__heading article-block__heading--major"
                key={i}
              >
                {splitWords(block.text)}
              </ScrollReveal>
            );
          }
          if (block.kind === "aside") {
            return (
              <ScrollReveal as="p" className="article-block__aside" key={i}>
                {splitWords(block.text)}
              </ScrollReveal>
            );
          }
          return (
            <ScrollReveal as="p" key={i}>
              {splitWords(block.text)}
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Closing + signup                                                    */
/* ------------------------------------------------------------------ */

export function Closing() {
  return (
    <section className="closing" aria-label="Penutup">
      <div className="closing__sticky">
        <div className="closing__meta" aria-hidden="true">
          <span>{meta.brand}</span>
          <span>MMXXVI</span>
        </div>
        <h2 className="closing__heading">{closing.heading}</h2>
        <p className="closing__dek">{closing.dek}</p>
        <div className="closing__meta closing__meta--foot" aria-hidden="true">
          <span>Applied attention</span>
          <span>Jakarta</span>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Ground / footer                                                     */
/* ------------------------------------------------------------------ */

export function Ground() {
  const [sent, setSent] = useState(false);
  return (
    <footer className="ground" aria-label="Kaki halaman">
      {/* Panggung gunung. Dua massa halftone dari satu aset foto
          (`public/mountain-halftone.png`, dibakar `tools/halftone-mountain.mjs`):
          kiri apa adanya, kanan dicerminkan & diperbesar. Tidak ada
          `clip-path` dan tidak ada `stroke`: tepi siluet hanya berasal dari
          alpha titik, jadi tepinya organik dan berbutir — bukan garis lurus
          atau garis tepi berwarna. */}
      <div className="ground__terrain" aria-hidden="true">
        {/* Langit. `.ground` sendiri tidak punya latar (transparan di atas
            bagian sebelumnya), jadi tanpa elemen ini "langit" yang terlihat
            adalah warna section di atasnya — pucat kehijauan, bukan biru.
            Diukur dari acuan `ref-12-100.png`: rgb(203,224,236) di y 0,
            rgb(168,211,236) di y 60, rgb(201,225,240) di y 300. */}
        <div className="ground__sky" />
        {/* Awan dulu anak `.ground`, bukan `.ground__terrain`. Akibatnya ia
            membentang dari `top: 18%` kotak `.ground` — dan karena `.ground`
            (z-index 7) berada DI ATAS `.closing` (6) sementara terrain baru
            mulai 713px lebih bawah, blok awan itu tumpah ke atas gunung dan
            menutupi langit penutup: terukur x1200 y540 rgb(204,222,225) padahal
            gradien closing di situ rgb(197,223,240). Itu pita pucat di
            sambungan. Sekarang awan di dalam terrain, jadi terklip oleh
            `overflow: hidden`-nya dan hanya hidup di area langit sendiri. */}
        <div className="ground__clouds" />
        {/* Kabut pucat duduk DI BELAKANG gunung, bukan di atasnya. Kalau di
            atas, titik halftone yang pekat tertutup lapisan pucat dan area itu
            terbaca abu-abu — persis keluhan "grey area". */}
        <div className="ground__haze" />
        <div className="ground__peak ground__peak--left" />
        <div className="ground__peak ground__peak--right" />
        {/* Pita tipis di dasar, tempat badge footer duduk. */}
        <div className="ground__band" />
      </div>

      <div className="ground__contact">
        <form
          className="ground-form"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <div className="ground-form__lede">
            <h2 className="ground-form__heading">{closing.formHeading}</h2>
            <p className="ground-form__intro">{closing.formLede}</p>
          </div>
          <label className="ground-form__field">
            <span className="type-label ground-form__label">Email</span>
            <input
              className="ground-form__input"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="kamu@perusahaan.com"
              required
            />
          </label>
          <label className="ground-form__field">
            <span className="type-label ground-form__label">Pesan</span>
            <textarea
              className="ground-form__input ground-form__input--area"
              name="message"
              rows={3}
              placeholder="Apa yang ingin kamu pikirkan ulang?"
            />
          </label>
          <input
            className="ground-form__trap"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          <button className="cut-button ground-form__submit" type="submit">
            {sent ? "Terkirim" : closing.submit}
          </button>
        </form>

        <aside className="substack">
          <div className="substack__portrait" aria-hidden="true">
            <span>{meta.brandMark}</span>
          </div>
          <div className="substack__body">
            <span className="type-label">{footer.substack.heading}</span>
            <p>{footer.substack.copy}</p>
            <button className="cut-button" type="button">
              {footer.substack.cta}
            </button>
          </div>
        </aside>
      </div>

      <div className="ground__footer">
        <a className="ground__maker" href="#top">
          <span className="ground__mark">{meta.brandMark}</span>
          {footer.name} — kembali ke atas
        </a>
        <p className="ground__copyright">
          <span>{footer.copyright}</span>
          <a className="ground__privacy" href="#top">
            {footer.privacy}
          </a>
        </p>
      </div>
    </footer>
  );
}
