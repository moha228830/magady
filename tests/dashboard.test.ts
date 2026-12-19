import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { discountFils, normalizeCode } from "../src/domain/discounts.ts";
import type { OrderStatus } from "../src/domain/order-status.ts";
import { changePercent, eachDay, parseDay, resolvePeriod, storeDay } from "../src/domain/periods.ts";
import { validateApplication, type Application } from "../src/domain/rescuers.ts";
import { addNote, changeStatus, exportOrders, getOrder, listOrders } from "../src/server/admin-orders.ts";
import { listLog, record } from "../src/server/audit.ts";
import { getCustomer, listCustomers } from "../src/server/customers.ts";
import { importProducts, type Db } from "../src/server/db.ts";
import { createDiscount, listDiscounts, quoteDiscount, setDiscountActive, type NewDiscount } from "../src/server/discounts.ts";
import { readJson } from "../src/server/http.ts";
import { getStockItem, importStock, setHidden, setStock } from "../src/server/inventory.ts";
import { OrderError, placeOrder } from "../src/server/orders.ts";
import { visitorKey, withinLimit } from "../src/server/rate-limit.ts";
import { exportSales, ordersByStatus, salesByDay, salesByEmirate, salesTotals, stockHealth, topProducts, waiting } from "../src/server/reports.ts";
import { applyAsRescuer, approveRescuer, listRescuers, rejectRescuer } from "../src/server/rescuers.ts";
import { emptyDb, openTestDb, testOrder, testProduct } from "./setup.ts";

let db: Db;
before(async () => {
  db = await openTestDb();
});
after(() => db.close());
beforeEach(async () => {
  await emptyDb(db);
  await importProducts(db, [testProduct("a"), testProduct("b", { price_fils: 2000, compare_fils: 2500 })]);
});

const code = (over: Partial<NewDiscount> = {}) =>
  createDiscount(db, {
    code: "TEN", kind: "percent", value: 10, combines: false, min_fils: 0, max_uses: null, once: false, phone: null, ends_on: null, note: "", ...over,
  });
const A2 = [{ h: "a", q: 2 }];
const withCode = (fils: number, over = {}) => testOrder(A2, 2000, { code: "TEN", expectedDiscountFils: fils, ...over });
const refused = (p: Promise<unknown>, discount?: string) =>
  assert.rejects(p, (e) => e instanceof OrderError && (discount ? e.code === "discount" && e.discount === discount : e.code === "price_changed"));
const move = async (number: string, ...steps: OrderStatus[]) => {
  for (const to of steps) {
    const { status } = (await getOrder(db, number))!;
    assert.equal(await changeStatus(db, { number, from: status, to, shippingFils: 0 }), "ok");
  }
};
const uses = async () => (await listDiscounts(db, 1)).rows[0].uses;

/* ------------------------------------------------------------------ discounts */
test("a discount never exceeds the cart, and a sale price keeps the better of the two", () => {
  const sale = [{ unit_fils: 2000, compare_fils: 2500, qty: 2 }]; // already 20% off
  assert.equal(discountFils({ kind: "percent", value: 10, combines: false }, sale), 0);
  assert.equal(discountFils({ kind: "percent", value: 30, combines: false }, sale), 500);
  assert.equal(discountFils({ kind: "percent", value: 10, combines: true }, sale), 400);
  assert.equal(discountFils({ kind: "fixed", value: 99999, combines: false }, sale), 4000);
  assert.equal(normalizeCode(" ten-1 "), "TEN-1");
  for (const bad of ["", "a b", "ab", "كود", "x".repeat(31)]) assert.equal(normalizeCode(bad), null);
});

test("a fixed amount can be a code, with the percent-only box left empty", async () => {
  assert.equal(await code({ kind: "fixed", value: 300 }), true);
  assert.equal((await placeOrder(db, withCode(300))).number.startsWith("VS-"), true);
});

test("an order keeps its discount, counts one use, and gives it back when cancelled", async () => {
  await code();
  const { number } = await placeOrder(db, withCode(200));
  const o = (await getOrder(db, number))!;
  assert.deepEqual([o.subtotal_fils, o.discount_code, o.discount_fils], [2000, "TEN", 200]);
  assert.equal(await uses(), 1);
  await move(number, "cancelled");
  assert.equal(await uses(), 0);
});

test("a discount the customer did not see is refused and nothing is spent", async () => {
  await code();
  await refused(placeOrder(db, withCode(500)));
  assert.equal(await uses(), 0);
  assert.equal((await listOrders(db, { page: 1 })).total, 0);
});

test("every condition of a code is enforced on the server", async () => {
  const cases: [Partial<NewDiscount>, string][] = [
    [{ ends_on: "2020-01-01" }, "expired"],
    [{ min_fils: 2001 }, "minimum"],
    [{ phone: "+971509999999" }, "phone"],
  ];
  for (const [rule, problem] of cases) {
    await db.exec("DELETE FROM discounts");
    await code(rule);
    await refused(placeOrder(db, withCode(200)), problem);
  }
  await refused(placeOrder(db, withCode(200, { code: "NOPE" })), "unknown");
  await setDiscountActive(db, "TEN", false);
  assert.deepEqual(await quoteDiscount(db, { code: "ten", phone: null, lines: A2 }), { problem: "unknown" });
});

