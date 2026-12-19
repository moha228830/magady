import { STORE_TIME_ZONE } from "@/domain/periods";

/** Reading and writing page addresses. */
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export type Query = Record<string, string | number | null | undefined>;

export const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
export const pageNumber = (v: string | string[] | undefined) => {
  const n = Number(first(v));
  return Number.isInteger(n) && n > 0 && n < 100_000 ? n : 1;
};
export function withQuery(path: string, q: Query) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) p.set(k, String(v));
  return p.size ? `${path}?${p}` : path;
}

/** Times as the merchant reads them: store time, Latin digits. */
const format = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ar-AE-u-nu-latn", { timeZone: STORE_TIME_ZONE, ...o });
const clock = format({ dateStyle: "medium", timeStyle: "short" });
const date = format({ dateStyle: "medium" });
const short = format({ day: "numeric", month: "short" });
export const when = (d: Date) => clock.format(d);
export const dateOnly = (d: Date) => date.format(d);
/** "2026-12-19" → "19 ديسمبر" */
export const dayLabel = (day: string) => short.format(new Date(`${day}T12:00:00Z`));
/** "2026-12-19" → "19/12/2026" as the merchant reads it. */
export const fullDay = (day: string) => dateOnly(new Date(`${day}T12:00:00Z`));

export const count = (n: number) => n.toLocaleString("en-US");
export const whatsApp = (phone: string, text: string) => `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(text)}`;

/** "Chrome على Android" from a browser's own description. */
export function deviceName(agent: string): string {
  const browser = [["Edg", "Edge"], ["SamsungBrowser", "Samsung Internet"], ["Firefox", "Firefox"], ["Chrome", "Chrome"], ["Safari", "Safari"]].find(([k]) =>
    agent.includes(k),
  )?.[1];
  const system = [["iPhone", "iPhone"], ["iPad", "iPad"], ["Android", "Android"], ["Windows", "Windows"], ["Mac OS", "Mac"], ["Linux", "Linux"]].find(([k]) =>
    agent.includes(k),
  )?.[1];
  return browser && system ? `${browser} على ${system}` : "جهاز غير معروف";
}
