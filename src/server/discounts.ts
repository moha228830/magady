import {
  discountFils,
  normalizeCode,
  subtotalOf,
  type DiscountProblem,
  type DiscountRule,
  type PricedLine,
} from "../domain/discounts.ts";
import type { Db, Queryable } from "./db.ts";

export interface Discount extends DiscountRule {
  code: string;
  min_fils: number;
  max_uses: number | null;
  uses: number;
  once: boolean;
  phone: string | null;
  ends_on: string | null;
  active: boolean;
  expired: boolean;
  note: string;
  created_at: Date;
}
const COLUMNS = `code, kind, value, combines, min_fils, max_uses, uses, once, phone, ends_on::text AS ends_on, active, note, created_at,
  COALESCE(ends_on < (now() AT TIME ZONE 'Asia/Dubai')::date, false) AS expired`;

interface Attempt {
  code: string;
  phone: string | null;
  lines: PricedLine[];
}
type Quote = { code: string; fils: number } | { problem: DiscountProblem };

async function check(q: Queryable, a: Attempt, lock: "" | "FOR UPDATE"): Promise<Quote> {
  const code = normalizeCode(a.code);
  const [d] = code ? await q.query<Discount>(`SELECT ${COLUMNS} FROM discounts WHERE code = $1 ${lock}`, [code]) : [];
  if (!d || !d.active) return { problem: "unknown" };
  if (d.expired) return { problem: "expired" };
  if (d.max_uses != null && d.uses >= d.max_uses) return { problem: "used_up" };
  if (d.phone && d.phone !== a.phone) return { problem: "phone" };
  if (subtotalOf(a.lines) < d.min_fils) return { problem: "minimum" };
  if (d.once && a.phone) {
    const used = await q.query("SELECT 1 FROM orders WHERE phone = $1 AND discount_code = $2 AND status <> 'cancelled' LIMIT 1", [
      a.phone,
      d.code,
    ]);
    if (used.length) return { problem: "once" };
  }
  return { code: d.code, fils: discountFils(d, a.lines) };
}

/** What a code would take off this cart, without using it up. */
export async function quoteDiscount(db: Db, a: { code: string; phone: string | null; lines: { h: string; q: number }[] }): Promise<Quote> {
  const rows = await db.query<{ handle: string; price_fils: number; compare_fils: number | null }>(
    "SELECT handle, price_fils, compare_fils FROM products WHERE handle = ANY($1::text[]) AND price_fils IS NOT NULL",
    [a.lines.map((l) => l.h)],
  );
  const qty = new Map(a.lines.map((l) => [l.h, l.q]));
  const lines = rows.map((r) => ({ unit_fils: r.price_fils, compare_fils: r.compare_fils, qty: qty.get(r.handle)! }));
  return check(db, { ...a, lines }, "");
}

/** Inside placeOrder's transaction: the row lock keeps two orders from sharing the last use. */
export async function spendDiscount(q: Queryable, a: Attempt): Promise<Quote> {
  const quote = await check(q, a, "FOR UPDATE");
  if ("code" in quote) await q.query("UPDATE discounts SET uses = uses + 1 WHERE code = $1", [quote.code]);
  return quote;
}
export async function releaseDiscount(q: Queryable, code: string) {
  await q.query("UPDATE discounts SET uses = GREATEST(uses - 1, 0) WHERE code = $1", [code]);
}

/* ------------------------------------------------------------------ dashboard */

export type NewDiscount = Pick<
  Discount,
  "code" | "kind" | "value" | "combines" | "min_fils" | "max_uses" | "once" | "phone" | "ends_on" | "note"
>;
/** False when the code already exists. */
export async function createDiscount(q: Queryable, d: NewDiscount): Promise<boolean> {
  const rows = await q.query(
    `INSERT INTO discounts (code, kind, value, combines, min_fils, max_uses, once, phone, ends_on, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (code) DO NOTHING RETURNING code`,
    [d.code, d.kind, d.value, d.kind === "fixed" || d.combines, d.min_fils, d.max_uses, d.once, d.phone, d.ends_on, d.note],
  );
  return rows.length > 0;
}
export async function setDiscountActive(q: Queryable, code: string, active: boolean): Promise<boolean> {
  return (await q.query("UPDATE discounts SET active = $2 WHERE code = $1 RETURNING code", [code, active])).length > 0;
}

export const DISCOUNTS_PER_PAGE = 50;
/** Each code with what it brought in: orders that were not cancelled or returned. */
export async function listDiscounts(db: Db, page: number) {
  const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM discounts");
  const rows = await db.query<Discount & { given: number; sales: number }>(
    `SELECT ${COLUMNS}, COALESCE(o.given, 0)::float8 AS given, COALESCE(o.sales, 0)::float8 AS sales
     FROM discounts LEFT JOIN (
       SELECT discount_code, sum(discount_fils) AS given, sum(subtotal_fils - discount_fils) AS sales
       FROM orders WHERE discount_code IS NOT NULL AND status NOT IN ('cancelled','returned') GROUP BY discount_code
     ) o ON o.discount_code = code
     ORDER BY created_at DESC, code LIMIT ${DISCOUNTS_PER_PAGE} OFFSET $1`,
    [(page - 1) * DISCOUNTS_PER_PAGE],
  );
  return { rows, total: n };
}