test("two orders at once cannot share the last use, and once means once per phone", async () => {
  await code({ max_uses: 1 });
  const both = await Promise.allSettled([placeOrder(db, withCode(200)), placeOrder(db, withCode(200))]);
  assert.deepEqual(both.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
  assert.equal(await uses(), 1);
  await db.exec("DELETE FROM discounts");
  await code({ once: true });
  const to = { phone: "0507777777" };
  await placeOrder(db, withCode(200, { to }));
  await refused(placeOrder(db, withCode(200, { to })), "once");
});

/* ------------------------------------------------------------------ rescuers */
const application = (over: Partial<Application> = {}): Application => ({
  name: "منقذ تجريبي", phone: "0501234567", emirate: "دبي", role: "منقذ فردي (متطوع)", org: "", licence: "", experience: "1–3 سنوات",
  animals: "4", kinds: "قطط", proof: "حساب تجريبي", clinic: "عيادة", vet: "طبيب تجريبي", about: "وصف تجريبي طويل بما يكفي للقبول", ...over,
});

test("rescuers: one open application, a personal code, and a withdrawn approval stops it", async () => {
  assert.deepEqual(validateApplication(application()), {});
  assert.deepEqual(Object.keys(validateApplication(application({ phone: "1", role: "x", about: "قصير" }))).sort(), ["about", "phone", "role"]);
  assert.equal(await applyAsRescuer(db, application()), true);
  assert.equal(await applyAsRescuer(db, application({ phone: "+971 50 123 4567" })), false);
  const [r] = (await listRescuers(db, "pending", 1)).rows;
  const rescue = (await approveRescuer(db, r.id))!;
  assert.match(rescue, /^RESCUE-[A-Z2-9]{8}$/);
  assert.equal(await approveRescuer(db, r.id), null);
  assert.equal(await approveRescuer(db, "1; DROP TABLE orders"), null);
  const quote = (phone: string) => quoteDiscount(db, { code: rescue, phone, lines: A2 });
  assert.deepEqual(await quote("+971501234567"), { code: rescue, fils: 200 });
  assert.deepEqual(await quote("+971501234568"), { problem: "phone" });
  assert.equal(await rejectRescuer(db, r.id, ""), true);
  assert.deepEqual(await quote("+971501234567"), { problem: "unknown" });
  assert.equal(await applyAsRescuer(db, application()), true);
});

/* ------------------------------------------------------------------ stock */
test("a hidden product cannot be ordered", async () => {
  assert.equal(await setHidden(db, "a", true), true);
  await assert.rejects(placeOrder(db, testOrder(A2, 2000)), (e) => e instanceof OrderError && e.code === "unavailable");
  assert.equal((await stockHealth(db)).hidden, 1);
  await setHidden(db, "a", false);
  await placeOrder(db, testOrder(A2, 2000));
});

test("every change of a count is written down with its reason", async () => {
  await setStock(db, "a", 10);
  await setStock(db, "a", 10); // no change, no line
  await importStock(db, "handle,quantity\na,8\nb,3");
  const { number } = await placeOrder(db, testOrder(A2, 2000));
  await move(number, "confirmed", "shipped");
  assert.equal(await changeStatus(db, { number, from: "shipped", to: "returned", restock: true }), "ok");
  const item = (await getStockItem(db, "a"))!;
  assert.deepEqual(item.moves.map((m) => [m.why, m.was, m.now]).reverse(), [
    ["count", null, 10], ["sheet", 10, 8], ["shipped", 8, 6], ["returned", 6, 8],
  ]);
  assert.equal(item.sold.units, 0); // a returned order is not a sale
});

/* ------------------------------------------------------------------ reports, customers, log */
test("reports count sales after discount, without lost orders", async () => {
  await code();
  const kept = await placeOrder(db, withCode(200));
  const lost = await placeOrder(db, testOrder([{ h: "b", q: 1 }], 2000, { to: { emirate: "عجمان" } }));
  await move(lost.number, "cancelled");
  const span = { from: storeDay(new Date()), to: storeDay(new Date()) };
  assert.deepEqual(await salesTotals(db, span), { sales: 1800, orders: 1, received: 2, lost: 1, units: 2, discounts: 200, customers: 2 });
  assert.deepEqual(await salesByDay(db, span), [{ day: span.from, sales: 1800, orders: 1 }]);
  assert.deepEqual(await salesByEmirate(db, span), [{ emirate: "دبي", sales: 1800, orders: 1 }]);
  assert.deepEqual((await topProducts(db, span, 5)).map((p) => [p.handle, p.units]), [["a", 2]]);
  assert.equal((await ordersByStatus(db, span)).length, 2);
  assert.ok((await exportSales(db, span)).includes("18.00"));
  assert.equal((await waiting(db)).orders, 1);
  assert.equal((await salesTotals(db, { from: "2020-01-01", to: "2020-01-31" })).received, 0);
  assert.equal((await listOrders(db, { from: span.from, to: span.to, emirate: "دبي", page: 1 })).total, 1);
  const csv = await exportOrders(db, {});
  assert.ok(csv.includes(kept.number) && csv.includes(lost.number));
});

test("an order just after midnight in the UAE belongs to the new day", async () => {
  const { number } = await placeOrder(db, testOrder(A2, 2000));
  await db.query("UPDATE orders SET created_at = '2026-01-31T20:30:00Z' WHERE number = $1", [number]);
  assert.deepEqual((await salesByDay(db, { from: "2026-02-01", to: "2026-02-01" })).map((d) => d.day), ["2026-02-01"]);
  assert.equal((await salesByDay(db, { from: "2026-01-31", to: "2026-01-31" })).length, 0);
});

test("a customer is a phone number with all its orders", async () => {
  const to = { phone: "0501112222" };
  await placeOrder(db, testOrder(A2, 2000, { to: { ...to, name: "الاسم القديم" } }));
  const second = await placeOrder(db, testOrder(A2, 2000, { to: { ...to, name: "الاسم الجديد" } }));
  await move(second.number, "cancelled");
  const c = (await getCustomer(db, "+971501112222"))!;
  assert.deepEqual([c.name, c.orders, c.lost, c.spent, c.history.length], ["الاسم الجديد", 2, 1, 2000, 2]);
  assert.equal((await listCustomers(db, { search: "0501112", sort: "spent", page: 1 })).total, 1);
  assert.equal(await getCustomer(db, "+x"), null);
});

test("notes and the activity log", async () => {
  const { number } = await placeOrder(db, testOrder(A2, 2000));
  assert.equal(await addNote(db, number, "اتصل مساءً"), true);
  assert.equal(await addNote(db, "VS-0", "x"), false);
  assert.deepEqual((await getOrder(db, number))!.events.map((e) => [e.what, e.note]), [["pending", ""], ["note", "اتصل مساءً"]]);
  await record(db, { name: "سارة" }, "price", "a", "x".repeat(900));
  const { rows, total } = await listLog(db, "price", 1);
  assert.deepEqual([total, rows[0].detail.length, rows[0].who], [1, 500, "سارة"]);
  assert.equal((await listLog(db, "login", 1)).total, 0);
});

test("periods", () => {
  const now = new Date("2026-12-18T21:00:00Z"); // already the 19th in the UAE
  const p = resolvePeriod({ period: "7d" }, now);
  assert.deepEqual([p.from, p.to, p.previous], ["2026-12-13", "2026-12-19", { from: "2026-12-06", to: "2026-12-12" }]);
  assert.equal(eachDay(p).length, 7);
  assert.equal(resolvePeriod({ from: "2026-12-05", to: "2026-12-01" }, now).key, "30d");
  assert.equal(resolvePeriod({ from: "1900-01-01", to: "2026-12-01" }, now).key, "30d");
  assert.equal(parseDay("2026-02-30"), null);
  assert.deepEqual([changePercent(150, 100), changePercent(5, 0)], [50, null]);
});

/* ------------------------------------------------------------------ security */
test("limits count parallel tries, per visitor", async () => {
  const tries = await Promise.all(Array.from({ length: 5 }, () => withinLimit(db, "t", 3, 60)));
  assert.equal(tries.filter(Boolean).length, 3);
  assert.equal(await withinLimit(db, "other", 3, 60), true);
  const key = (ip: string) => visitorKey(new Headers({ "x-forwarded-for": ip }));
  assert.equal(key("1.1.1.1, 9.9.9.9"), key("2.2.2.2, 9.9.9.9")); // what the visitor wrote first does not count
  assert.notEqual(key("9.9.9.9"), key("9.9.9.8"));
  assert.equal(key("2001:db8:1:2::1"), key("2001:db8:1:2:ffff::9"));
});

test("a request body must be JSON and small", async () => {
  const send = (body: string, type = "application/json") =>
    readJson(new Request("http://x", { method: "POST", body, headers: { "content-type": type } }), 20);
  assert.deepEqual(await send('{"a":1}'), { body: { a: 1 } });
  assert.deepEqual(await send("{"), { status: 400 });
  assert.deepEqual(await send(`"${"x".repeat(40)}"`), { status: 413 });
  assert.deepEqual(await send("a=1", "text/plain"), { status: 415 });
});

test("product descriptions hold no scripts", () => {
  const active = /<(script|iframe|object|embed|form|base|meta|link)\b|\son[a-z]+\s*=\s*\\?["']|javascript:/i;
  for (const f of readdirSync("data/products")) {
    const found = readFileSync(`data/products/${f}`, "utf8").match(active);
    assert.equal(found, null, `${f}: ${found?.[0]}`);
  }
});
