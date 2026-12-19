"use server";

import { BASE } from "@/lib/base-path";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isOrderStatus, parseFils, parseQty } from "@/lib/order-status";
import { adminConfig, login, logout, SESSION_HOURS } from "@/server/admin-auth";
import { changeStatus, markPaid, setShippingFils, type ChangeResult } from "@/server/admin-orders";
import { getDb } from "@/server/db";
import { importStock, setPrice, setStock, type ImportReport } from "@/server/inventory";
import { forgetLive } from "@/server/live-catalog";
import { addPushTarget, parsePushTarget, removePushTarget } from "@/server/push";
import { setReviewStatus } from "@/server/reviews";
import { COOKIE, requireAdmin } from "./session";

/** What a form shows after it was sent. */
export interface FormState {
  ok?: string;
  error?: string;
}

const text = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
};

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const conf = adminConfig();
  if (!conf) return { error: "لم يتم إعداد حساب لوحة التحكم بعد." };
  const result = await login(await getDb(), conf, text(form, "email"), text(form, "password"));
  if (result === "locked") return { error: "محاولات كثيرة خاطئة. انتظر 5 دقائق ثم حاول مرة أخرى." };
  if (result === "wrong") return { error: "البريد أو كلمة المرور غير صحيحة." };
  (await cookies()).set(COOKIE, result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `${BASE}/admin`,
    maxAge: SESSION_HOURS * 3600,
  });
  redirect("/admin");
}

export async function logoutAction() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await logout(await getDb(), token);
  jar.delete({ name: COOKIE, path: `${BASE}/admin` });
  redirect("/admin/login");
}

const CHANGE_ERRORS: Record<Exclude<ChangeResult, "ok">, string> = {
  stale: "حالة الطلب اتغيّرت قبل كده. راجع الحالة الجديدة.",
  needs_shipping: "اكتب رسوم الشحن قبل تأكيد الطلب (0 لو الشحن مجاني).",
};

export async function statusAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const [from, to] = [text(form, "from"), text(form, "to")];
  if (!isOrderStatus(from) || !isOrderStatus(to)) return { error: "طلب غير صحيح." };
  let shippingFils: number | null = null;
  if (to === "confirmed") {
    const raw = text(form, "shipping");
    shippingFils = parseFils(raw);
    if (shippingFils == null) return { error: raw.trim() ? "رسوم الشحن غير صحيحة. مثال: 25 أو 25.50" : CHANGE_ERRORS.needs_shipping };
  }
  const result = await changeStatus(await getDb(), {
    number: text(form, "number"),
    from,
    to,
    shippingFils,
    restock: form.get("restock") === "on",
    note: text(form, "note").trim().slice(0, 300),
  });
  forgetLive();
  revalidatePath("/admin", "layout");
  return result === "ok" ? { ok: "تم الحفظ" } : { error: CHANGE_ERRORS[result] };
}

export async function paidAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const result = await markPaid(await getDb(), text(form, "number"));
  revalidatePath("/admin", "layout");
  return result === "ok" ? { ok: "تم تسجيل المبلغ" } : { error: CHANGE_ERRORS[result] };
}

export async function stockAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const raw = text(form, "stock").trim();
  const qty = raw ? parseQty(raw) : null;
  if (raw && qty == null) return { error: "اكتب رقم صحيح" };
  const ok = await setStock(await getDb(), text(form, "handle"), qty);
  if (!ok) return { error: "أقل من المحجوز لطلبات مفتوحة" };
  forgetLive();
  revalidatePath("/admin/products");
  return { ok: "تم الحفظ" };
}

export async function priceAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const price = parseFils(text(form, "price"));
  const was = text(form, "compare").trim();
  const compare = was ? parseFils(was) : null;
  if (price == null || (was && compare == null)) return { error: "اكتب مبلغ صحيح، مثل 25 أو 25.50" };
  if (compare != null && compare <= price) return { error: "السعر قبل الخصم لازم يكون أعلى من السعر" };
  if (!(await setPrice(await getDb(), text(form, "handle"), price, compare))) return { error: "السعر لازم يكون أكبر من صفر" };
  forgetLive();
  revalidatePath("/admin/products");
  return { ok: "تم الحفظ" };
}

export async function reviewStatusAction(form: FormData) {
  await requireAdmin();
  const status = text(form, "status");
  if (status !== "published" && status !== "hidden") return;
  await setReviewStatus(await getDb(), text(form, "id"), status);
  forgetLive();
  revalidatePath("/admin/reviews");
}

/** Registers this browser for new-order alerts. */
export async function pushOnAction(subscription: string): Promise<boolean> {
  await requireAdmin();
  const target = parsePushTarget(subscription);
  if (!target) return false;
  await addPushTarget(await getDb(), target);
  return true;
}
export async function pushOffAction(endpoint: string) {
  await requireAdmin();
  await removePushTarget(await getDb(), String(endpoint));
}

export interface ImportState {
  report?: ImportReport;
  error?: string;
}
export async function importAction(_: ImportState, form: FormData): Promise<ImportState> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "اختر ملف CSV أولاً." };
  let csv: string;
  try {
    csv = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return { error: "الملف ليس CSV بترميز UTF-8. من Excel اختر: حفظ باسم ← CSV UTF-8." };
  }
  const report = await importStock(await getDb(), csv);
  if (report === "columns") return { error: "الملف لازم يكون فيه عمودين باسم handle و quantity. نزّل الملف الجاهز وعدّل عليه." };
  forgetLive();
  revalidatePath("/admin/products");
  return { report: { ...report, problems: report.problems.slice(0, 200) } };
}

export async function shippingAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  let fils: number | null = null;
  if (text(form, "mode") === "fixed") {
    fils = parseFils(text(form, "shipping"));
    if (fils == null) return { error: "اكتب مبلغ صحيح، مثل 25 أو 25.50" };
  }
  await setShippingFils(await getDb(), fils);
  revalidatePath("/admin", "layout");
  return { ok: "تم الحفظ. يُطبَّق على الطلبات الجديدة." };
}
