import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { productProblem, slugify, type ProductContent } from "../src/domain/product.ts";
import { htmlToText, textToHtml } from "../src/domain/rich-text.ts";
import { isEmail, mayUse, ROLES, STAFF_ROLES, type Area } from "../src/domain/staff.ts";
import { getCards, getCollection, getProduct } from "../src/lib/catalog.ts";
import { siteContent } from "../src/lib/site-content.ts";
import { adminConfig, changePassword, hashPassword, listSessions, login, sessionAccount, type AdminConfig } from "../src/server/admin-auth.ts";
import { getOrder, updateDelivery, changeStatus } from "../src/server/admin-orders.ts";
import { createCollection, deleteCollection, getCollectionInfo, listCollections, saveCollection } from "../src/server/collections.ts";
import { importProducts, type Db } from "../src/server/db.ts";
import { createDiscount } from "../src/server/discounts.ts";
import { getStockItem, listStock, setHidden, setStock } from "../src/server/inventory.ts";
import { cardsFrom, collectionFrom, loadChanges, productFrom, searchFrom } from "../src/server/live-catalog.ts";
import { areOurImages, imageType, readImage, saveImage } from "../src/server/media.ts";
import { getProductRows, OrderError, placeOrder, placeOrderFor } from "../src/server/orders.ts";
import { createProduct, deleteProduct, getContent, saveContent } from "../src/server/products.ts";
import { createStaff, listStaff, removeStaff, resetStaffPassword, setStaffActive, setStaffRole } from "../src/server/staff.ts";
import { getText, originalText, saveText } from "../src/server/texts.ts";
import { emptyDb, openTestDb, testOrder, testProduct } from "./setup.ts";

let db: Db;
let conf: AdminConfig;
before(async () => {
  db = await openTestDb();
  conf = adminConfig({ ADMIN_EMAIL: "owner@example.com", ADMIN_PASSWORD_HASH: await hashPassword("test-only-password") })!;
});
after(() => db.close());
beforeEach(() => emptyDb(db));

const content = (over: Partial<ProductContent> = {}): ProductContent => ({
  title: "طعام قطط تجريبي زرقون", sku: "N-1", vendor: "ماركة", html: "", images: [], tags: ["cat"], collections: [], ...over,
});
const SALE = { price: 2500, compare: null, stock: 5, hidden: false };
/** A product of the real export, with a collection it belongs to. */
const known = getCards().find((c) => c.a && c.p)!;
const addKnown = () => importProducts(db, [testProduct(known.h, { title: known.t, price_fils: Math.round(known.p! * 100) })]);

test("merchant text becomes safe HTML and comes back unchanged", () => {
  const text = "مقدمة\n## عنوان\n- أول\n- ثاني\nخاتمة <script>alert(1)</script> & \"x\"";
  const html = textToHtml(text);
  assert.equal(html.includes("<script"), false);
  assert.ok(html.includes("<h2>عنوان</h2><ul><li>أول</li><li>ثاني</li></ul><p>خاتمة &lt;script&gt;"));
  assert.equal(htmlToText(html), text);
  assert.equal(htmlToText("<h3><strong>A</strong></h3><ul><li><p>B&nbsp;&amp; C</p></li></ul><script>x</script>D<br>E&#39;s"), "## A\n- B & C\nD\nE's");
  assert.equal(htmlToText(textToHtml("&lt;b&gt;")), "&lt;b&gt;");
});

test("product rules and addresses", () => {
  assert.equal(productProblem(content()), null);
  assert.ok(productProblem(content({ title: "x" })));
  assert.ok(productProblem(content({ images: Array(11).fill("/media/x") })));
  assert.equal(slugify("Royal Canin® 2kg / Adult"), "royal-canin-2kg-adult");
  assert.equal(slugify("طعامُ قطط"), "طعام-قطط");
  for (const taken of ["New", "!!!", "all"]) assert.match(slugify(taken), /-1$/);
});

