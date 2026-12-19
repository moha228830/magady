import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { NO_CONTACTS, parseContacts, whatsappUrl } from "../src/domain/contacts.ts";
import { DEFAULT_THEME, THEME_IDS, THEMES } from "../src/domain/themes.ts";
import { DEFAULT_INFO, getStoreInfo, saveContacts, setTheme } from "../src/server/store-info.ts";
import { emptyDb, openTestDb } from "./setup.ts";

const db = await openTestDb();
await emptyDb(db);
after(() => db.close());

const css = readFileSync(new URL("../src/app/themes.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
/** The colors a theme's own block gives. */
function colorsOf(id: string): Record<string, string> {
  const block = css.match(new RegExp(`\\[data-theme="${id}"\\]\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

test("every theme is complete and its text is readable", () => {
  const names = Object.keys(colorsOf(DEFAULT_THEME)).filter((n) => n !== "--chip" && n !== "--on-chip");
  assert.ok(names.length > 30);
  const pairs = [
    ["--on-band", "--band"], ["--on-band", "--band-deep"], ["--on-base", "--base"], ["--on-base-soft", "--base"],
    ["--on-brand", "--brand"], ["--on-accent", "--accent"], ["--accent", "--band"], ["--ink", "--page"], ["--ink", "--surface-soft"],
    ["--ink-soft", "--surface"], ["--ink-soft", "--surface-soft"], ["--brand", "--surface"], ["--ink-soft", "--field"],
    ["--good", "--good-soft"], ["--warn", "--warn-soft"], ["--bad", "--bad-soft"], ["--info", "--info-soft"], ["--idle", "--idle-soft"],
  ];
  const problems: string[] = [];
  for (const id of THEME_IDS) {
    const c = colorsOf(id);
    problems.push(...names.filter((n) => !c[n]).map((n) => `${id}: no ${n}`));
    for (const [text, back] of pairs) {
      const least = text === "--accent" || (text === "--brand" && back === "--surface") ? 3 : 4.5;
      const ratio = contrast(c[text], c[back]);
      if (!(ratio >= least)) problems.push(`${id}: ${text} on ${back} ${ratio.toFixed(2)}`);
    }
    assert.match(THEMES[id].chrome, /^#[0-9a-f]{6}$/);
  }
  assert.deepEqual(problems, []);
});

test("contacts are checked and put in one form", () => {
  const ok = parseContacts({ phone: "8001234", whatsapp: "٠٥٠ ١٢٣ ٤٥٦٧", email: " a@example.com ", instagram: "instagram.com/vet" });
  assert.deepEqual(ok, {
    contacts: { ...NO_CONTACTS, phone: "8001234", whatsapp: "+971501234567", email: "a@example.com", instagram: "https://instagram.com/vet" },
  });
  for (const bad of [
    { phone: "12" }, { whatsapp: "8001234" }, { email: "a@b" }, { instagram: "https://example.com/vet" },
    { facebook: "javascript:alert(1)" }, { x: "https://notx.com/a" }, { address: "ا".repeat(201) },
  ])
    assert.ok("error" in parseContacts(bad), JSON.stringify(bad));
});

test("without a WhatsApp number there is no chat link", () => {
  assert.equal(whatsappUrl(NO_CONTACTS, "hi"), null);
  assert.equal(whatsappUrl({ ...NO_CONTACTS, whatsapp: "+971501234567" }, "a b"), "https://wa.me/971501234567?text=a%20b");
});

test("the theme and the contacts are kept, and an unknown theme falls back", async () => {
  assert.deepEqual(await getStoreInfo(db), DEFAULT_INFO);
  const contacts = { ...NO_CONTACTS, phone: "+971501234567" };
  await saveContacts(db, contacts);
  await setTheme(db, "crimson");
  assert.deepEqual(await getStoreInfo(db), { theme: "crimson", contacts });
  await db.query("UPDATE settings SET theme = 'gone'");
  assert.equal((await getStoreInfo(db)).theme, DEFAULT_THEME);
});
