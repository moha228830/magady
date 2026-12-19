import { normalizePhone, parseLines } from "@/domain/order-input";
import { getDb } from "@/server/db";
import { quoteDiscount } from "@/server/discounts";
import { readJson } from "@/server/http";
import { visitorKey, withinLimit } from "@/server/rate-limit";

/** What a discount code takes off a cart: {code, fils} or {problem}. Limited, so codes cannot be guessed. */
export async function POST(request: Request) {
  const read = await readJson(request, 50_000);
  if ("status" in read) return Response.json({ error: "invalid" }, { status: read.status });
  const b = read.body as { code?: unknown; phone?: unknown; lines?: unknown } | null;
  const lines = parseLines(b?.lines);
  if (!lines || typeof b?.code !== "string" || typeof b.phone !== "string") return Response.json({ error: "invalid" }, { status: 400 });
  const db = await getDb();
  if (!(await withinLimit(db, `discount:${visitorKey(request.headers)}`, 20, 600))) return Response.json({ error: "busy" }, { status: 429 });
  return Response.json(await quoteDiscount(db, { code: b.code, phone: normalizePhone(b.phone), lines }));
}
