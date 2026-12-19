import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { STATUS_LABELS, type OrderStatus } from "@/lib/order-status";
import s from "./admin.module.css";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
export const pageNumber = (v: string | string[] | undefined) => {
  const n = Number(first(v));
  return Number.isInteger(n) && n > 0 && n < 100_000 ? n : 1;
};
export const aed = (fils: number) => formatPrice(fils / 100);

const clock = new Intl.DateTimeFormat("ar-AE-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dubai" });
export const when = (d: Date) => clock.format(d);

export function withQuery(path: string, q: Record<string, string | number | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) p.set(k, String(v));
  return p.size ? `${path}?${p}` : path;
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`${s.badge} ${s[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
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
