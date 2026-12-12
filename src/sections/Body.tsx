import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  pilots,
  finale,
  probabilityLead,
  probability,
  afterProbability,
  appliedAi,
  chapterTwo,
  promptSplit,
} from "../content/essay";
import { ScrollReveal, splitWords } from "../lib/reveal";
import { chartArt } from "../lib/chartArt";

/* ------------------------------------------------------------------ */
/* Pilots                                                              */
/* ------------------------------------------------------------------ */

export function Pilots() {
  return (
    <section className="article-block" aria-label="Pilot yang mati">
      <ScrollReveal as="h2" className="article-block__heading">
        {splitWords(pilots.heading)}
      </ScrollReveal>
      <div className="article-block__body">
        {pilots.paragraphs.map((p) => (
          <ScrollReveal as="p" key={p.slice(0, 24)}>
            {splitWords(p)}
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Finale (sticky, cloud text)                                         */
/* ------------------------------------------------------------------ */

export function Finale() {
  return (
    <section className="finale" aria-label="Puncak">
      <div className="finale__sticky">
        <div className="finale__inner">
          <span className="type-label finale__label">36.000 kaki</span>
          <ScrollReveal as="h2" className="finale__heading">
            {splitWords(finale)}
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Imagination chart                                                   */
/* ------------------------------------------------------------------ */

type ChartGeometry = { x0: number; x1: number; y0: number; y1: number };

/* inset boxes: mobile leaves a wider y-axis gutter (ref) */
const CHART_INSET_WIDE = { top: 30, right: 30, bottom: 104, left: 132 };
const CHART_INSET = { top: 30, right: 30, bottom: 104, left: 100 };

const chartX = (g: ChartGeometry, t: number) =>
  g.x0 + ((t - 1) / 17) * (g.x1 - g.x0);
const chartY = (g: ChartGeometry, v: number) =>
  g.y1 - (v / 100) * (g.y1 - g.y0);
const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

const chartSeries = [
  {
    id: "asking",
    label: "Bertanya",
    accent: "var(--yellow)",
    labelInk: "var(--ink)",
    aspect: 426 / 768,
    art: chartArt.asking,
    values: [0, 0, 52, 98, 95, 92, 88, 84, 78, 72, 66, 60, 54, 49, 43, 37, 31, 26],
  },
  {
    id: "reading",
    label: "Membaca",
    accent: "var(--red)",
    labelInk: "var(--ink)",
    aspect: 497 / 768,
    art: chartArt.reading,
    values: [0, 1, 2, 5, 12, 22, 40, 57, 69, 70, 72, 74, 76, 78, 78, 77, 76, 76],
  },
  {
    id: "writing",
    label: "Menulis",
    accent: "var(--purple)",
    labelInk: "var(--neutral-100)",
    aspect: 1.5,
    art: chartArt.writing,
    values: [0, 1, 2, 6, 14, 24, 34, 44, 54, 58, 82, 88, 91, 91, 89, 87, 85, 84],
  },
];

const CHART_Y_TICKS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const CHART_X_TICKS = [2, 4, 6, 8, 10, 12, 14, 16, 18];
const CHART_DRAW_SPAN = 1 - 0.07 * (chartSeries.length - 1);

export function ImaginationChart() {
  const figureRef = useRef<HTMLElement>(null);
  const lineRefs = useRef<(SVGPathElement | null)[]>([]);
  const headRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)");
    const sync = () => setCompact(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);

  const geometry = useMemo<ChartGeometry>(() => {
    const inset = compact ? CHART_INSET_WIDE : CHART_INSET;
    return {
      x0: inset.left,
      x1: 1000 - inset.right,
      y0: inset.top,
      y1: 620 - inset.bottom,
    };
  }, [compact]);

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    const lengths = lineRefs.current.map((p) => (p ? p.getTotalLength() : 0));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const frame = () => {
      const vh = window.innerHeight;
      const rect = figure.getBoundingClientRect();
      figure.style.setProperty(
        "--chart-ui",
        clamp01((vh - rect.top) / (0.3 * vh)).toFixed(4),
      );
      const center = rect.top + rect.height / 2;
      const progress = reduced
        ? 1
        : clamp01(1 - (center - vh / 2) / (0.42 * vh));

      chartSeries.forEach((_, n) => {
        const draw = clamp01((progress - 0.07 * n) / CHART_DRAW_SPAN);
        figure.style.setProperty(`--chart-draw-${n}`, draw.toFixed(4));
        const path = lineRefs.current[n];
        const head = headRefs.current[n];
        if (!path || !head) return;
        const point = path.getPointAtLength(lengths[n] * draw);
        head.style.left = `${((point.x / 1000) * 100).toFixed(3)}%`;
        head.style.top = `${((point.y / 620) * 100).toFixed(3)}%`;
        head.style.setProperty("--head-in", clamp01(draw / 0.05).toFixed(4));
      });
    };

    const onScroll = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(frame);
    };

    frame();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [geometry]);

  const midX = chartX(geometry, 9.5);
  const midY = (geometry.y0 + geometry.y1) / 2;

  return (
    <figure className="imagination-chart" ref={figureRef}>
      <div className="imagination-chart__plot">
        <svg
          className="imagination-chart__svg"
          viewBox="0 0 1000 620"
          aria-hidden="true"
        >
          <g className="imagination-chart__grid">
            {CHART_Y_TICKS.map((v) => (
              <line
                key={`y-${v}`}
                x1={geometry.x0}
                x2={geometry.x1}
                y1={chartY(geometry, v)}
                y2={chartY(geometry, v)}
              />
            ))}
            {CHART_X_TICKS.map((t) => (
              <line
                key={`x-${t}`}
                x1={chartX(geometry, t)}
                x2={chartX(geometry, t)}
                y1={geometry.y0}
                y2={geometry.y1}
              />
            ))}
          </g>
          <g className="imagination-chart__axis">
            <line
              x1={geometry.x0}
              x2={geometry.x1}
              y1={geometry.y1}
              y2={geometry.y1}
            />
            <line
              x1={geometry.x0}
              x2={geometry.x0}
              y1={geometry.y0}
              y2={geometry.y1}
            />
          </g>
          <g className="imagination-chart__ticks">
            {CHART_Y_TICKS.map((v) => (
              <text
                key={`yl-${v}`}
                x={geometry.x0 - 20}
                y={chartY(geometry, v)}
                textAnchor="end"
                dominantBaseline="middle"
              >
                {v}
              </text>
            ))}
            {CHART_X_TICKS.map((t) => (
              <text
                key={`xl-${t}`}
                x={chartX(geometry, t)}
                y={geometry.y1 + 36}
                textAnchor="middle"
              >
                {t}
              </text>
            ))}
          </g>
          <g
            className="imagination-chart__axis-title"
            style={
              {
                "--plot-mid-x": `${midX}px`,
                "--plot-mid-y": `${midY}px`,
                "--view-h": "620px",
              } as CSSProperties
            }
          >
            <text className="imagination-chart__title-x" textAnchor="middle">
              Usia
            </text>
            <text className="imagination-chart__title-y" textAnchor="middle">
              Persentase
            </text>
          </g>
          <g className="imagination-chart__lines">
            {chartSeries.map((s, n) => (
              <path
                key={s.id}
                ref={(el) => {
                  lineRefs.current[n] = el;
                }}
                className={`imagination-chart__line imagination-chart__line--${s.id}`}
                d={s.values
                  .map(
                    (v, t) =>
                      `${t === 0 ? "M" : "L"}${chartX(geometry, 1 + t).toFixed(2)} ${chartY(geometry, v).toFixed(2)}`,
                  )
                  .join(" ")}
                pathLength={1}
                style={
                  {
                    "--line-accent": s.accent,
                    "--line-draw": `var(--chart-draw-${n}, 0)`,
                  } as CSSProperties
                }
              />
            ))}
          </g>
        </svg>

        <div className="imagination-chart__heads" aria-hidden="true">
          {chartSeries.map((s, n) => (
            <span
              key={s.id}
              className="imagination-chart__head"
              ref={(el) => {
                headRefs.current[n] = el;
              }}
              style={
                {
                  "--head-accent": s.accent,
                  "--head-aspect": String(s.aspect),
                  "--head-mask": `url("${s.art}")`,
                } as CSSProperties
              }
            >
              <img
                className="imagination-chart__head-art"
                src={s.art}
                alt=""
                draggable={false}
              />
              <span className="imagination-chart__head-halftone" />
            </span>
          ))}
        </div>
      </div>

      <ul className="imagination-chart__legend">
        {chartSeries.map((s, n) => (
          <li
            key={s.id}
            className="imagination-chart__legend-item"
            style={
              {
                "--line-accent": s.accent,
                "--legend-ink": s.labelInk,
                "--legend-offset": `${-160 * n}ms`,
              } as CSSProperties
            }
          >
            <span className="imagination-chart__legend-box" aria-hidden="true" />
            <span className="imagination-chart__legend-label">{s.label}</span>
          </li>
        ))}
      </ul>

      <figcaption className="imagination-chart__caption">
        {probabilityLead.chartCaption}
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Probability                                                         */
/* ------------------------------------------------------------------ */

export function Probability() {
  const byWord = probability.candidates;
  return (
    <>
      <section className="article-block article-block--probability-lead" aria-label="Catatan meja kerja">
        <ScrollReveal as="h2" className="article-block__heading">
          {splitWords(probabilityLead.heading)}
        </ScrollReveal>
        <div className="article-block__body">
          {probabilityLead.paragraphs.map((p) => (
            <ScrollReveal as="p" key={p.slice(0, 20)}>
              {splitWords(p)}
            </ScrollReveal>
          ))}
        </div>

        <ImaginationChart />

        <div className="article-block__body">
          {probabilityLead.afterChart.map((p) => (
            <ScrollReveal as="p" key={p.slice(0, 20)}>
              {splitWords(p)}
            </ScrollReveal>
          ))}
        </div>
      </section>

      <section className="probability" aria-label="Prediksi token berikutnya">
        <div className="probability__sticky">
          <div className="probability__inner">
            <h3 className="probability__heading">
              {probability.stem} <span className="probability__accent" data-probability-accent>{byWord[0].word}</span>
            </h3>
            <ol className="probability__candidates" aria-label="Ilustrasi probabilitas token berikutnya">
              {byWord.map((c, i) => (
                <li
                  className="probability__candidate"
                  key={c.word}
                  data-probability-index={i}
                  data-probability-share={c.value / 100}
                  data-probability-drawn={c.drawn / 100}
                  style={{ "--seg": c.color } as CSSProperties}
                  tabIndex={0}
                >
                  <span className="probability__fill" aria-hidden="true" />
                  <span className="probability__candidate-word">{c.word}</span>
                  <span className="probability__candidate-value" data-probability-value={c.value}>
                    {c.value}%
                  </span>
                </li>
              ))}
            </ol>
            <p className="probability__takeaway">{probability.takeaway}</p>
          </div>
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* After probability + applied AI                                      */
/* ------------------------------------------------------------------ */

export function AfterProbability() {
  return (
    <section className="article-block article-block--after-probability" aria-label="Setelah probabilitas">
      <div className="article-block__body">
        {afterProbability.map((p) => (
          <ScrollReveal as="p" key={p.slice(0, 24)}>
            {splitWords(p)}
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}

export function AppliedAi() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section
      className="article-block article-block--continued article-block--before-design-flight"
      aria-label="AI terapan"
    >
      <ScrollReveal as="h2" className="article-block__heading">
        {splitWords(appliedAi.heading)}
      </ScrollReveal>
      <p className="article-block__standfirst">{appliedAi.standfirst}</p>
      <div className="article-block__body" ref={ref}>
        {appliedAi.paragraphs.map((p) => (
          <ScrollReveal as="p" key={p.slice(0, 20)}>
            {splitWords(p)}
          </ScrollReveal>
        ))}
        {appliedAi.assertions.map((a) => (
          <ScrollReveal as="p" className="article-block__aside" key={a}>
            {splitWords(a)}
          </ScrollReveal>
        ))}
        <ScrollReveal as="p" className="article-block__closing">
          {splitWords(appliedAi.closing)}
        </ScrollReveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter two + prompt split                                          */
/* ------------------------------------------------------------------ */

export function ChapterTwo() {
  return (
    <section
      className="article-block article-block--continued article-block--after-design-flight article-block--before-prompt-split"
      aria-label="Bab dua"
    >
      <span className="type-label article-block__label">{chapterTwo.label}</span>
      <ScrollReveal as="h2" className="article-block__heading">
        {splitWords(chapterTwo.heading)}
      </ScrollReveal>
      <div className="article-block__body">
        {chapterTwo.paragraphs.map((p) => (
          <ScrollReveal as="p" key={p.slice(0, 20)}>
            {splitWords(p)}
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}

export function PromptSplit() {
  return (
    <section className="prompt-split" aria-label="Dua pendekatan prompt">
      <div className="prompt-split__grid">
        {promptSplit.columns.map((col, i) => (
          <article className="prompt-split__column" key={col.label}>
            <span
              className={`prompt-split__label prompt-split__label--${i === 0 ? "one" : "two"}`}
            >
              {col.label}
            </span>
            <h2 className="prompt-split__font-source">{col.prompt}</h2>
            <div
              className="prompt-split__headline-anchor"
              data-prompt-headline={i}
              aria-hidden="true"
            >
              <ScrollReveal as="p" className="prompt-split__prompt">
                {splitWords(col.prompt)}
              </ScrollReveal>
            </div>
            <div className="prompt-split__paper-stage">
              <button
                type="button"
                className="prompt-split__image-slot"
                data-prompt-paper={i}
                aria-label={`Remas lembar kertas ${col.label}`}
                aria-pressed="false"
              />
              <button
                type="button"
                className={`prompt-split__tool-target prompt-split__tool-target--${i === 0 ? "pen" : "scissors"}`}
                data-prompt-tool={i === 0 ? "pen" : "scissors"}
                aria-label={
                  i === 0
                    ? "Ambil dan gambar dengan pena"
                    : "Potong kertas"
                }
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function AfterPromptSplit() {
  return (
    <section
      className="article-block article-block--continued article-block--after-prompt-split"
      aria-label="Setelah latihan"
    >
      <div className="article-block__body">
        {promptSplit.after.map((p) => (
          <ScrollReveal as="p" key={p.slice(0, 20)}>
            {splitWords(p)}
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