test("roles: only the owner manages staff, and everyone reaches a first page they may use", () => {
  const areaOf: Record<string, Area> = { "/admin": "reports", "/admin/orders": "orders", "/admin/products": "catalog" };
  for (const r of STAFF_ROLES) {
    assert.equal(mayUse(r, "staff"), false, r);
    assert.equal(mayUse(r, "account"), true, r);
    assert.equal(mayUse(r, areaOf[ROLES[r].home]), true, r);
  }
  assert.ok(mayUse("owner", "staff") && !mayUse("orders", "catalog") && !mayUse("orders", "settings") && !mayUse("catalog", "orders"));
  assert.deepEqual(["a@b.co", "a b@c.co", "ab.co"].map(isEmail), [true, false, false]);
});

const enter = (email: string, password: string) => login(db, conf, { email, password, address: Math.random().toString() });

test("staff: first password, role, switching off, and removal", async () => {
  const first = await createStaff(db, { name: "سارة", email: "Sara@Example.com", role: "orders" });
  assert.ok(first && first.length >= 16);
  assert.equal(await createStaff(db, { name: "أخرى", email: "sara@example.com", role: "manager" }), null);
  const [{ id }] = await listStaff(db);

  const s = await enter("SARA@example.com", first);
  assert.ok(typeof s === "object");
  assert.deepEqual([s.account.role, s.account.mustChange, s.account.name], ["orders", true, "سارة"]);

  // a new role counts in the open session at once
  await setStaffRole(db, id, "catalog");
  assert.equal((await sessionAccount(db, conf, s.token))?.role, "catalog");

  // her own password: the other device is signed out, this one stays
  const other = await enter("sara@example.com", first);
  assert.ok(typeof other === "object");
  const change = (current: string) => changePassword(db, conf, { account: s.account, token: s.token, current, next: "a-new-test-password" });
  assert.equal(await change("wrong"), "wrong");
  assert.equal(await change(first), "ok");
  assert.equal(await sessionAccount(db, conf, other.token), null);
  assert.equal((await sessionAccount(db, conf, s.token))?.mustChange, false);
  assert.equal(await enter("sara@example.com", first), "wrong");

  // the owner's reset, then switched off and on: every session is gone for good
  const reset = await resetStaffPassword(db, id);
  assert.equal(await sessionAccount(db, conf, s.token), null);
  const again = await enter("sara@example.com", reset!.password);
  assert.ok(typeof again === "object" && again.account.mustChange);
  await setStaffActive(db, id, false);
  assert.equal(await enter("sara@example.com", reset!.password), "wrong");
  await setStaffActive(db, id, true);
  assert.equal(await sessionAccount(db, conf, again.token), null);
  assert.equal(await removeStaff(db, id), "سارة");
  assert.equal(await removeStaff(db, id), null);
});

test("the owner's password can change in the dashboard; a new one in the environment wins again", async () => {
  const s = await enter(conf.email, "test-only-password");
  assert.ok(typeof s === "object");
  const how = { account: s.account, token: s.token, current: "test-only-password", next: "another-test-password" };
  assert.equal(await changePassword(db, conf, how), "ok");
  assert.equal((await listSessions(db, s.token)).length, 1);
  assert.equal(await enter(conf.email, "test-only-password"), "wrong");
  assert.equal(typeof (await enter(conf.email, "another-test-password")), "object");
  const newer = { ...conf, hash: await hashPassword("from-the-environment") };
  assert.equal(await sessionAccount(db, newer, s.token), null);
  assert.equal(typeof (await login(db, newer, { email: conf.email, password: "from-the-environment", address: "z" })), "object");
  // guessing the current password is limited
  const guess = () => changePassword(db, conf, { ...how, current: "no" });
  assert.deepEqual(new Set(await Promise.all(Array.from({ length: 7 }, guess))), new Set(["wrong", "locked"]));
});

