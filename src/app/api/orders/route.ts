import { after } from "next/server";
import { parseOrderRequest, validateDelivery } from "@/lib/order-input";
import { getDb } from "@/server/db";
import { forgetLive } from "@/server/live-catalog";
import { OrderError, placeOrder } from "@/server/orders";
import { notifyNewOrder } from "@/server/push";

const fail = (status: number, error: string, extra = {}) => Response.json({ error, ...extra }, { status });

export async function POST(request: Request) {
  // JSON only: a form on another site cannot send this without a CORS preflight
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail(415, "invalid");
  const raw = await request.text();
  if (raw.length > 50_000) return fail(413, "invalid");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "invalid");
  }
  const order = parseOrderRequest(body);
  if (!order) return fail(400, "invalid");
  const fields = validateDelivery(order.delivery);
  if (Object.keys(fields).length) return fail(422, "fields", { fields });
  try {
    const db = await getDb();
    const saved = await placeOrder(db, order);
    if (!saved.replayed) after(() => notifyNewOrder(db, saved.number));
    forgetLive();
    return Response.json({ number: saved.number, token: saved.token }, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError) return fail(e.code === "too_many" ? 429 : 409, e.code, { products: e.products });
    console.error("placeOrder failed:", e instanceof Error ? e.message : "unknown"); // no customer data in logs
    return fail(500, "server");
  }
}
