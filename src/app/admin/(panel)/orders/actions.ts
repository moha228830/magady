"use server";

import { revalidatePath } from "next/cache";
import { parseFils } from "@/domain/numbers";
import { isOrderStatus, STATUS_LABELS } from "@/domain/order-status";
import { addNote, changeStatus, markPaid, type ChangeResult } from "@/server/admin-orders";
import { record } from "@/server/audit";
import { forgetLive } from "@/server/live-catalog";
import { checked, text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

const CHANGE_ERRORS: Record<Exclude<ChangeResult, "ok">, string> = {
  stale: "تغيّرت حالة الطلب قبل حفظك. راجع الحالة الجديدة.",
  needs_shipping: "اكتب رسوم الشحن قبل تأكيد الطلب (0 إذا كان الشحن مجانياً).",
};

export async function statusAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const [number, from, to] = [text(form, "number"), text(form, "from"), text(form, "to")];
  if (!isOrderStatus(from) || !isOrderStatus(to)) return { error: "طلب غير صحيح." };
  let shippingFils: number | null = null;
  if (to === "confirmed") {
    const raw = text(form, "shipping");
    shippingFils = parseFils(raw);
    if (shippingFils == null) return { error: raw ? "رسوم الشحن غير صحيحة. مثال: 25 أو 25.50" : CHANGE_ERRORS.needs_shipping };
  }
  const restock = checked(form, "restock");
  const result = await changeStatus(db, { number, from, to, shippingFils, restock, note: text(form, "note").slice(0, 300) });
  if (result === "ok") await record(db, "order_status", number, `${STATUS_LABELS[from]} ← ${STATUS_LABELS[to]}`);
  forgetLive();
  revalidatePath("/admin", "layout");
  return result === "ok" ? { ok: "تم الحفظ." } : { error: CHANGE_ERRORS[result] };
}

export async function paidAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const number = text(form, "number");
  const result = await markPaid(db, number);
  if (result === "ok") await record(db, "order_paid", number);
  revalidatePath("/admin", "layout");
  return result === "ok" ? { ok: "تم تسجيل المبلغ." } : { error: CHANGE_ERRORS[result] };
}

export async function noteAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const [number, note] = [text(form, "number"), text(form, "note").slice(0, 500)];
  if (!note) return { error: "اكتب الملاحظة أولاً." };
  if (!(await addNote(db, number, note))) return { error: "الطلب غير موجود." };
  await record(db, "order_note", number);
  revalidatePath(`/admin/orders/${number}`);
  return { ok: "تمت الإضافة." };
}
