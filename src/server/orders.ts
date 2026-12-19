import { randomBytes } from "node:crypto";
import type { DiscountProblem } from "../domain/discounts.ts";
import { normalizePhone, type OrderRequest } from "../domain/order-input.ts";
import type { OrderStatus } from "../domain/order-status.ts";
import type { Db, Queryable } from "./db.ts";
import { quoteDiscount, spendDiscount } from "./discounts.ts";

/** Open orders one phone may place per hour: COD holds stock, so this limits fake orders. */
export const MAX_ORDERS_PER_HOUR = 5;

export type OrderProblem = "unavailable" | "price_changed" | "too_many" | "discount";
export class OrderError extends Error {
  code: OrderProblem;
  products: { title: string; left: number }[];
  discount?: DiscountProblem;
  constructor(code: OrderProblem, more: { products?: { title: string; left: number }[]; discount?: DiscountProblem } = {}) {
    super(code);
    this.code = code;
    this.products = more.products ?? [];
    this.discount = more.discount;
  }
}

/** Units a customer can order; NULL = not counted, so no limit. A count overrides the catalog's flag. */
const FREE = `CASE WHEN COALESCE(price_fils, 0) = 0 OR hidden THEN 0 WHEN stock IS NOT NULL THEN stock - reserved
  WHEN available THEN NULL ELSE 0 END`;

/**
 * Places a cash-on-delivery order in one transaction: reserve stock, price and discount from the database, save.
 * Repeating a request key returns the first order instead of creating another.
 */
