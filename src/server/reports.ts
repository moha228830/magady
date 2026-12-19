import type { OrderStatus } from "../domain/order-status.ts";
import { toCsv } from "./csv.ts";
import type { Db } from "./db.ts";
import { LOW_STOCK } from "./inventory.ts";

/**
 * Sales = products after discount, without delivery, on the day the order came in (store time).
 * Cancelled and returned orders are not sales.
 */
const SOLD = "status NOT IN ('cancelled','returned')";
const NET = "subtotal_fils - discount_fils";
const IN_PERIOD = `created_at >= $1::text::date::timestamp AT TIME ZONE 'Asia/Dubai'
  AND created_at < ($2::text::date + 1)::timestamp AT TIME ZONE 'Asia/Dubai'`;

export interface Span {
  from: string;
  to: string;
}
export interface Totals {
  sales: number;
  /** Orders that are sales. */
  orders: number;
  /** Every order that came in. */
  received: number;
  lost: number;
  units: number;
  discounts: number;
  customers: number;
}

export async function salesTotals(db: Db, s: Span): Promise<Totals> {
  const [t] = await db.query<Totals>(
    `SELECT COALESCE(sum(${NET}) FILTER (WHERE ${SOLD}), 0)::float8 AS sales,
       (count(*) FILTER (WHERE ${SOLD}))::int AS orders, count(*)::int AS received,
       (count(*) FILTER (WHERE NOT (${SOLD})))::int AS lost,
       COALESCE(sum(discount_fils) FILTER (WHERE ${SOLD}), 0)::float8 AS discounts,
       COALESCE(sum((SELECT sum(qty) FROM order_items WHERE order_id = orders.id)) FILTER (WHERE ${SOLD}), 0)::int AS units,
       count(DISTINCT phone)::int AS customers
     FROM orders WHERE ${IN_PERIOD}`,
    [s.from, s.to],
  );
  return t;
}

export interface DaySales {
  day: string;
  sales: number;
  orders: number;
}
/** Only days that had a sale. */
export function salesByDay(db: Db, s: Span): Promise<DaySales[]> {
  return db.query<DaySales>(
    `SELECT (created_at AT TIME ZONE 'Asia/Dubai')::date::text AS day, sum(${NET})::float8 AS sales, count(*)::int AS orders
     FROM orders WHERE ${SOLD} AND ${IN_PERIOD} GROUP BY 1 ORDER BY 1`,
    [s.from, s.to],
  );
}

export async function exportSales(db: Db, s: Span): Promise<string> {
  const rows = await salesByDay(db, s);
  return toCsv(["day", "orders", "sales_aed"], rows.map((d) => [d.day, d.orders, (d.sales / 100).toFixed(2)]));
}

export function salesByEmirate(db: Db, s: Span) {
  return db.query<{ emirate: string; sales: number; orders: number }>(
    `SELECT emirate, sum(${NET})::float8 AS sales, count(*)::int AS orders
     FROM orders WHERE ${SOLD} AND ${IN_PERIOD} GROUP BY emirate ORDER BY sales DESC, emirate`,
    [s.from, s.to],
  );
}

/** By product value before the order's discount code, which belongs to the whole order. */
export function topProducts(db: Db, s: Span, limit: number) {
  return db.query<{ handle: string; title: string; image: string | null; units: number; sales: number }>(
    `SELECT handle, (array_agg(title ORDER BY id DESC))[1] AS title, (array_agg(image ORDER BY id DESC))[1] AS image,
       sum(qty)::int AS units, sum(qty * unit_fils)::float8 AS sales
     FROM order_items JOIN orders ON id = order_id
     WHERE ${SOLD} AND ${IN_PERIOD} GROUP BY handle ORDER BY sales DESC, handle LIMIT $3`,
    [s.from, s.to, limit],
  );
}

export function ordersByStatus(db: Db, s: Span) {
  return db.query<{ status: OrderStatus; n: number }>(
    `SELECT status, count(*)::int AS n FROM orders WHERE ${IN_PERIOD} GROUP BY status`,
    [s.from, s.to],
  );
}

/** What waits for the merchant: the menu badges and the overview. */
export async function waiting(db: Db) {
  const [w] = await db.query<{ latest: number; orders: number; reviews: number; rescuers: number }>(
    `SELECT COALESCE(max(id), 0)::int AS latest, (count(*) FILTER (WHERE status = 'pending'))::int AS orders,
       (SELECT count(*) FROM reviews WHERE status = 'pending')::int AS reviews,
       (SELECT count(*) FROM rescuers WHERE status = 'pending')::int AS rescuers
     FROM orders`,
  );
  return w;
}

export async function stockHealth(db: Db) {
  const [w] = await db.query<{ low: number; out: number; uncounted: number; hidden: number }>(
    `SELECT (count(*) FILTER (WHERE stock - reserved BETWEEN 1 AND ${LOW_STOCK}))::int AS low,
       (count(*) FILTER (WHERE stock - reserved <= 0))::int AS out,
       (count(*) FILTER (WHERE stock IS NULL))::int AS uncounted, (count(*) FILTER (WHERE hidden))::int AS hidden
     FROM products`,
  );
  return w;
}
