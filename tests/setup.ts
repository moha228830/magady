import { randomUUID } from "node:crypto";
import type { Delivery, OrderRequest } from "../src/domain/order-input.ts";
import { migrate, openPglite, openPostgres, type Db } from "../src/server/db.ts";

/** TEST_DATABASE_URL must be an empty throw-away database; the default is in-memory PostgreSQL. */
export async function openTestDb(): Promise<Db> {
  const db = process.env.TEST_DATABASE_URL ? await openPostgres(process.env.TEST_DATABASE_URL) : await openPglite();
  await migrate(db);
  return db;
}

export const emptyDb = (db: Db) =>
  db.exec(`DELETE FROM orders; DELETE FROM products; DELETE FROM rescuers; DELETE FROM discounts; DELETE FROM rate_limits;
    DELETE FROM admin_log; DELETE FROM admin_sessions; DELETE FROM push_subscriptions; DELETE FROM staff;
    DELETE FROM media; DELETE FROM collections; DELETE FROM texts;
    UPDATE settings SET shipping_fils = NULL, owner_hash = NULL, owner_hash_over = NULL, theme = DEFAULT, contacts = DEFAULT`);

export const testProduct = (handle: string, over: object = {}) => ({
  handle, title: `T ${handle}`, sku: `S-${handle}`, image: null, price_fils: 1000, compare_fils: null, available: true, ...over,
});

let n = 0;
export const nextPhone = () => `050${String(++n).padStart(7, "0")}`;
export const testOrder = (lines: OrderRequest["lines"], expectedFils: number, over: Partial<OrderRequest> & { to?: Partial<Delivery> } = {}): OrderRequest => {
  const { to, ...rest } = over;
  return {
    key: randomUUID(), lines, expectedFils, expectedShippingFils: null, code: null, expectedDiscountFils: 0,
    delivery: { name: "عميل تجريبي", phone: nextPhone(), emirate: "دبي", address: "عنوان تجريبي", notes: "", ...to },
    ...rest,
  };
};
