import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { parseFils, parseQty, type OrderStatus } from "../src/lib/order-status.ts";
import { adminConfig, hashPassword, isSession, login, logout, type AdminConfig } from "../src/server/admin-auth.ts";
import { changeStatus, getOrder, listOrders, markPaid, orderTotals, setShippingFils } from "../src/server/admin-orders.ts";
import { importProducts, migrate, openPglite, openPostgres, type Db } from "../src/server/db.ts";
import { exportStock, importStock, listStock, parseCsv, setStock } from "../src/server/inventory.ts";
import { getProductRows, OrderError, placeOrder } from "../src/server/orders.ts";

let db: Db;
let conf: AdminConfig;
const product = (handle: string, available = true) => ({
  handle, title: `منتج ${handle}`, sku: `S-${handle}`, image: null, price_fils: 1000, compare_fils: null, available,
});

before(async () => {
  db = process.env.TEST_DATABASE_URL ? await openPostgres(process.env.TEST_DATABASE_URL) : await openPglite();
  await migrate(db);
  conf = { email: "owner@example.com", hash: await hashPassword("test-only-password") };
});
after(() => db.close());
beforeEach(async () => {
  await db.exec(`DELETE FROM orders; DELETE FROM products; DELETE FROM admin_sessions;
    UPDATE settings SET shipping_fils = NULL; UPDATE admin_login SET fails = 0, locked_until = NULL`);
  await importProducts(db, [product("a"), product("b"), product("off", false)]);
  await setStock(db, "a", 10);
});

let n = 0;
const order = async (lines = [{ h: "a", q: 2 }, { h: "b", q: 1 }], shipping: number | null = null) => {
  const saved = await placeOrder(db, {
    key: randomUUID(),
    lines,
    expectedFils: lines.reduce((s, l) => s + l.q * 1000, 0),
    expectedShippingFils: shipping,
    delivery: { name: "عميل تجريبي", phone: `050${String(++n).padStart(7, "0")}`, emirate: "دبي", address: "عنوان تجريبي", notes: "" },
  });
  return saved.number;
};
const stock = async (h: string) =>
  (await db.query<{ stock: number | null; reserved: number }>("SELECT stock, reserved FROM products WHERE handle = $1", [h]))[0];
const move = (number: string, from: OrderStatus, to: OrderStatus, more = {}) => changeStatus(db, { number, from, to, ...more });

test("a sale: confirm with a fee, ship, deliver, collect", async () => {
  const no = await order();
  assert.equal(await move(no, "pending", "confirmed"), "needs_shipping");
  assert.equal(await move(no, "pending", "confirmed", { shippingFils: 2500 }), "ok");
  assert.deepEqual(await stock("a"), { stock: 10, reserved: 2 });
  assert.equal(await markPaid(db, no), "stale");
  assert.equal(await move(no, "confirmed", "shipped"), "ok");
  assert.deepEqual(await stock("a"), { stock: 8, reserved: 0 });
  assert.deepEqual(await stock("b"), { stock: null, reserved: 0 });
  assert.equal(await move(no, "shipped", "delivered"), "ok");
  assert.equal((await orderTotals(db)).due, 5500);
  assert.equal(await markPaid(db, no), "ok");
  assert.equal(await markPaid(db, no), "stale");
  assert.equal((await orderTotals(db)).due, 0);
  const o = await getOrder(db, no);
  assert.deepEqual(o?.events.map((e) => e.what), ["pending", "confirmed", "shipped", "delivered", "paid"]);
});

test("cancelling releases the reservation, once", async () => {
  const no = await order();
  const both = await Promise.all([move(no, "pending", "cancelled", { note: "x" }), move(no, "pending", "cancelled")]);
  assert.deepEqual(both.sort(), ["ok", "stale"]);
  assert.deepEqual(await stock("a"), { stock: 10, reserved: 0 });
});

test("a refused delivery returns to stock only when asked", async () => {
  for (const [restock, left] of [[true, 10], [false, 8]] as const) {
    const no = await order();
    await move(no, "pending", "confirmed", { shippingFils: 0 });
    await move(no, "confirmed", "shipped");
    assert.equal(await move(no, "shipped", "returned", { restock }), "ok");
    assert.deepEqual(await stock("a"), { stock: left, reserved: 0 });
  }
});

