import { useEffect, useState } from "react";
import { meta, intro, statement } from "../content/essay";
import { ScrollReveal, splitWords } from "../lib/reveal";
import { beginStory } from "../scroll/story";

/* ------------------------------------------------------------------ */
/* Preloader                                                           */
/* ------------------------------------------------------------------ */

export function Preloader() {
  useEffect(() => {
    // Acuan: preloader = panel paper kosong yang memudar saat `is-revealed`.
    // Tahan sebentar biar font siap, lalu mulai ramp reveal.
    const timer = window.setTimeout(beginStory, 900);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="preloader" aria-hidden="true">
      <span className="preloader__cloud preloader__cloud--a" />
      <span className="preloader__cloud preloader__cloud--b" />
      <span className="preloader__cloud preloader__cloud--c" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Altitude HUD                                                        */
/* ------------------------------------------------------------------ */

const PEAK_FT = 30_000;

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function AltitudeHud() {
  const [remaining, setRemaining] = useState(PEAK_FT);
  const [boot, setBoot] = useState<string | null>("— — —");

  useEffect(() => {
    let locked = window.scrollY > 8;
    const timers: number[] = [];
    if (locked) {
      timers.push(window.setTimeout(() => setBoot(null), 0));
    } else {
      (
        [
          [700, "29,700 FT"],
          [850, "30,200 FT"],
          [1000, "29,900 FT"],
          [1160, null],
        ] as [number, string | null][]
      ).forEach(([at, text]) => {
        timers.push(
          window.setTimeout(() => {
            if (!locked) setBoot(text);
          }, at),
        );
      });
    }

    let raf = 0;
    const update = () => {
      const max = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      const left =
        100 * Math.round((PEAK_FT * (1 - Math.min(window.scrollY / max, 1))) / 100);
      setRemaining(Math.max(0, left));
      if (window.scrollY > 8 && !locked) {
        locked = true;
        timers.forEach((t) => window.clearTimeout(t));
        setBoot(null);
      }
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <aside
      className="altitude-hud"
      aria-label="Ketinggian cerita"
      aria-hidden="true"
      data-locked={boot === null ? "true" : "false"}
    >
      <div className="altitude-hud__track">
        <span style={{ ["--altitude-remaining" as string]: remaining / PEAK_FT }} />
      </div>
      <div className="altitude-hud__readout">
        <span className="altitude-hud__label type-label">Elevation</span>
        <output className="altitude-hud__value">
          {boot ?? `${fmt.format(remaining)} FT`}
        </output>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll cue                                                          */
/* ------------------------------------------------------------------ */

const CUE_WORD = "Gulir";

export function ScrollCue() {
  return (
    <p className="scroll-cue" aria-hidden="true">
      <span className="scroll-cue__word">
        {CUE_WORD.split("").map((ch, i) => (
          <span className="scroll-cue__letter" style={{ ["--i" as string]: i }} key={i}>
            <span className="scroll-cue__glyph">{ch}</span>
          </span>
        ))}
      </span>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Masthead                                                            */
/* ------------------------------------------------------------------ */

export function Masthead() {
  return (
    <header className="masthead" id="top">
      <div className="masthead__frame">
        <div className="masthead__nav">
          <a className="masthead__brand" href="#top" aria-label={`${meta.brand} beranda`}>
            <span className="masthead__mark" aria-hidden="true">
              {meta.brandMark}
            </span>
          </a>
        </div>

        <div className="masthead__content">
          {/* Satu judul solid, tanpa salinan/masker/blend. `aria-label` supaya
              pembaca layar mendengar satu kalimat utuh dari dua baris ini. */}
          <h1 className="masthead__title" aria-label={meta.titleLines.join(" ")}>
            {meta.titleLines.map((line, i) => (
              <span className="masthead__title-line" key={line} aria-hidden="true">
                <span style={{ animationDelay: `${160 + i * 120}ms` }}>{line}</span>
              </span>
            ))}
          </h1>
          <p className="masthead__dek">{meta.dek}</p>
        </div>

        <div className="masthead__footer">
          <p className="masthead__meta">
            <span>{meta.author}</span>
            <span aria-hidden="true">·</span>
            <span>{meta.date}</span>
            <span aria-hidden="true">·</span>
            <span>{meta.readTime}</span>
          </p>
        </div>

        <ScrollCue />
      </div>
      <div className="masthead__approach" aria-hidden="true" />
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Intro                                                               */
/* ------------------------------------------------------------------ */

export function ArticleIntro() {
  return (
    <section className="article-intro" aria-label="Pembuka">
      <ScrollReveal as="p" className="article-intro__lead">
        {splitWords(intro.lead)}
      </ScrollReveal>

      <div className="article-intro__body">
        {intro.paragraphs.map((p) => (
          <ScrollReveal as="p" key={p.slice(0, 24)}>
            {splitWords(p)}
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Statement (sticky)                                                  */
/* ------------------------------------------------------------------ */

export function Statement() {
  return (
    <section className="statement" aria-label="Pernyataan">
      <div className="statement__sticky">
        <div className="statement__inner">
          <div className="statement__heading">
            {statement.lines.map((line, i) => (
              <ScrollReveal
                as="h2"
                key={line}
                className={`statement__line statement__line--${i + 1}`}
              >
                {splitWords(line, i === 0 ? "kecerdasan" : undefined)}
              </ScrollReveal>
            ))}
          </div>
          <div className="statement__tags">
            {statement.tags.map((tag, i) => (
              <span
                className={`statement__tag statement__tag--${i === 0 ? "cost" : "effort"}`}
                key={tag}
              >
                <span className="type-label">0{i + 1}</span>
                <span>{tag}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
