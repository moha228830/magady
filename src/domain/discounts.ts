/** Discount codes: what they are worth and when they may be used. The server decides, these are its rules. */
export type DiscountKind = "percent" | "fixed";

export interface DiscountRule {
  kind: DiscountKind;
  /** Percent from 1 to 90, or an amount in fils. */
  value: number;
  /** false = a product already on sale keeps whichever of the two discounts is bigger. */
  combines: boolean;
}
export interface PricedLine {
  unit_fils: number;
  compare_fils: number | null;
  qty: number;
}

export type DiscountProblem = "unknown" | "expired" | "used_up" | "minimum" | "phone" | "once";
export const DISCOUNT_PROBLEMS: Record<DiscountProblem, string> = {
  unknown: "كود الخصم غير صحيح.",
  expired: "انتهت صلاحية كود الخصم.",
  used_up: "تم استخدام كود الخصم بالكامل.",
  minimum: "مجموع السلة أقل من الحد الأدنى لهذا الكود.",
  phone: "هذا الكود خاص برقم جوال محدد. اكتب رقم الجوال المسجّل معه أولاً.",
  once: "سبق أن استخدمت هذا الكود.",
};

/** "  rescue-ab12 " → "RESCUE-AB12", or null when it cannot be a code. */
export function normalizeCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9_-]{2,29}$/.test(code) ? code : null;
}

export const subtotalOf = (lines: PricedLine[]) => lines.reduce((sum, l) => sum + l.unit_fils * l.qty, 0);

/** What a rule takes off the lines, in fils. Never more than they cost, and delivery is never discounted. */
export function discountFils(rule: DiscountRule, lines: PricedLine[]): number {
  if (rule.kind === "fixed") return Math.min(rule.value, subtotalOf(lines));
  return lines.reduce((sum, l) => {
    const before = l.compare_fils ?? 0;
    if (rule.combines || before <= l.unit_fils) return sum + Math.round((l.unit_fils * rule.value) / 100) * l.qty;
    const already = before - l.unit_fils;
    return sum + Math.max(0, Math.round((before * rule.value) / 100) - already) * l.qty;
  }, 0);
}
