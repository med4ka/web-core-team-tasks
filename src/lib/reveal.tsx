import { Fragment, useEffect, useRef, type ReactNode } from "react";

/**
 * Pecah teks jadi <span class="scroll-reveal-word">. Tiap kata diukur sendiri
 * oleh ScrollReveal: opacity + blur dihitung per kata, persis acuan.
 * boxedWord: kata (tanpa tanda baca) yang dibungkus kotak kuning.
 *
 * Spasi ditaruh DI LUAR span. Di acuan spasi ada di dalam span, tapi metrik
 * Fraunces beda dari fsKim: kalau spasi di dalam, satu baris hilang di
 * beberapa paragraf dan total tinggi halaman melorot ~466px (20026 vs 20492).
 * Dengan spasi di luar, total 20517 (selisih +25, masih dalam toleransi ±30).
 *
 * Referensi sumber: _reference/live-chunks/2db3-pnvfp4wo.js @925300.
 */
export function splitWords(text: string, boxedWord?: string) {
  const words = text.trim().split(/\s+/);
  const needle = boxedWord?.toLowerCase();
  return words.map((w, i) => {
    const at = needle ? w.toLowerCase().indexOf(needle) : -1;
    const end = at >= 0 ? at + (boxedWord as string).length : -1;
    return (
      <Fragment key={`${w}-${i}`}>
        <span className="scroll-reveal-word">
          {at >= 0 ? (
            <>
              {w.slice(0, at)}
              <span className="scroll-reveal-boxed-word">
                {w.slice(at, end)}
              </span>
              {w.slice(end)}
            </>
          ) : (
            w
          )}
        </span>
        {i < words.length - 1 ? " " : null}
      </Fragment>
    );
  });
}

type RevealProps = {
  children: ReactNode;
  as?: "p" | "h2" | "h3" | "div" | "span";
  className?: string;
  id?: string;
};

/**
 * Tulis opacity + blur per kata mengikuti acuan (bundle @924400):
 * wordInLine = indeks kata dalam baris (top ±2px), lalu
 * progress = (0.99vh - 4*wordInLine - top) / (0.99vh - 4*wordInLine - (0.75vh - wordInLine)).
 * ε 0.002, blur 7px, else filter none.
 */
export function ScrollReveal({
  children,
  as: Tag = "p",
  className = "",
  id,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const els = Array.from(
      el.querySelectorAll<HTMLElement>(".scroll-reveal-word"),
    );
    if (els.length === 0) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    type Row = { el: HTMLElement; top: number; line: number; last: number };
    let rows: Row[] = [];
    let raf = 0;

    const paint = () => {
      const vh = window.innerHeight;
      const y = window.scrollY;
      for (const r of rows) {
        const d = r.top - y;
        const a = 0.99 * vh - 4 * r.line;
        const s = 0.75 * vh - r.line;
        const o = reduce ? 1 : Math.min(Math.max((a - d) / (a - s), 0), 1);
        if (Math.abs(o - r.last) < 0.002) continue;
        r.last = o;
        r.el.style.opacity = o.toFixed(4);
        r.el.style.filter =
          o > 0.995 ? "none" : `blur(${((1 - o) * 7).toFixed(2)}px)`;
      }
    };

    const measure = () => {
      const scroll = window.scrollY;
      const tops = els.map((e) => e.getBoundingClientRect().top + scroll);
      let prev = NaN;
      let line = 0;
      rows = els.map((e, i) => {
        const top = tops[i];
        if (Number.isNaN(prev) || Math.abs(top - prev) > 2) {
          line = 0;
          prev = top;
        } else {
          line += 1;
        }
        return { el: e, top, line, last: -1 };
      });
      paint();
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(paint);
    };
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    measure();
    document.fonts.ready.then(onResize);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <Tag ref={ref as never} className={`scroll-reveal ${className}`} id={id}>
      {children}
    </Tag>
  );
}