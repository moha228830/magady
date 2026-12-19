import { after } from "next/server";
import { parseOrderRequest, validateDelivery } from "@/domain/order-input";
import { getDb } from "@/server/db";
import { readJson } from "@/server/http";
import { forgetLive } from "@/server/live-catalog";
import { OrderError, placeOrder } from "@/server/orders";
import { notifyNewOrder } from "@/server/push";
import { visitorKey, withinLimit } from "@/server/rate-limit";

/** High enough for an office or a mobile network that shares one address, low enough to stop a script from holding the stock. */
const ORDERS_PER_HOUR = 40;
const fail = (status: number, error: string, extra = {}) => Response.json({ error, ...extra }, { status });

export async function POST(request: Request) {
  const read = await readJson(request, 50_000);
  if ("status" in read) return fail(read.status, "invalid");
  const order = parseOrderRequest(read.body);
  if (!order) return fail(400, "invalid");
  const fields = validateDelivery(order.delivery);
  if (Object.keys(fields).length) return fail(422, "fields", { fields });
  try {
    const db = await getDb();
    if (!(await withinLimit(db, `order:${visitorKey(request.headers)}`, ORDERS_PER_HOUR, 3600))) return fail(429, "busy");
    const saved = await placeOrder(db, order);
    if (!saved.replayed) after(() => notifyNewOrder(db, saved.number));
    forgetLive();
    return Response.json({ number: saved.number, token: saved.token }, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError) return fail(e.code === "too_many" ? 429 : 409, e.code, { products: e.products, discount: e.discount });
    console.error("placeOrder failed:", e instanceof Error ? e.message : "unknown"); // no customer data in logs
    return fail(500, "server");
  }
}
