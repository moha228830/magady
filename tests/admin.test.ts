import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { MAX_PRICE_FILS, parseFils, parseQty } from "../src/domain/numbers.ts";
import type { OrderStatus } from "../src/domain/order-status.ts";
import { adminConfig, hashPassword, sessionAccount, listSessions, login, logout, logoutOthers, type AdminConfig } from "../src/server/admin-auth.ts";
import { changeStatus, getOrder, listOrders, markPaid, orderTotals, setShippingFils } from "../src/server/admin-orders.ts";
import { parseCsv } from "../src/server/csv.ts";
import { importProducts, type Db } from "../src/server/db.ts";
import { exportStock, importStock, listStock, setStock } from "../src/server/inventory.ts";
import { getProductRows, OrderError, placeOrder } from "../src/server/orders.ts";
import { emptyDb, openTestDb, testOrder } from "./setup.ts";

let db: Db;
let conf: AdminConfig;
const product = (handle: string, available = true) => ({
  handle, title: `منتج ${handle}`, sku: `S-${handle}`, image: null, price_fils: 1000, compare_fils: null, available,
});

before(async () => {
  db = await openTestDb();
  conf = { email: "owner@example.com", hash: await hashPassword("test-only-password") };
});
after(() => db.close());
beforeEach(async () => {
  await emptyDb(db);
  await importProducts(db, [product("a"), product("b"), product("off", false)]);
  await setStock(db, "a", 10);
});

let phone = "";
const order = async (lines = [{ h: "a", q: 2 }, { h: "b", q: 1 }], expectedShippingFils: number | null = null) => {
  const request = testOrder(lines, lines.reduce((s, l) => s + l.q * 1000, 0), { expectedShippingFils });
  phone = request.delivery.phone;
  return (await placeOrder(db, request)).number;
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
  assert.equal(await move("VS-0", "pending", "cancelled"), "stale");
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
  for (const search of [no, "عميل", phone]) assert.equal(await total(search), 1, search);
  for (const search of ["%", "لا أحد"]) assert.equal(await total(search), 0, search);
  assert.equal((await listOrders(db, { status: "shipped", page: 1 })).total, 0);
  assert.equal((await listStock(db, { search: "منتج s-a", page: 1 })).total, 1);
  assert.equal((await listStock(db, { filter: "uncounted", page: 1 })).total, 2);
});

const signIn = (password: string, over = {}) => login(db, conf, { email: conf.email, password, address: "x", ...over });

test("login: a new password ends sessions, and one session can end the others", async () => {
  const good = "test-only-password";
  assert.equal(await signIn(good, { email: "other@example.com" }), "wrong");
  const r = await signIn(good, { email: " Owner@Example.com ", device: "phone" });
  const other = await signIn(good);
  assert.ok(typeof r === "object" && typeof other === "object");
  for (const [token, c, ok] of [[r.token, conf, true], ["x", conf, false], [undefined, conf, false], [r.token, { ...conf, hash: "scrypt:other" }, false]] as const)
    assert.equal(!!(await sessionAccount(db, c, token)), ok);
  assert.deepEqual((await listSessions(db, r.token)).map((x) => [x.device, x.current]), [["phone", true], ["", false]]);
  assert.equal(await logoutOthers(db, r.token), 1);
  assert.deepEqual([(await sessionAccount(db, conf, r.token))?.role, await sessionAccount(db, conf, other.token)], ["owner", null]);
  await logout(db, r.token);
  assert.equal(await sessionAccount(db, conf, r.token), null);
  assert.equal(adminConfig({ ADMIN_EMAIL: "a@b.c", ADMIN_PASSWORD_HASH: "plain" }), null);
});

test("login: five wrong tries lock that address only", async () => {
  const tries = await Promise.all(Array.from({ length: 7 }, () => signIn("no")));
  assert.deepEqual(tries.sort(), ["locked", "locked", "wrong", "wrong", "wrong", "wrong", "wrong"]);
  assert.equal(await signIn("test-only-password"), "locked");
  assert.equal(typeof (await signIn("test-only-password", { address: "y" })), "object");
});

test("numbers", () => {
  assert.deepEqual(["25", "25.5", "٢٥٫٥٠", "0"].map((s) => parseFils(s)), [2500, 2550, 2550, 0]);
  for (const bad of ["", "-1", "1.234", "abc", "99999"]) assert.equal(parseFils(bad), null);
  assert.deepEqual([parseFils("14209.50", MAX_PRICE_FILS), parseFils("1000001", MAX_PRICE_FILS)], [1420950, null]);
  assert.deepEqual(["0", "٧", "1.5", "-1", ""].map(parseQty), [0, 7, null, null, null]);
});