test("pictures: only real ones, kept once, and only ours can be used", async () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  assert.equal(imageType(png), "image/png");
  assert.equal(await saveImage(db, new TextEncoder().encode("<svg onload=alert(1)>")), null);
  const src = (await saveImage(db, png))!;
  assert.equal(await saveImage(db, png), src);
  const back = await readImage(db, src.split("/")[2]);
  assert.deepEqual([back!.type, [...back!.bytes]], ["image/png", [...png]]);
  assert.equal(await readImage(db, "../x"), null);
  const other = "https://example.com/x.png";
  assert.deepEqual(
    [await areOurImages(db, [src], []), await areOurImages(db, [other], []), await areOurImages(db, [other, src], [other]), await areOurImages(db, [`/media/${"0".repeat(40)}`], [])],
    [true, false, true, false],
  );
});

test("a new product is in the store, its collection and the search, and can be ordered", async () => {
  const col = getCollection(known.h) ? known.h : (await getContentCollections())[0];
  const handle = await createProduct(db, content({ collections: [col], images: ["/media/x"], html: "<p>وصف</p>" }), SALE);
  assert.equal(await createProduct(db, content(), { ...SALE, stock: null }), `${handle}-2`);
  const ch = await loadChanges(db);
  assert.equal(productFrom(ch, handle)!.price, 25);
  assert.equal(collectionFrom(ch, col)[0].h, handle);
  assert.ok(collectionFrom(ch, "all").slice(0, 2).some((c) => c.h === handle));
  assert.ok(searchFrom(ch, "زرقون").some((c) => c.h === handle));
  assert.equal((await listStock(db, { filter: "added", page: 1 })).total, 2);
  assert.deepEqual([(await getStockItem(db, handle))!.product.stock, (await getStockItem(db, handle))!.moves.length], [5, 1]);

  const order = await placeOrderFor(db, testOrder([{ h: handle, q: 2 }], 0));
  assert.equal((await getOrder(db, order.number))!.subtotal_fils, 5000);
  assert.equal(await deleteProduct(db, handle), false); // an open order holds it
  await changeStatus(db, { number: order.number, from: "pending", to: "cancelled" });
  assert.equal(await deleteProduct(db, handle), true);
  assert.equal(productFrom(await loadChanges(db), handle), null);
  assert.equal((await getOrder(db, order.number))!.items[0].title, content().title);
});
/** Collections of the exported product used above. */
async function getContentCollections() {
  await addKnown();
  return (await getContent(db, known.h))!.collections.filter((c) => c !== "discounts");
}

test("an edited catalog product: texts, collections, hiding, and a later import", async () => {
  const before = (await getContentCollections())[0];
  const was = (await getContent(db, known.h))!;
  assert.ok(was.images.length && !was.added);
  await saveContent(db, known.h, content({ title: "اسم جديد للمنتج", images: was.images, collections: [] }));
  let ch = await loadChanges(db);
  assert.equal(productFrom(ch, known.h)!.title, "اسم جديد للمنتج");
  assert.equal(collectionFrom(ch, before).some((c) => c.h === known.h), false);
  await importProducts(db, [testProduct(known.h, { title: known.t })]);
  assert.equal((await getContent(db, known.h))!.title, "اسم جديد للمنتج");
  assert.equal((await getStockItem(db, known.h))!.product.title, "اسم جديد للمنتج");
  assert.equal(await deleteProduct(db, known.h), false); // came with the catalog
  await setHidden(db, known.h, true);
  ch = await loadChanges(db);
  assert.deepEqual([productFrom(ch, known.h), cardsFrom(ch, [known.h]).length], [null, 0]);
});

test("collections: new, renamed and deleted", async () => {
  const handle = await createCollection(db, { title: "قسم تجريبي", description: "سطر", image: null });
  const product = await createProduct(db, content({ collections: [handle] }), SALE);
  const [row] = await listCollections(db, "تجريبي");
  assert.deepEqual([row.handle, row.added, row.count], [handle, true, 1]);
  const old = (await getContentCollections())[0];
  assert.equal(await saveCollection(db, old, { title: "اسم آخر", description: "", image: null }), true);
  assert.equal((await getCollectionInfo(db, old))!.title, "اسم آخر");
  assert.ok((await listCollections(db)).length >= 463);
  assert.equal(await saveCollection(db, "no-such-collection", { title: "xx", description: "", image: null }), false);
  assert.equal(await deleteCollection(db, old), false);
  assert.equal(await deleteCollection(db, handle), true);
  assert.deepEqual((await getContent(db, product))!.collections, []);
});

