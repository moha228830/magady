import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { normalizePhone, parseOrderRequest, validateDelivery, type OrderRequest } from "../src/lib/order-input.ts";
import { importProducts, migrate, openPglite, openPostgres, type Db } from "../src/server/db.ts";
import { getOrderByToken, getProductRows, MAX_ORDERS_PER_HOUR, OrderError, placeOrder } from "../src/server/orders.ts";

// TEST_DATABASE_URL must be an empty throw-away database; the default is in-memory PostgreSQL.
let db: Db;
const product = (handle: string, price_fils: number | null, available = true) => ({
  handle, title: `T ${handle}`, sku: `S-${handle}`, image: null, price_fils, compare_fils: null, available,
});
const SEED = [product("a", 15840), product("b", 28875), product("off", 1000, false), product("noprice", null)];

before(async () => {
  db = process.env.TEST_DATABASE_URL ? await openPostgres(process.env.TEST_DATABASE_URL) : await openPglite();
  await migrate(db);
});
after(() => db.close());
beforeEach(async () => {
  await db.exec("DELETE FROM orders; DELETE FROM products");
  await importProducts(db, SEED);
  await db.query("UPDATE products SET stock = 5 WHERE handle = 'a'");
});

let n = 0;
const req = (lines: OrderRequest["lines"], expectedFils: number, over: Partial<OrderRequest> = {}): OrderRequest => ({
  key: randomUUID(),
  lines,
  expectedFils,
  expectedShippingFils: null,
  delivery: { name: "عميل تجريبي", phone: `050${String(++n).padStart(7, "0")}`, emirate: "دبي", address: "عنوان تجريبي", notes: "" },
  ...over,
});
const reserved = async (h: string) =>
  (await db.query<{ reserved: number }>("SELECT reserved FROM products WHERE handle = $1", [h]))[0].reserved;
const orderCount = async () => (await db.query<{ n: number }>("SELECT count(*)::int AS n FROM orders"))[0].n;
const fails = (p: Promise<unknown>, code: string) =>
  assert.rejects(p, (e) => e instanceof OrderError && e.code === code);

test("saves the order with database prices and reserves stock", async () => {
  const { token, number } = await placeOrder(db, req([{ h: "a", q: 2 }, { h: "b", q: 1 }], 60555));
  const o = await getOrderByToken(db, token);
  assert.match(number, /^SV-\d+$/);
  assert.equal(o?.subtotal_fils, 60555);
  assert.equal(o?.shipping_fils, null);
  assert.equal(o?.status, "pending");
  assert.deepEqual(o?.items.map((i) => [i.handle, i.qty, i.unit_fils]), [["a", 2, 15840], ["b", 1, 28875]]);
  assert.equal(await reserved("a"), 2);
});

test("a price the customer did not see is refused and nothing is kept", async () => {
  await fails(placeOrder(db, req([{ h: "a", q: 1 }], 1)), "price_changed");
  assert.equal(await reserved("a"), 0);
  assert.equal(await orderCount(), 0);
});

test("a short line refuses the whole order and releases the others", async () => {
  await assert.rejects(placeOrder(db, req([{ h: "a", q: 6 }, { h: "b", q: 1 }], 123915)), (e) => {
    assert.ok(e instanceof OrderError);
    assert.deepEqual(e.products, [{ title: "T a", left: 5 }]);
    return true;
  });
  assert.equal(await reserved("b"), 0);
});

test("sold out, unpriced and unknown products are refused", async () => {
  for (const h of ["off", "noprice", "nope"]) await fails(placeOrder(db, req([{ h, q: 1 }], 0)), "unavailable");
});

test("the same request sent twice makes one order", async () => {
  const r = req([{ h: "a", q: 1 }], 15840);
  const [x, y] = await Promise.all([placeOrder(db, r), placeOrder(db, r)]);
  assert.equal(x.number, y.number);
  assert.equal(await orderCount(), 1);
  assert.equal(await reserved("a"), 1);
});

test("parallel orders never oversell", async () => {
  const all = await Promise.allSettled(Array.from({ length: 12 }, () => placeOrder(db, req([{ h: "a", q: 1 }], 15840))));
  assert.equal(all.filter((r) => r.status === "fulfilled").length, 5);
  assert.equal(await reserved("a"), 5);
  const [row] = await getProductRows(db, ["a"]);
  assert.deepEqual([row.available, row.left], [false, 0]);
});

test("one phone cannot hold stock with endless orders", async () => {
  const delivery = req([], 0).delivery;
  for (let i = 0; i < MAX_ORDERS_PER_HOUR; i++) await placeOrder(db, req([{ h: "b", q: 1 }], 28875, { delivery }));
  await fails(placeOrder(db, req([{ h: "b", q: 1 }], 28875, { delivery })), "too_many");
});

test("re-importing the catalog updates prices but keeps stock, reservations and old orders", async () => {
  const { token } = await placeOrder(db, req([{ h: "a", q: 2 }], 31680));
  await importProducts(db, [product("a", 9900)]);
  const [row] = await getProductRows(db, ["a"]);
  assert.deepEqual([row.price_fils, row.left], [9900, 3]);
  assert.equal((await getOrderByToken(db, token))?.items[0].unit_fils, 15840);
});

test("input rules", () => {
  for (const p of ["0501234567", "+971 50 123 4567", "00971501234567", "٠٥٠١٢٣٤٥٦٧"])
    assert.equal(normalizePhone(p), "+971501234567");
  for (const p of ["", "021234567", "05012345", "+966501234567"]) assert.equal(normalizePhone(p), null);
  const good = req([{ h: "a", q: 1 }], 1);
  assert.deepEqual(validateDelivery(good.delivery), {});
  assert.equal(Object.keys(validateDelivery({ name: "", phone: "", emirate: "الرياض", address: "", notes: "" })).length, 4);
  assert.ok(parseOrderRequest(good));
  for (const q of [0, -1, 1.5, 100, "2"]) assert.equal(parseOrderRequest({ ...good, lines: [{ h: "a", q }] }), null);
  for (const bad of [null, [], {}, { ...good, lines: [] }, { ...good, key: "x" }, { ...good, lines: [{ h: "a", q: 1 }, { h: "a", q: 1 }] }])
    assert.equal(parseOrderRequest(bad), null);
});
