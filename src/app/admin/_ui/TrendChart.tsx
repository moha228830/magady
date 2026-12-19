"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import s from "./chart.module.css";

export interface TrendPoint {
  label: string;
  value: number;
  /** The value as text, and a second line for the tooltip. */
  text: string;
  note: string;
}
const HEIGHT = 240;
const PAD = { top: 12, right: 52, bottom: 28, left: 14 };

/** A round step that splits the axis into at most four parts. */
function niceStep(max: number) {
  const raw = Math.max(max, 1) / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((k) => k * unit).find((v) => v >= raw)!;
}
const tick = (n: number) => (n >= 10_000 ? `${n / 1000}K` : n.toLocaleString("en-US"));

/** One series over time. Reads right to left like the rest of the page: the newest day is on the left. */
export function TrendChart({ points, label }: { points: TrendPoint[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);

  const last = points.length - 1;
  const step = niceStep(Math.max(...points.map((p) => p.value)));
  const top = step * Math.max(1, Math.ceil(Math.max(...points.map((p) => p.value)) / step));
  const plot = { w: Math.max(width - PAD.left - PAD.right, 1), h: HEIGHT - PAD.top - PAD.bottom };
  const x = (i: number) => width - PAD.right - (last ? (i / last) * plot.w : plot.w / 2);
  const y = (v: number) => PAD.top + plot.h - (v / top) * plot.h;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plot.w / 80))));

  const follow = (e: PointerEvent<SVGSVGElement>) => {
    const from = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((width - PAD.right - (e.clientX - from.left)) / plot.w) * last);
    setAt(Math.min(last, Math.max(0, i)));
  };
  const walk = (e: KeyboardEvent) => {
    const move = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setAt((i) => Math.min(last, Math.max(0, (i ?? last) + move)));
  };
  const shown = at == null ? null : points[at];

  return (
    <div className={s.wrap} ref={box}>
      <svg
        role="img"
        aria-label={label}
        tabIndex={0}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setAt(null)}
        onKeyDown={walk}
        onBlur={() => setAt(null)}
      >
        {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={width - PAD.right + 8} y={y(v) + 4} direction="ltr" textAnchor="start">
              {tick(v)}
            </text>
          </g>
        ))}
        {points.map(
          (p, i) =>
            (last - i) % every === 0 && (
              <text key={p.label} x={x(i)} y={HEIGHT - 8} textAnchor="middle">
                {p.label}
              </text>
            ),
        )}
        <path d={`${line}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--brand)" opacity="0.1" />
        <path d={line} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {!shown && <circle cx={x(last)} cy={y(points[last].value)} r="4" fill="var(--brand)" stroke="var(--surface)" strokeWidth="2" />}
        {shown && at != null && (
          <>
            <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={y(0)} stroke="var(--line-strong)" />
            <circle cx={x(at)} cy={y(shown.value)} r="5" fill="var(--brand)" stroke="var(--surface)" strokeWidth="2" />
          </>
        )}
      </svg>
      {shown && at != null && (
        <div className={s.tip} style={{ left: Math.min(width - 70, Math.max(70, x(at))) }} role="status">
          {shown.label}
          <strong>{shown.text}</strong>
          {shown.note}
        </div>
      )}
    </div>
  );
}
