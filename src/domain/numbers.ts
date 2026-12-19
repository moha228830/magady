/** Arabic digits and decimal mark → Latin. */
export const latinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace("٫", ".");

/** Money is whole fils everywhere; this is where it becomes text. */
export const formatFils = (fils: number) =>
  `${(fils / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0د.إ.`;

/** Fils as a form shows them: 2500 → "25", 2550 → "25.50". */
export const plainFils = (fils: number | null) => (fils == null ? "" : (fils / 100).toFixed(2).replace(/\.00$/, ""));

/** "25" or "25.5" dirhams → fils, or null when it is not a price up to 10,000. */
export function parseFils(raw: string): number | null {
  const m = latinDigits(raw.trim()).match(/^(\d{1,5})(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const fils = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return fils <= 1_000_000 ? fils : null;
}

/** A whole quantity from 0 to 999,999, or null. */
export function parseQty(raw: string): number | null {
  const s = latinDigits(raw.trim());
  return /^\d{1,6}$/.test(s) ? Number(s) : null;
}
