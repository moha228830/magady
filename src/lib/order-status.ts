/** Order life cycle, shared by the server (which enforces it) and the screens. */
export const STATUS_LABELS = {
  pending: "بانتظار التأكيد",
  confirmed: "تم التأكيد",
  shipped: "في الطريق",
  delivered: "تم التوصيل",
  cancelled: "ملغي",
  returned: "رجع للمتجر",
} as const;
export type OrderStatus = keyof typeof STATUS_LABELS;

export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: [],
  cancelled: [],
  returned: [],
};
export const isOrderStatus = (v: unknown): v is OrderStatus => typeof v === "string" && Object.hasOwn(STATUS_LABELS, v);

const latinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace("٫", ".");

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
