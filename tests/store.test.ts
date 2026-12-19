import assert from "node:assert/strict";
import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import webpush from "web-push";
import type { OrderStatus } from "../src/lib/order-status.ts";
import { changeStatus } from "../src/server/admin-orders.ts";
import { importProducts, migrate, openPglite, openPostgres, type Db } from "../src/server/db.ts";
import { setPrice } from "../src/server/inventory.ts";
import { getProductRows, OrderError, placeOrder } from "../src/server/orders.ts";
import { addPushTarget, notifyNewOrder, parsePushTarget, pushPublicKey } from "../src/server/push.ts";
import { addReview, listReviews, productReviews, reviewedHandles, setReviewStatus } from "../src/server/reviews.ts";

let db: Db;
const product = (handle: string, price_fils = 1000) => ({
  handle, title: `T ${handle}`, sku: "", image: null, price_fils, compare_fils: null, available: true,
});
before(async () => {
  db = process.env.TEST_DATABASE_URL ? await openPostgres(process.env.TEST_DATABASE_URL) : await openPglite();
  await migrate(db);
});
after(() => db.close());
beforeEach(async () => {
  await db.exec("DELETE FROM orders; DELETE FROM products; DELETE FROM push_subscriptions; UPDATE settings SET shipping_fils = NULL");
  await importProducts(db, [product("a"), product("b")]);
});

let n = 0;
const place = (expectedFils: number) =>
  placeOrder(db, {
    key: randomUUID(), lines: [{ h: "a", q: 1 }], expectedFils, expectedShippingFils: null,
    delivery: { name: "سارة تجريبي", phone: `052${String(++n).padStart(7, "0")}`, emirate: "دبي", address: "عنوان تجريبي", notes: "" },
  });

test("a price set by the merchant is what customers pay, and survives a catalog import", async () => {
  assert.equal(await setPrice(db, "a", 800, 1200), true);
  await assert.rejects(place(1000), (e) => e instanceof OrderError && e.code === "price_changed");
  await place(800);
  await importProducts(db, [product("a", 5000), product("b", 2000)]);
  const rows = new Map((await getProductRows(db, ["a", "b"])).map((r) => [r.handle, r]));
  assert.deepEqual([rows.get("a")!.price_fils, rows.get("a")!.compare_fils, rows.get("b")!.price_fils], [800, 1200, 2000]);
});

test("impossible prices are refused", async () => {
  assert.equal(await setPrice(db, "a", 0, null), false);
  assert.equal(await setPrice(db, "a", 1000, 1000), false);
  assert.equal(await setPrice(db, "none", 1000, null), false);
});

test("only a delivered product can be reviewed, once, and it shows after publishing", async () => {
  const o = await place(1000);
  const review = { token: o.token, handle: "a", rating: 4, body: "ممتاز" };
  assert.equal(await addReview(db, review), false);
  for (const [from, to] of [["pending", "confirmed"], ["confirmed", "shipped"], ["shipped", "delivered"]] as [OrderStatus, OrderStatus][])
    assert.equal(await changeStatus(db, { number: o.number, from, to, shippingFils: 0 }), "ok");
  assert.equal(await addReview(db, { ...review, handle: "b" }), false);
  assert.equal(await addReview(db, { ...review, rating: 6 }), false);
  assert.equal(await addReview(db, { ...review, token: "x" }), false);
  assert.equal(await addReview(db, review), true);
  assert.equal(await addReview(db, { ...review, rating: 1 }), false);
  assert.deepEqual(await reviewedHandles(db, o.token), ["a"]);
  assert.equal((await productReviews(db, "a")).length, 0);
  const { rows } = await listReviews(db, "pending", 1);
  assert.equal(await setReviewStatus(db, rows[0].id, "published"), true);
  const [shown] = await productReviews(db, "a");
  assert.deepEqual([shown.rating, shown.body, shown.name], [4, "ممتاز", "سارة"]);
});

const device = (name: string) => {
  const key = createECDH("prime256v1");
  key.generateKeys();
  return { endpoint: `https://push.example.com/${name}`, keys: { p256dh: key.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") } };
};

test("a new order reaches every device, and devices that left are removed", async () => {
  await addPushTarget(db, device("on"));
  await addPushTarget(db, device("gone"));
  assert.equal(await pushPublicKey(db), await pushPublicKey(db));
  const got: string[] = [];
  const send = async (t: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string, options: webpush.RequestOptions) => {
    if (t.endpoint.endsWith("gone")) throw Object.assign(new Error("gone"), { statusCode: 410 });
    const request = webpush.generateRequestDetails(t, payload, options); // really signs and encrypts
    assert.ok(request.body.length > 0 && String(request.headers.Authorization).startsWith("vapid "));
    got.push(payload);
  };
  assert.equal(await notifyNewOrder(db, "SV-1", send), 1);
  assert.deepEqual(got, ['{"number":"SV-1"}']);
  assert.equal((await db.query("SELECT 1 FROM push_subscriptions")).length, 1);
});

test("only a real push address is accepted", () => {
  const ok = device("x");
  assert.deepEqual(parsePushTarget(JSON.stringify(ok)), ok);
  for (const endpoint of ["http://push.example.com/x", "https://push.example.com:8443/x", "nope"])
    assert.equal(parsePushTarget(JSON.stringify({ ...ok, endpoint })), null);
  assert.equal(parsePushTarget("{}"), null);
});
