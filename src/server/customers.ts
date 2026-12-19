import { ORDER_ROW, phonePart, type OrderRow } from "./admin-orders.ts";
import { contains, toCsv } from "./csv.ts";
import type { Db } from "./db.ts";

/** A customer is a phone number: the store has no accounts. Name and emirate come from the latest order. */
export interface Customer {
  phone: string;
  name: string;
  emirate: string;
  address: string;
  orders: number;
  /** Cancelled or returned. */
  lost: number;
  spent: number;
  first_at: Date;
  last_at: Date;
}
const SORTS = { recent: "last_at DESC", spent: "spent DESC", orders: "orders DESC" };
export type CustomerSort = keyof typeof SORTS;
export const isCustomerSort = (v: unknown): v is CustomerSort => typeof v === "string" && Object.hasOwn(SORTS, v);
export const CUSTOMERS_PER_PAGE = 30;
const EXPORT_LIMIT = 20_000;

const GROUPED = `SELECT phone,
    (array_agg(name ORDER BY id DESC))[1] AS name, (array_agg(emirate ORDER BY id DESC))[1] AS emirate,
    (array_agg(address ORDER BY id DESC))[1] AS address,
    count(*)::int AS orders, (count(*) FILTER (WHERE status IN ('cancelled','returned')))::int AS lost,
    COALESCE(sum(subtotal_fils - discount_fils) FILTER (WHERE status NOT IN ('cancelled','returned')), 0)::float8 AS spent,
    min(created_at) AS first_at, max(created_at) AS last_at
  FROM orders GROUP BY phone`;

export async function listCustomers(db: Db, f: { search?: string; sort: CustomerSort; page: number }) {
  const search = f.search?.trim() || null;
  const params = [search && contains(search), phonePart(search)];
  const from = `FROM (${GROUPED}) c WHERE ($1::text IS NULL OR name ILIKE $1::text OR phone LIKE $2::text)`;
  const [{ n }] = await db.query<{ n: number }>(`SELECT count(*)::int AS n ${from}`, params);
  const rows = await db.query<Customer>(
    `SELECT * ${from} ORDER BY ${SORTS[f.sort]}, phone LIMIT ${CUSTOMERS_PER_PAGE} OFFSET $3`,
    [...params, (f.page - 1) * CUSTOMERS_PER_PAGE],
  );
  return { rows, total: n };
}

export async function getCustomer(db: Db, phone: string): Promise<(Customer & { history: OrderRow[] }) | null> {
  const [customer] = await db.query<Customer>(`SELECT * FROM (${GROUPED}) c WHERE phone = $1`, [phone]);
  if (!customer) return null;
  const history = await db.query<OrderRow>(`SELECT ${ORDER_ROW} FROM orders WHERE phone = $1 ORDER BY id DESC LIMIT 100`, [phone]);
  return { ...customer, history };
}

export async function exportCustomers(db: Db): Promise<string> {
  const rows = await db.query<Customer>(`${GROUPED} ORDER BY max(created_at) DESC LIMIT ${EXPORT_LIMIT}`);
  return toCsv(
    ["name", "phone", "emirate", "orders", "cancelled_or_returned", "spent_aed", "last_order"],
    rows.map((c) => [c.name, c.phone, c.emirate, c.orders, c.lost, (c.spent / 100).toFixed(2), c.last_at.toISOString().slice(0, 10)]),
  );
}