test("store texts: changed, then the original again", async () => {
  for (const slug of ["shipping-policy", "refund-policy", "terms-of-service", "privacy-policy", "faq"] as const)
    assert.ok(originalText(slug).length > 100, slug);
  assert.equal((await getText(db, "faq")).changed, null);
  await saveText(db, "faq", "## سؤال\nجواب");
  assert.equal((await getText(db, "faq")).body, "## سؤال\nجواب");
  await saveText(db, "faq", " ");
  assert.equal((await getText(db, "faq")).body, originalText("faq"));
});

test("an order from the dashboard follows the store's rules; its address can change until it ships", async () => {
  const h = await createProduct(db, content(), SALE);
  await createDiscount(db, {
    code: "TEN", kind: "percent", value: 10, combines: false, min_fils: 0, max_uses: 1, once: false, phone: null, ends_on: null, note: "",
  });
  const req = testOrder([{ h, q: 2 }], 0, { code: "ten" });
  const { number } = await placeOrderFor(db, req);
  assert.equal((await placeOrderFor(db, req)).number, number); // sent twice
  assert.equal((await getOrder(db, number))!.discount_fils, 500);
  const refused = (code: string | null, q: number) => placeOrderFor(db, testOrder([{ h, q }], 0, { code }));
  await assert.rejects(refused("TEN", 1), (e) => e instanceof OrderError && e.discount === "used_up");
  await assert.rejects(refused(null, 4), (e) => e instanceof OrderError && e.products[0].left === 3);

  const to = { name: "اسم مصحح", phone: "٠٥٠٧٦٥٤٣٢١", emirate: "عجمان", address: "شارع آخر", notes: "" };
  assert.equal(await updateDelivery(db, number, to), true);
  const o = (await getOrder(db, number))!;
  assert.deepEqual([o.phone, o.emirate, o.events.at(-1)!.what], ["+971507654321", "عجمان", "note"]);
  await changeStatus(db, { number, from: "pending", to: "confirmed", shippingFils: 0 });
  await changeStatus(db, { number, from: "confirmed", to: "shipped" });
  assert.equal(await updateDelivery(db, number, to), false);
});

test("a product without a price is never sold, whatever its stock", async () => {
  const unpriced = getCards().find((c) => c.p == null)!;
  await importProducts(db, [testProduct(unpriced.h, { price_fils: 0, available: true })]);
  await setStock(db, unpriced.h, 5);
  const [card] = cardsFrom(await loadChanges(db), [unpriced.h]);
  assert.deepEqual([card.a, card.p], [false, null]);
  assert.equal((await getProductRows(db, [unpriced.h]))[0].available, false);
  await assert.rejects(placeOrder(db, testOrder([{ h: unpriced.h, q: 1 }], 0)), (e) => e instanceof OrderError && e.code === "unavailable");
});

test("products are found by their SKU, also after an edit", async () => {
  const { h, sku } = getCards().map((c) => ({ h: c.h, sku: getProduct(c.h)!.sku })).find((p) => p.sku.length > 5)!;
  assert.ok(searchFrom(await loadChanges(db), sku).some((c) => c.h === h));
  const handle = await createProduct(db, content({ sku: "ZRQ-778" }), SALE);
  assert.deepEqual(searchFrom(await loadChanges(db), "zrq-778").map((c) => c.h), [handle]);
});

test("saved articles have no links to the old shop's cart", () => {
  for (const a of siteContent().articles) assert.equal(a.html.includes("/cart/add"), false, a.slug);
});
