/** Arabic digits and decimal mark → Latin. */
export const latinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace("٫", ".");

/** Money is whole fils everywhere; this is where it becomes text. */
export const formatFils = (fils: number) =>
  `${(fils / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0د.إ.`;

/** Fils as a form shows them: 2500 → "25", 2550 → "25.50". */
export const plainFils = (fils: number | null) => (fils == null ? "" : (fils / 100).toFixed(2).replace(/\.00$/, ""));

/** A million dirhams; the dearest device of the catalog costs 968,169.51. Fees and discounts keep the lower default limit, which catches slips. */
export const MAX_PRICE_FILS = 100_000_000;

/** "25" or "25.5" dirhams → fils, or null when it is not an amount up to `max` (10,000 dirhams). */
export function parseFils(raw: string, max = 1_000_000): number | null {
  const m = latinDigits(raw.trim()).match(/^(\d{1,7})(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const fils = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return fils <= max ? fils : null;
}

/** A whole quantity from 0 to 999,999, or null. */
export function parseQty(raw: string): number | null {
  const s = latinDigits(raw.trim());
  return /^\d{1,6}$/.test(s) ? Number(s) : null;
}

export const normalizeSpaces = (s: string) => s.replace(/\s+/g, " ").trim();
