"use server";

import { redirect } from "next/navigation";
import { DISCOUNT_PROBLEMS } from "@/domain/discounts";
import { parseLines, type OrderRequest } from "@/domain/order-input";
import { addNote } from "@/server/admin-orders";
import { record } from "@/server/audit";
import { listStock } from "@/server/inventory";
import { getProductRows, MAX_ORDERS_PER_HOUR, OrderError, placeOrderFor, type ProductRow } from "@/server/orders";
import { readDelivery } from "../../../_lib/delivery";
import { text, type FormState } from "../../../_lib/form";
import { refreshStore } from "../../../_lib/refresh";
import { requireAdmin } from "../../../_lib/session";

const FOUND = 8;
/** Products matching the search, with what can be sold of each now. */
export async function findProductsAction(search: string): Promise<ProductRow[]> {
  const { db } = await requireAdmin("orders");
  const { rows } = await listStock(db, { search: String(search).slice(0, 100), page: 1 });
  const handles = rows.slice(0, FOUND).map((r) => r.handle);
  const byHandle = new Map((await getProductRows(db, handles)).map((r) => [r.handle, r]));
  return handles.flatMap((h) => byHandle.get(h) ?? []);
}

function orderProblem(e: OrderError): FormState {
  if (e.code === "discount") return { error: DISCOUNT_PROBLEMS[e.discount!] };
  if (e.code === "too_many") return { error: `لهذا الرقم ${MAX_ORDERS_PER_HOUR} طلبات بانتظار التأكيد خلال ساعة. أكّدها أو ألغها أولاً.` };
  if (e.code === "price_changed") return { error: "تغيّر سعر أحد المنتجات الآن. أعد المحاولة." };
  return { error: "كميات غير متاحة:", details: e.products.map((p) => `${p.title}: المتاح ${p.left}`) };
}

function readLines(form: FormData): OrderRequest["lines"] | null {
  try {
    return parseLines(JSON.parse(text(form, "lines")));
  } catch {
    return null;
  }
}

export async function createOrderAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("orders");
  const key = text(form, "key");
  if (!/^[0-9a-f-]{36}$/i.test(key)) return { error: "حدّث الصفحة وحاول مرة أخرى." };
  const lines = readLines(form);
  if (!lines) return { error: "أضف منتجاً واحداً على الأقل، وكمية كل منتج من 1 إلى 99." };
  const delivery = readDelivery(form);
  if ("error" in delivery) return delivery;

  let order: Awaited<ReturnType<typeof placeOrderFor>>;
  try {
    order = await placeOrderFor(db, { key, lines, code: text(form, "code") || null, delivery });
  } catch (e) {
    if (e instanceof OrderError) return orderProblem(e);
    throw e;
  }
  if (!order.replayed) {
    await addNote(db, order.number, `سجّله من اللوحة: ${me.name}`);
    await record(db, me, "order_new", order.number);
  }
  refreshStore();
  redirect(`/admin/orders/${order.number}`);
}
