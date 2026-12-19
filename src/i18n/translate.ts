import type { Locale } from "../domain/locale.ts";
import english from "./en.json" with { type: "json" };

export type Values = Record<string, string | number>;
export type Translate = (text: string, values?: Values) => string;

const DICTIONARY: Record<string, string> = english;

/**
 * The Arabic sentence is the key; `{name}` marks a value. A sentence without an English entry stays Arabic, and
 * i18n.test.ts fails for every literal that has none.
 */
export function translator(locale: Locale): Translate {
  return (text, values) => {
    const out = locale === "en" ? (DICTIONARY[text] ?? text) : text;
    return values ? out.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all)) : out;
  };
}
