import { normalizePhone, type Delivery } from "../domain/order-input.ts";
import { NEXT_STATUS, orderTotal, STATUS_LABELS, type OrderStatus } from "../domain/order-status.ts";
import { contains, toCsv } from "./csv.ts";
import type { Db } from "./db.ts";
import { releaseDiscount } from "./discounts.ts";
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
    const [o] = await q.query<{ id: string; status: OrderStatus; shipping_fils: number | null; discount_code: string | null }>(
      "SELECT id, status, shipping_fils, discount_code FROM orders WHERE number = $1 FOR UPDATE",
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
      for (const i of items) {
        const [p] = await q.query<{ stock: number | null }>(`UPDATE products SET ${move} WHERE handle = $1 RETURNING stock`, [i.handle, i.qty]);
        if (p?.stock == null || c.to === "cancelled") continue; // nothing left the shelf
        await q.query("INSERT INTO stock_moves (handle, was, now, why, order_number) VALUES ($1, $2, $3, $4, $5)", [
          i.handle, c.to === "shipped" ? p.stock + i.qty : p.stock - i.qty, p.stock, c.to, c.number,
        ]);
      }
    }
    if (c.to === "cancelled" && o.discount_code) await releaseDiscount(q, o.discount_code);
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

/** A note for the store only; the customer never sees it. */
export async function addNote(db: Db, number: string, note: string): Promise<boolean> {
  const rows = await db.query(
    "INSERT INTO order_events (order_id, what, note) SELECT id, 'note', $2 FROM orders WHERE number = $1 RETURNING id",
    [number, note],
  );
  return rows.length > 0;
}

/** Corrects where an order goes, until it leaves the store. `d` is already validated. */
export function updateDelivery(db: Db, number: string, d: Delivery): Promise<boolean> {
  return db.tx(async (q) => {
    const [o] = await q.query<{ id: string }>(
      `UPDATE orders SET name = $2, phone = $3, emirate = $4, address = $5, notes = $6
       WHERE number = $1 AND status IN ('pending','confirmed') RETURNING id`,
      [number, d.name.trim(), normalizePhone(d.phone), d.emirate, d.address.trim(), d.notes.trim()],
    );
    if (!o) return false;
    await q.query("INSERT INTO order_events (order_id, what, note) VALUES ($1, 'note', 'تعديل بيانات التوصيل')", [o.id]);
    return true;
  });
}

export const ORDERS_PER_PAGE = 30;
const EXPORT_LIMIT = 20_000;
export interface OrderRow {
  number: string;
  status: OrderStatus;
  payment_status: "unpaid" | "paid";
  name: string;
  phone: string;
  emirate: string;
  subtotal_fils: number;
  discount_fils: number;
  shipping_fils: number | null;
  units: number;
  created_at: Date;
}
export const ORDER_ROW = `number, status, payment_status, name, phone, emirate, subtotal_fils, discount_fils, shipping_fils, created_at,
  (SELECT sum(qty)::int FROM order_items WHERE order_id = orders.id) AS units`;

export interface OrderFilter {
  status?: OrderStatus;
  search?: string;
  emirate?: string;
  /** Delivered, but the cash has not reached the store. */
  due?: boolean;
  /** Days in the store's time zone, both included. */
  from?: string | null;
  to?: string | null;
}

const ORDER_WHERE = `($1::text IS NULL OR status = $1::text)
  AND ($2::text IS NULL OR number ILIKE $2::text OR name ILIKE $2::text OR phone LIKE $3::text)
  AND ($4::text IS NULL OR emirate = $4::text)
  AND (NOT $5::boolean OR (status = 'delivered' AND payment_status = 'unpaid'))
  AND ($6::text IS NULL OR created_at >= $6::text::date::timestamp AT TIME ZONE 'Asia/Dubai')
  AND ($7::text IS NULL OR created_at < ($7::text::date + 1)::timestamp AT TIME ZONE 'Asia/Dubai')`;
function orderParams(f: OrderFilter) {
  const search = f.search?.trim() || null;
  return [f.status ?? null, search && contains(search), phonePart(search), f.emirate || null, f.due ?? false, f.from ?? null, f.to ?? null];
}

/** A phone is stored as +9715…, but people search for 05… */
export function phonePart(search: string | null | undefined): string | null {
  const digits = search?.replace(/\D/g, "").replace(/^0+/, "");
  return digits && digits.length >= 4 ? `%${digits}%` : null;
}

const readOrders = (db: Db, f: OrderFilter, limit: number, offset: number) =>
  db.query<OrderRow>(
    `SELECT ${ORDER_ROW} FROM orders WHERE ${ORDER_WHERE} ORDER BY created_at DESC, id DESC LIMIT $8 OFFSET $9`,
    [...orderParams(f), limit, offset],
  );

export async function listOrders(db: Db, f: OrderFilter & { page: number }) {
  const [rows, [{ n }]] = await Promise.all([
    readOrders(db, f, ORDERS_PER_PAGE, (f.page - 1) * ORDERS_PER_PAGE),
    db.query<{ n: number }>(`SELECT count(*)::int AS n FROM orders WHERE ${ORDER_WHERE}`, orderParams(f)),
  ]);
  return { rows, total: n };
}

export async function exportOrders(db: Db, f: OrderFilter): Promise<string> {
  const money = (fils: number | null) => (fils == null ? "" : (fils / 100).toFixed(2));
  return toCsv(
    ["order", "date", "status", "payment", "name", "phone", "emirate", "units", "subtotal", "discount", "shipping", "total"],
    (await readOrders(db, f, EXPORT_LIMIT, 0)).map((o) => [
      o.number, o.created_at.toISOString(), STATUS_LABELS[o.status], o.payment_status, o.name, o.phone, o.emirate, o.units,
      money(o.subtotal_fils), money(o.discount_fils), money(o.shipping_fils), money(orderTotal(o)),
    ]),
  );
}

export async function orderTotals(db: Db) {
  const counts = await db.query<{ status: OrderStatus; n: number }>(
    "SELECT status, count(*)::int AS n FROM orders GROUP BY status",
  );
  const [{ due }] = await db.query<{ due: number }>(
    `SELECT COALESCE(sum(subtotal_fils - discount_fils + COALESCE(shipping_fils, 0)), 0)::float8 AS due
     FROM orders WHERE status = 'delivered' AND payment_status = 'unpaid'`,
  );
  return { counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<OrderStatus, number>>, due };
}

export interface AdminOrder extends Omit<SavedOrder, "items"> {
  payment_status: "unpaid" | "paid";
  created_at: Date;
  items: (SavedOrder["items"][number] & { stock: number | null })[];
  events: { what: OrderStatus | "paid" | "note"; note: string; at: Date }[];
}

export async function getOrder(db: Db, number: string): Promise<AdminOrder | null> {
  const [o] = await db.query<Omit<AdminOrder, "items" | "events">>(
    `SELECT id, number, status, payment_status, name, phone, emirate, address, notes, subtotal_fils,
       discount_code, discount_fils, shipping_fils, created_at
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
