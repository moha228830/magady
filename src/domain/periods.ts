/** Report periods in whole days of the store's time zone. Dates are plain "YYYY-MM-DD" text. */
export const STORE_TIME_ZONE = "Asia/Dubai";
const MAX_DAYS = 366;
const DAY_MS = 86_400_000;

export const PRESETS = [
  { key: "today", label: "اليوم", days: 1 },
  { key: "7d", label: "7 أيام", days: 7 },
  { key: "30d", label: "30 يوم", days: 30 },
  { key: "90d", label: "90 يوم", days: 90 },
] as const;

export interface Period {
  key: (typeof PRESETS)[number]["key"] | "custom";
  from: string;
  /** Last day, included. */
  to: string;
  days: number;
  /** The same number of days just before, to compare with. */
  previous: { from: string; to: string };
}

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: STORE_TIME_ZONE });
export const storeDay = (d: Date) => dayFormat.format(d);

/** A real calendar day, or null: "2026-02-30" is refused. */
export function parseDay(raw: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const t = Date.parse(`${raw}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === raw ? raw : null;
}
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

function make(key: Period["key"], from: string, to: string): Period {
  const days = daysBetween(from, to);
  return { key, from, to, days, previous: { from: addDays(from, -days), to: addDays(from, -1) } };
}

/** Reads ?period= or ?from=&to=. Anything unusable falls back to the last 30 days. */
export function resolvePeriod(q: { period?: string; from?: string; to?: string }, now = new Date()): Period {
  const [from, to] = [parseDay(q.from ?? ""), parseDay(q.to ?? "")];
  if (from && to && from <= to && daysBetween(from, to) <= MAX_DAYS) return make("custom", from, to);
  const preset = PRESETS.find((p) => p.key === q.period) ?? PRESETS[2];
  const today = storeDay(now);
  return make(preset.key, addDays(today, 1 - preset.days), today);
}

/** Every day of the period, so a day without sales shows as zero instead of disappearing. */
export const eachDay = (p: { from: string; days: number }) => Array.from({ length: p.days }, (_, i) => addDays(p.from, i));

/** Change against the previous period in percent, or null when there was nothing to compare with. */
export const changePercent = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);
