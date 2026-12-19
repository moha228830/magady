import { latinDigits } from "./numbers.ts";

/** Checkout rules shared by the form (instant messages) and the server (the check that counts). */
export const EMIRATES = ["أبوظبي", "دبي", "الشارقة", "عجمان", "أم القيوين", "رأس الخيمة", "الفجيرة"];

export interface Delivery {
  name: string;
  phone: string;
  emirate: string;
  address: string;
  notes: string;
}
export type DeliveryErrors = Partial<Record<keyof Delivery, string>>;

export interface OrderRequest {
  key: string;
  lines: { h: string; q: number }[];
  /** Subtotal the customer saw, in fils. Never used as the price, only to detect a change. */
  expectedFils: number;
  /** Delivery fee the customer saw; null = agreed on confirmation. */
  expectedShippingFils: number | null;
  /** Discount code as typed, or null. */
  code: string | null;
  /** Discount the customer saw. Like the subtotal: only to detect a change. */
  expectedDiscountFils: number;
  delivery: Delivery;
}

export const MAX_LINE_QTY = 99;
export const MAX_LINES = 50;

/** UAE mobile in any usual spelling → +9715XXXXXXXX, or null. */
export function normalizePhone(raw: string): string | null {
  const m = latinDigits(raw).replace(/[^\d]/g, "").match(/^(?:00971|971)?0?(5\d{8})$/);
  return m ? `+971${m[1]}` : null;
}

export function validateDelivery(d: Delivery): DeliveryErrors {
  const e: DeliveryErrors = {};
  const name = d.name.trim();
  const address = d.address.trim();
  if (name.length < 3 || name.length > 100) e.name = "اكتب الاسم الكامل";
  if (!normalizePhone(d.phone)) e.phone = "اكتب رقم جوال إماراتي صحيح، مثل 0501234567";
  if (!EMIRATES.includes(d.emirate)) e.emirate = "اختر الإمارة";
  if (address.length < 5 || address.length > 300) e.address = "اكتب العنوان بالتفصيل";
  if (d.notes.length > 500) e.notes = "الملاحظات طويلة، اختصرها إلى 500 حرف";
  return e;
}

/** Cart lines from an untrusted body, or null when one of them is malformed or repeated. */
export function parseLines(raw: unknown): OrderRequest["lines"] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_LINES) return null;
  const lines: OrderRequest["lines"] = [];
  for (const l of raw as Record<string, unknown>[]) {
    if (!l || typeof l.h !== "string" || !l.h || l.h.length > 300) return null;
    if (!Number.isInteger(l.q) || (l.q as number) < 1 || (l.q as number) > MAX_LINE_QTY) return null;
    if (lines.some((x) => x.h === l.h)) return null;
    lines.push({ h: l.h, q: l.q as number });
  }
  return lines;
}

/** Turns an untrusted request body into an OrderRequest, or null when its shape is wrong. */
export function parseOrderRequest(body: unknown): OrderRequest | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const d = b.delivery as Record<string, unknown> | null | undefined;
  if (typeof b.key !== "string" || !/^[0-9a-f-]{36}$/i.test(b.key)) return null;
  if (!Number.isSafeInteger(b.expectedFils) || !d || typeof d !== "object") return null;
  if (b.expectedShippingFils !== null && !Number.isSafeInteger(b.expectedShippingFils)) return null;
  const code = b.code ?? null;
  if (code !== null && (typeof code !== "string" || code.length > 40)) return null;
  const discount = b.expectedDiscountFils ?? 0;
  if (!Number.isSafeInteger(discount)) return null;
  const lines = parseLines(b.lines);
  if (!lines) return null;
  const fields = ["name", "phone", "emirate", "address", "notes"] as const;
  if (fields.some((k) => typeof d[k] !== "string")) return null;
  const delivery = Object.fromEntries(fields.map((k) => [k, d[k]])) as unknown as Delivery;
  return {
    key: b.key.toLowerCase(),
    lines,
    expectedFils: b.expectedFils as number,
    expectedShippingFils: b.expectedShippingFils as number | null,
    code,
    expectedDiscountFils: discount as number,
    delivery,
  };
}
