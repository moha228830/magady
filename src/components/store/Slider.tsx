"use client";

import { useT } from "@/i18n/client";
import { Children, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./slider.module.css";

/** Items per view and gap (px) for mobile (<768), tablet (768–1149) and desktop (≥1150). */
export interface SliderLayout {
  per: [number, number, number];
  gap: [number, number, number];
}

/**
 * Scroll-snap slider matching the theme's `hdt-slider`: swipe/drag on touch, round arrows on
 * tablet/desktop, pill dots. Works in RTL (scrollLeft is negative there).
 */
export function Slider({
  layout,
  children,
  arrows = true,
  dots = true,
  label,
  className = "",
}: {
  layout: SliderLayout;
  children: ReactNode;
  arrows?: boolean;
  dots?: boolean;
  label: string;
  className?: string;
}) {
  const t = useT();
  const track = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const count = Children.count(children);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el?.clientWidth) return; // not laid out: nothing to measure, and nothing to divide by
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    const n = Math.max(1, Math.round(el.scrollWidth / el.clientWidth));
    setPages(n);
    setPage(max <= 1 ? 0 : Math.round((pos / max) * (n - 1)));
    setAtStart(pos <= 2);
    setAtEnd(pos >= max - 2);
  }, []);

  useEffect(() => {
    measure();
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure, count]);

  const rtl = () => (track.current ? getComputedStyle(track.current).direction === "rtl" : false);
  const go = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * (rtl() ? -1 : 1), behavior: "smooth" });
  };
  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const target = pages <= 1 ? 0 : (max * i) / (pages - 1);
    el.scrollTo({ left: rtl() ? -target : target, behavior: "smooth" });
  };

  const vars = {
    "--per-m": layout.per[0],
    "--per-t": layout.per[1],
    "--per-d": layout.per[2],
    "--gap-m": `${layout.gap[0]}px`,
    "--gap-t": `${layout.gap[1]}px`,
    "--gap-d": `${layout.gap[2]}px`,
  } as CSSProperties;

  return (
    <div className={`${styles.slider} ${className}`} style={vars} role="region" aria-label={label}>
      <div className={styles.viewport}>
        <div ref={track} className={styles.track}>
          {Children.map(children, (child) => (
            <div className={styles.slide}>{child}</div>
          ))}
        </div>
        {arrows && pages > 1 && (
          <>
            <button
              type="button"
              className={`${styles.arrow} ${styles.prev}`}
              onClick={() => go(-1)}
              disabled={atStart}
              aria-label={t("السابق")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
            <button
              type="button"
              className={`${styles.arrow} ${styles.next}`}
              onClick={() => go(1)}
              disabled={atEnd}
              aria-label={t("التالي")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
          </>
        )}
      </div>
      {dots && pages > 1 && (
        <div className={styles.dots}>
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`${styles.dot} ${i === page ? styles.dotActive : ""}`}
              onClick={() => goTo(i)}
              aria-label={t("الصفحة {n}", { n: i + 1 })}
              aria-current={i === page}
            />
          ))}
        </div>
      )}
    </div>
  );
}
