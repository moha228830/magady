import { ArrowDown, ArrowUp, Inbox, Minus } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { PRESETS, type Period } from "@/domain/periods";
import { STATUS_LABELS, type OrderStatus } from "@/domain/order-status";
import { BASE } from "@/lib/base-path";
import { withQuery, type Query } from "../_lib/format";
import s from "./kit.module.css";

export type Tone = "good" | "warn" | "bad" | "info" | "idle";

/* ---------------------------------------------------------------- page and card */
export function PageHeader({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className={s.head}>
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className={s.actions}>{children}</div>}
    </header>
  );
}
export function Card({ title, aside, children }: { title?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={s.card}>
      {title && (
        <div className={s.cardHead}>
          <h2>{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}
export const Tiles = ({ children }: { children: ReactNode }) => <div className={s.tiles}>{children}</div>;
export const Columns = ({ children }: { children: ReactNode }) => <div className={s.grid}>{children}</div>;
/** Main content beside a narrow column. */
export const Split = ({ children }: { children: ReactNode }) => <div className={s.split}>{children}</div>;
export const Stack = ({ children }: { children: ReactNode }) => <div className={s.stack}>{children}</div>;
export const Hint = ({ children }: { children: ReactNode }) => <p className={s.hint}>{children}</p>;
export const Sub = ({ children }: { children: ReactNode }) => <span className={s.sub}>{children}</span>;
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className={s.empty}>
      <Inbox aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

/* ---------------------------------------------------------------- buttons and answers */
export type Look = "primary" | "danger" | "plain";
export function Button({ look = "plain", small, noPrint, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look; small?: boolean; noPrint?: boolean }) {
  return <button className={[s.button, look !== "plain" && s[look], small && s.small, noPrint && s.noPrint].filter(Boolean).join(" ")} {...rest} />;
}
export const Message = ({ tone, children }: { tone: "good" | "bad"; children: ReactNode }) => (
  <p className={`${s.message} ${s[tone]}`} role={tone === "bad" ? "alert" : "status"}>
    {children}
  </p>
);

/* ---------------------------------------------------------------- badges */
export const Badge = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={`${s.badge} ${s[tone]}`}>{children}</span>
);
const STATUS_TONES: Record<OrderStatus, Tone> = {
  pending: "warn",
  confirmed: "info",
  shipped: "info",
  delivered: "good",
  cancelled: "idle",
  returned: "bad",
};
export const StatusBadge = ({ status }: { status: OrderStatus }) => <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;

/* ---------------------------------------------------------------- moving around */
export function Tabs({ label, items }: { label: string; items: { title: string; href: string; on: boolean; count?: number }[] }) {
  return (
    <nav className={s.tabs} aria-label={label}>
      {items.map((t) => (
        <Link key={t.title} href={t.href} aria-current={t.on ? "page" : undefined}>
          {t.title}
          {t.count != null && <span>{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
export function Pager({ page, total, size, href }: { page: number; total: number; size: number; href: (n: number) => string }) {
  const pages = Math.ceil(total / size);
  if (pages < 2) return null;
  return (
    <nav className={s.pager} aria-label="الصفحات">
      {page > 1 && <Link href={href(page - 1)}>السابق</Link>}
      <span>
        {page} من {pages}
      </span>
      {page < pages && <Link href={href(page + 1)}>التالي</Link>}
    </nav>
  );
}
export function LinkButton({ href, external, children }: { href: string; external?: boolean; children: ReactNode }) {
  const className = `${s.button} ${s.small}`;
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
/** A file made by the server: a plain link, so the router does not try to open it as a page. */
export const DownloadLink = ({ path, children }: { path: string; children: ReactNode }) => (
  <a href={BASE + path} download className={`${s.button} ${s.small}`}>
    {children}
  </a>
);

/** Filters travel in the address, so a filtered page can be bookmarked and shared between devices. */
export function FilterForm({ path, keep, children }: { path: string; keep?: Query; children: ReactNode }) {
  return (
    <form action={BASE + path} className={s.filters} role="search">
      {children}
      {Object.entries(keep ?? {}).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <Button>تصفية</Button>
    </form>
  );
}
export function PeriodPicker({ path, period }: { path: string; period: Period }) {
  return (
    <>
      <nav className={s.segments} aria-label="المدة">
        {PRESETS.map((p) => (
          <Link key={p.key} href={withQuery(path, { period: p.key })} aria-current={period.key === p.key ? "page" : undefined}>
            {p.label}
          </Link>
        ))}
      </nav>
      <form action={BASE + path} className={s.range} key={`${period.from}${period.to}`}>
        <input type="date" name="from" defaultValue={period.from} max={period.to} aria-label="من يوم" required />
        <span>إلى</span>
        <input type="date" name="to" defaultValue={period.to} aria-label="إلى يوم" required />
        <Button small>عرض</Button>
      </form>
    </>
  );
}

/* ---------------------------------------------------------------- data */
/** Rows on a wide screen, one card per row on a phone. The first cell is the row's title. */
export function Table({ head, rows }: { head: string[]; rows: { key: string; cells: ReactNode[] }[] }) {
  return (
    <table className={s.table}>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            {r.cells.map((c, i) => (
              <td key={head[i]} data-label={head[i]}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className={s.facts}>
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={`${k}-v`}>{v}</dd>])}
    </dl>
  );
}
/** Sums under a table; the last one is the grand total. */
export function Totals({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <div className={s.totals}>
      {rows.map(([k, v], i) => (
        <div key={i}>
          <span>{k}</span>
          <span>{v}</span>
        </div>
      ))}
    </div>
  );
}
export function Log({ rows }: { rows: { key: string; title: ReactNode; sub: ReactNode }[] }) {
  return (
    <ol className={s.log}>
      {rows.map((r) => (
        <li key={r.key}>
          {r.title}
          <Sub>{r.sub}</Sub>
        </li>
      ))}
    </ol>
  );
}

/* ---------------------------------------------------------------- figures */
/** `change` is against the period before; null = nothing to compare with. */
export function StatTile({ label, value, change, href }: { label: string; value: string; change?: number | null; href?: string }) {
  const Icon = !change ? Minus : change > 0 ? ArrowUp : ArrowDown;
  const body = (
    <dl>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {change !== undefined && (
        <span className={`${s.delta} ${!change ? s.flat : change > 0 ? s.up : s.down}`}>
          {change == null ? (
            <small>لا توجد مدة سابقة للمقارنة</small>
          ) : (
            <>
              <Icon aria-hidden="true" />
              <bdi dir="ltr">{change > 0 ? `+${change}` : change}%</bdi>
              <small>عن المدة السابقة</small>
            </>
          )}
        </span>
      )}
    </dl>
  );
  return href ? (
    <Link href={href} className={s.tile}>
      {body}
    </Link>
  ) : (
    <div className={s.tile}>{body}</div>
  );
}

/** Horizontal bars from the right edge. SVG attributes instead of style="", which the content policy may refuse. */
export function BarList({ rows }: { rows: { key: string; label: ReactNode; value: number; text: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className={s.bars}>
      {rows.map((r) => {
        const width = (r.value / max) * 100;
        return (
          <li key={r.key}>
            <div>
              <span>{r.label}</span>
              <strong>{r.text}</strong>
            </div>
            <svg aria-hidden="true">
              {/* 2% past the edge, so only the data end shows its rounding */}
              {r.value > 0 && <rect x={`${100 - width}%`} y="0" width={`${width + 2}%`} height="10" rx="4" fill="var(--brand)" />}
            </svg>
          </li>
        );
      })}
    </ul>
  );
}
