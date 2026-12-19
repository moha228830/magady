import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { localeHref, plainPath } from "../src/domain/locale.ts";
import dictionary from "../src/i18n/en.json" with { type: "json" };
import { translator } from "../src/i18n/translate.ts";

const english: Record<string, string> = dictionary;
const ARABIC = /[\u0600-\u06ff]/;

test("every sentence passed to t() has an English entry", () => {
  const missing = new Set<string>();
  for (const file of globSync(["src/components/store/**/*.tsx", "src/components/store/**/*.ts", "src/app/\\[lang\\]/**/*.tsx"]))
    for (const [, , text] of readFileSync(file, "utf8").matchAll(/\bt\(\s*(["'])((?:(?!\1)[^\\\n])*)\1/g))
      if (ARABIC.test(text) && !english[text]) missing.add(text);
  assert.deepEqual([...missing], []);
});

test("a translation keeps the values of its sentence", () => {
  const values = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const [arabic, text] of Object.entries(english)) assert.deepEqual(values(text), values(arabic), arabic);
});

test("translator fills values and keeps Arabic as written", () => {
  assert.equal(translator("en")("{n} من 5", { n: 4 }), "4 out of 5");
  assert.equal(translator("ar")("{n} من 5", { n: 4 }), "4 من 5");
});

test("addresses per language", () => {
  assert.equal(localeHref("en", "/cart"), "/en/cart");
  assert.equal(localeHref("en", "/"), "/en");
  assert.equal(localeHref("en", "/en/cart"), "/en/cart");
  assert.equal(localeHref("ar", "/cart"), "/cart");
  assert.equal(localeHref("en", "https://x.com/a"), "https://x.com/a");
  assert.equal(plainPath("/en"), "/");
  assert.equal(plainPath("/ar/search"), "/search");
  assert.equal(plainPath("/entry"), "/entry");
});