test("steps cannot be skipped or repeated", async () => {
  const no = await order();
  for (const to of ["shipped", "delivered", "returned", "pending"] as const) assert.equal(await move(no, "pending", to), "stale");
  assert.equal(await move(no, "confirmed", "shipped"), "stale");
  assert.equal(await move("SV-0", "pending", "cancelled"), "stale");
  assert.deepEqual(await stock("a"), { stock: 10, reserved: 2 });
});

test("a fixed fee is saved on the order, and one the customer did not see is refused", async () => {
  await setShippingFils(db, 2000);
  await assert.rejects(order(), (e) => e instanceof OrderError && e.code === "price_changed");
  const no = await order(undefined, 2000);
  assert.equal((await getOrder(db, no))?.shipping_fils, 2000);
  assert.equal(await move(no, "pending", "confirmed"), "ok");
});

test("a count overrides the catalog flag, and cannot go below what is reserved", async () => {
  const shown = async () => (await getProductRows(db, ["off"])).map((r) => [r.available, r.left]);
  assert.deepEqual(await shown(), [[false, 0]]);
  await setStock(db, "off", 3);
  assert.deepEqual(await shown(), [[true, 3]]);
  await order([{ h: "off", q: 3 }]);
  assert.deepEqual(await shown(), [[false, 0]]);
  assert.equal(await setStock(db, "off", 2), false);
  assert.equal(await setStock(db, "off", 3), true);
  assert.equal(await setStock(db, "nope", 1), false);
});

test("stock sheet: exported, filled in and uploaded again", async () => {
  await importProducts(db, [{ ...product("f"), title: '=1+1, "x"' }]);
  await order();
  const csv = await exportStock(db);
  assert.ok(csv.includes(`"'=1+1, ""x"""`));
  assert.equal(parseCsv(csv).length, 5);
  const report = await importStock(db, "handle;sku;quantity\r\na;;1\r\nb;;٧\r\nf;;\r\noff;;-2\r\nzz;;4\r\nb;;9\r\n");
  assert.ok(report !== "columns");
  assert.deepEqual([report.updated, report.blank], [1, 1]);
  assert.deepEqual(report.problems.map((p) => [p.line, p.why]), [[2, "reserved"], [5, "quantity"], [6, "unknown"], [7, "repeated"]]);
  assert.equal((await stock("b")).stock, 7);
  assert.equal(await importStock(db, "name,count\na,1"), "columns");
});

test("searching", async () => {
  const no = await order();
  const total = async (search: string) => (await listOrders(db, { search, page: 1 })).total;
  for (const search of [no, "عميل", `050${String(n).padStart(7, "0")}`]) assert.equal(await total(search), 1, search);
  for (const search of ["%", "لا أحد"]) assert.equal(await total(search), 0, search);
  assert.equal((await listOrders(db, { status: "shipped", page: 1 })).total, 0);
  assert.equal((await listStock(db, { search: "منتج s-a", page: 1 })).total, 1);
  assert.equal((await listStock(db, { filter: "uncounted", page: 1 })).total, 2);
});

test("login: wrong tries lock, a new password ends sessions", async () => {
  assert.equal(await login(db, conf, "other@example.com", "test-only-password"), "wrong");
  const r = await login(db, conf, " Owner@Example.com ", "test-only-password");
  assert.ok(typeof r === "object");
  assert.equal(await isSession(db, conf, r.token), true);
  assert.equal(await isSession(db, conf, "x"), false);
  assert.equal(await isSession(db, conf, undefined), false);
  assert.equal(await isSession(db, { ...conf, hash: "scrypt:other" }, r.token), false);
  await logout(db, r.token);
  assert.equal(await isSession(db, conf, r.token), false);
  const tries = await Promise.all(Array.from({ length: 6 }, () => login(db, conf, conf.email, "no")));
  // which parallel try gets the row lock first is up to the database
  assert.deepEqual(tries.sort().reverse(), ["wrong", "wrong", "wrong", "wrong", "locked", "locked"]);
  assert.equal(await login(db, conf, conf.email, "test-only-password"), "locked");
  assert.equal(adminConfig({ ADMIN_EMAIL: "a@b.c", ADMIN_PASSWORD_HASH: "plain" }), null);
});

test("numbers", () => {
  assert.deepEqual(["25", "25.5", "٢٥٫٥٠", "0"].map(parseFils), [2500, 2550, 2550, 0]);
  for (const bad of ["", "-1", "1.234", "abc", "99999"]) assert.equal(parseFils(bad), null);
  assert.deepEqual(["0", "٧", "1.5", "-1", ""].map(parseQty), [0, 7, null, null, null]);
});