export async function placeOrder(db: Db, req: OrderRequest): Promise<{ number: string; token: string; replayed?: true }> {
  const phone = normalizePhone(req.delivery.phone);
  if (!phone) throw new Error("placeOrder needs a validated request");
  return db.tx(async (q) => {
    // serialize retries of one request, and orders from one phone
    await q.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 1))", [phone]);
    await q.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 2))", [req.key]);
    const [existing] = await q.query<{ number: string; token: string }>(
      "SELECT number, token FROM orders WHERE request_key = $1",
      [req.key],
    );
    if (existing) return { ...existing, replayed: true };

    const [{ n }] = await q.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM orders
       WHERE phone = $1 AND status = 'pending' AND created_at > now() - interval '1 hour'`,
      [phone],
    );
    if (n >= MAX_ORDERS_PER_HOUR) throw new OrderError("too_many");

    // a fixed lock order keeps two overlapping orders from deadlocking
    const lines = [...req.lines].sort((a, b) => (a.h < b.h ? -1 : 1));
    const items: { handle: string; title: string; sku: string; image: string | null; unit_fils: number; compare_fils: number | null; qty: number }[] = [];
    const missing: { title: string; left: number }[] = [];
    for (const l of lines) {
      const [p] = await q.query<{ title: string; sku: string; image: string | null; price_fils: number; compare_fils: number | null }>(
        `UPDATE products SET reserved = reserved + $2
         WHERE handle = $1 AND price_fils > 0 AND NOT hidden
           AND CASE WHEN stock IS NULL THEN available ELSE stock - reserved >= $2 END
         RETURNING title, sku, image, price_fils, compare_fils`,
        [l.h, l.q],
      );
      if (p) {
        items.push({ handle: l.h, title: p.title, sku: p.sku, image: p.image, unit_fils: p.price_fils, compare_fils: p.compare_fils, qty: l.q });
      } else {
        const [row] = await q.query<{ title: string; left: number }>(
          `SELECT title, ${FREE} AS left FROM products WHERE handle = $1`,
          [l.h],
        );
        missing.push(row ?? { title: l.h, left: 0 });
      }
    }
    if (missing.length) throw new OrderError("unavailable", { products: missing }); // rolls every reservation back

    const subtotal = items.reduce((sum, i) => sum + i.unit_fils * i.qty, 0);
    const shipping = await getShippingFils(q);
    if (subtotal !== req.expectedFils || shipping !== req.expectedShippingFils) throw new OrderError("price_changed");
    const discount = req.code ? await spendDiscount(q, { code: req.code, phone, lines: items }) : null;
    if (discount && "problem" in discount) throw new OrderError("discount", { discount: discount.problem });
    if ((discount?.fils ?? 0) !== req.expectedDiscountFils) throw new OrderError("price_changed");

    const d = req.delivery;
    const [order] = await q.query<{ id: string; number: string; token: string }>(
      `INSERT INTO orders (token, request_key, name, phone, emirate, address, notes, subtotal_fils, shipping_fils,
         discount_code, discount_fils)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id, number, token`,
      [
        randomBytes(24).toString("base64url"), req.key, d.name.trim(), phone, d.emirate, d.address.trim(), d.notes.trim(),
        subtotal, shipping, discount?.code ?? null, discount?.fils ?? 0,
      ],
    );
    await q.query(
      `INSERT INTO order_items (order_id, handle, title, sku, image, unit_fils, qty)
       SELECT $1, * FROM jsonb_to_recordset($2::jsonb)
         AS r(handle text, title text, sku text, image text, unit_fils int, qty int)`,
      [order.id, JSON.stringify(items)],
    );
    await q.query("INSERT INTO order_events (order_id, what) VALUES ($1, 'pending')", [order.id]);
    return { number: order.number, token: order.token };
  });
}

export interface SavedOrder {
  id: string;
  number: string;
  status: OrderStatus;
  name: string;
  phone: string;
  emirate: string;
  address: string;
  notes: string;
  subtotal_fils: number;
  discount_code: string | null;
  discount_fils: number;
  shipping_fils: number | null;
  items: { handle: string; title: string; sku: string; image: string | null; unit_fils: number; qty: number }[];
}

export async function getOrderByToken(db: Db, token: string): Promise<SavedOrder | null> {
  const [o] = await db.query<Omit<SavedOrder, "items">>(
    `SELECT id, number, status, name, phone, emirate, address, notes, subtotal_fils, discount_code, discount_fils, shipping_fils
     FROM orders WHERE token = $1`,
    [token],
  );
  if (!o) return null;
  const items = await db.query<SavedOrder["items"][number]>(
    "SELECT handle, title, sku, image, unit_fils, qty FROM order_items WHERE order_id = $1 ORDER BY title",
    [o.id],
  );
  return { ...o, items };
}

export interface ProductRow {
  handle: string;
  title: string;
  sku: string;
  image: string | null;
  price_fils: number | null;
  compare_fils: number | null;
  available: boolean;
  /** Units a customer can still order; null = not counted. */
  left: number | null;
}

export function getProductRows(db: Db, handles: string[]): Promise<ProductRow[]> {
  return db.query<ProductRow>(
    `SELECT handle, title, sku, image, price_fils, compare_fils, ${FREE} AS left,
       (COALESCE(${FREE}, 1) > 0) AS available
     FROM products WHERE handle = ANY($1::text[])`,
    [handles],
  );
}

/** The fixed delivery fee for new orders, or null when it is agreed on confirmation. */
export async function getShippingFils(q: Queryable): Promise<number | null> {
  return (await q.query<{ shipping_fils: number | null }>("SELECT shipping_fils FROM settings"))[0].shipping_fils;
}

/**
 * An order the merchant takes by phone or WhatsApp: same rules as the store's checkout, at today's prices. What the server
 * reads here stands for what a customer would have seen on the page.
 */
export async function placeOrderFor(
  db: Db,
  o: Pick<OrderRequest, "key" | "lines" | "code" | "delivery">,
): Promise<{ number: string; replayed?: true }> {
  // a repeated request: its code may be used up by the first one
  const [first] = await db.query<{ number: string }>("SELECT number FROM orders WHERE request_key = $1", [o.key]);
  if (first) return { ...first, replayed: true };
  const [rows, expectedShippingFils] = await Promise.all([getProductRows(db, o.lines.map((l) => l.h)), getShippingFils(db)]);
  const price = new Map(rows.map((r) => [r.handle, r.price_fils ?? 0]));
  const quote = o.code ? await quoteDiscount(db, { code: o.code, phone: normalizePhone(o.delivery.phone), lines: o.lines }) : null;
  if (quote && "problem" in quote) throw new OrderError("discount", { discount: quote.problem });
  return placeOrder(db, {
    ...o,
    expectedFils: o.lines.reduce((sum, l) => sum + (price.get(l.h) ?? 0) * l.q, 0),
    expectedShippingFils,
    expectedDiscountFils: quote?.fils ?? 0,
  });
}
