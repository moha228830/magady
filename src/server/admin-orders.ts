import { NEXT_STATUS, type OrderStatus } from "../lib/order-status.ts";
import type { Db } from "./db.ts";
import type { SavedOrder } from "./orders.ts";

export type ChangeResult = "ok" | "stale" | "needs_shipping";

export interface StatusChange {
  number: string;
  /** The status the merchant was looking at. If the order has moved since, nothing happens. */
  from: OrderStatus;
  to: OrderStatus;
  shippingFils?: number | null;
  restock?: boolean;
  note?: string;
}

/** Moves an order to its next status together with its stock, in one transaction. */
export function changeStatus(db: Db, c: StatusChange): Promise<ChangeResult> {
  return db.tx(async (q) => {
    const [o] = await q.query<{ id: string; status: OrderStatus; shipping_fils: number | null }>(
      "SELECT id, status, shipping_fils FROM orders WHERE number = $1 FOR UPDATE",
      [c.number],
    );
    if (!o || o.status !== c.from || !NEXT_STATUS[o.status].includes(c.to)) return "stale";
    const shipping = c.to === "confirmed" ? (c.shippingFils ?? o.shipping_fils) : o.shipping_fils;
    if (c.to === "confirmed" && shipping == null) return "needs_shipping";

    // Cancelling frees the reservation; shipping takes the goods out; a return may put them back.
    // A product that was never counted has stock NULL, which stays NULL through the arithmetic.
    let move: string | null = null;
    if (c.to === "cancelled") move = "reserved = reserved - $2";
    else if (c.to === "shipped") move = "reserved = reserved - $2, stock = stock - $2";
    else if (c.to === "returned" && c.restock) move = "stock = stock + $2";
    if (move) {
      const items = await q.query<{ handle: string; qty: number }>(
        "SELECT handle, qty FROM order_items WHERE order_id = $1",
        [o.id],
      );
      items.sort((a, b) => (a.handle < b.handle ? -1 : 1)); // same lock order as placeOrder
      for (const i of items) await q.query(`UPDATE products SET ${move} WHERE handle = $1`, [i.handle, i.qty]);
    }
    await q.query("UPDATE orders SET status = $2, shipping_fils = $3 WHERE id = $1", [o.id, c.to, shipping]);
    await q.query("INSERT INTO order_events (order_id, what, note) VALUES ($1, $2, $3)", [o.id, c.to, c.note ?? ""]);
    return "ok";
  });
}

/** Records that the cash for a delivered order reached the store. */
export function markPaid(db: Db, number: string): Promise<ChangeResult> {
  return db.tx(async (q) => {
    const [o] = await q.query<{ id: string }>(
      `UPDATE orders SET payment_status = 'paid'
       WHERE number = $1 AND status = 'delivered' AND payment_status = 'unpaid' RETURNING id`,
      [number],
    );
    if (!o) return "stale";
    await q.query("INSERT INTO order_events (order_id, what) VALUES ($1, 'paid')", [o.id]);
    return "ok";
  });
}

export const ORDERS_PER_PAGE = 30;
export interface OrderRow {
  number: string;
  status: OrderStatus;
  payment_status: "unpaid" | "paid";
  name: string;
  phone: string;
  emirate: string;
  subtotal_fils: number;
  shipping_fils: number | null;
  units: number;
  created_at: Date;
}

/** Escapes what ILIKE treats as wildcards. */
export const contains = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

export async function listOrders(db: Db, f: { status?: OrderStatus; search?: string; page: number }) {
  const where = `($1::text IS NULL OR status = $1::text)
    AND ($2::text IS NULL OR number ILIKE $2::text OR name ILIKE $2::text OR phone LIKE $3::text)`;
  const search = f.search?.trim() || null;
  // a phone is stored as +9715…, but people search for 05…
  const digits = search?.replace(/\D/g, "").replace(/^0+/, "");
  const params = [f.status ?? null, search && contains(search), digits && digits.length >= 4 ? `%${digits}%` : null];
  const rows = await db.query<OrderRow>(
    `SELECT number, status, payment_status, name, phone, emirate, subtotal_fils, shipping_fils, created_at,
       (SELECT sum(qty)::int FROM order_items WHERE order_id = orders.id) AS units
     FROM orders WHERE ${where} ORDER BY created_at DESC, id DESC LIMIT ${ORDERS_PER_PAGE} OFFSET $4`,
    [...params, (f.page - 1) * ORDERS_PER_PAGE],
  );
  const [{ n }] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM orders WHERE ${where}`, params);
  return { rows, total: n };
}

export async function orderTotals(db: Db) {
  const counts = await db.query<{ status: OrderStatus; n: number }>(
    "SELECT status, count(*)::int AS n FROM orders GROUP BY status",
  );
  const [{ due }] = await db.query<{ due: number }>(
    `SELECT COALESCE(sum(subtotal_fils + COALESCE(shipping_fils, 0)), 0)::float8 AS due
     FROM orders WHERE status = 'delivered' AND payment_status = 'unpaid'`,
  );
  return { counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<OrderStatus, number>>, due };
}

/** For the new-order alert on every dashboard page. */
export async function latestOrder(db: Db) {
  const [r] = await db.query<{ latest: number; pending: number }>(
    `SELECT COALESCE(max(id), 0)::int AS latest, (count(*) FILTER (WHERE status = 'pending'))::int AS pending FROM orders`,
  );
  return r;
}

export interface AdminOrder extends Omit<SavedOrder, "items"> {
  payment_status: "unpaid" | "paid";
  created_at: Date;
  items: (SavedOrder["items"][number] & { stock: number | null })[];
  events: { what: OrderStatus | "paid"; note: string; at: Date }[];
}

export async function getOrder(db: Db, number: string): Promise<AdminOrder | null> {
  const [o] = await db.query<Omit<AdminOrder, "items" | "events">>(
    `SELECT id, number, status, payment_status, name, phone, emirate, address, notes, subtotal_fils, shipping_fils, created_at
     FROM orders WHERE number = $1`,
    [number],
  );
  if (!o) return null;
  const items = await db.query<AdminOrder["items"][number]>(
    `SELECT i.handle, i.title, i.sku, i.image, i.unit_fils, i.qty, p.stock
     FROM order_items i LEFT JOIN products p USING (handle) WHERE i.order_id = $1 ORDER BY i.title`,
    [o.id],
  );
  const events = await db.query<AdminOrder["events"][number]>(
    "SELECT what, note, at FROM order_events WHERE order_id = $1 ORDER BY id",
    [o.id],
  );
  return { ...o, items, events };
}

export async function setShippingFils(db: Db, fils: number | null) {
  await db.query("UPDATE settings SET shipping_fils = $1", [fils]);
}
