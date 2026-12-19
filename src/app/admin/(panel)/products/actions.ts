"use server";

import { revalidatePath } from "next/cache";
import { formatFils, parseFils, parseQty } from "@/domain/numbers";
import { record } from "@/server/audit";
import { importStock, setHidden, setPrice, setStock, type ImportReport } from "@/server/inventory";
import { forgetLive } from "@/server/live-catalog";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

/** The store and the dashboard both show products. */
function refresh() {
  forgetLive();
  revalidatePath("/admin", "layout");
}

export async function stockAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const [handle, raw] = [text(form, "handle"), text(form, "stock")];
  const qty = raw ? parseQty(raw) : null;
  if (raw && qty == null) return { error: "اكتب رقماً صحيحاً." };
  if (!(await setStock(db, handle, qty))) return { error: "أقل من المحجوز لطلبات مفتوحة." };
  await record(db, "stock", handle, qty == null ? "بدون عدّ" : String(qty));
  refresh();
  return { ok: "تم الحفظ." };
}

export async function priceAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const [handle, was] = [text(form, "handle"), text(form, "compare")];
  const price = parseFils(text(form, "price"));
  const compare = was ? parseFils(was) : null;
  if (!price || (was && compare == null)) return { error: "اكتب مبلغاً صحيحاً، مثل 25 أو 25.50" };
  if (compare != null && compare <= price) return { error: "السعر قبل الخصم يجب أن يكون أعلى من السعر." };
  if (!(await setPrice(db, handle, price, compare))) return { error: "المنتج غير موجود." };
  await record(db, "price", handle, compare ? `${formatFils(price)} بدلاً من ${formatFils(compare)}` : formatFils(price));
  refresh();
  return { ok: "تم الحفظ." };
}

export async function visibilityAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const [handle, hidden] = [text(form, "handle"), text(form, "hidden") === "yes"];
  if (!(await setHidden(db, handle, hidden))) return { error: "المنتج غير موجود." };
  await record(db, hidden ? "hide" : "show", handle);
  refresh();
  return { ok: hidden ? "المنتج مخفي الآن من المتجر." : "المنتج ظاهر الآن في المتجر." };
}

const MAX_SHEET_BYTES = 8_000_000;
const WHY: Record<ImportReport["problems"][number]["why"], string> = {
  quantity: "الكمية ليست رقماً صحيحاً",
  unknown: "المنتج غير موجود",
  reserved: "الكمية أقل من المحجوز لطلبات مفتوحة",
  repeated: "المنتج مكرر في الملف",
};
export async function importAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "اختر ملف CSV أولاً." };
  if (file.size > MAX_SHEET_BYTES) return { error: "الملف أكبر من 8 ميجابايت." };
  let csv: string;
  try {
    csv = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return { error: "الملف ليس CSV بترميز UTF-8. من Excel اختر: حفظ باسم ← CSV UTF-8." };
  }
  const report = await importStock(db, csv);
  if (report === "columns") return { error: "يجب أن يحتوي الملف على عمودين باسم handle و quantity. نزّل الملف الجاهز وعدّل عليه." };
  await record(db, "stock_sheet", "", `${report.updated} منتج`);
  refresh();
  return {
    ok: `تم تحديث ${report.updated} منتج. ${report.blank} صف بدون كمية بقي كما هو.`,
    error: report.problems.length ? `صفوف لم تُحفظ: ${report.problems.length}` : undefined,
    details: report.problems.slice(0, 200).map((p) => `سطر ${p.line}: ${p.product || "—"}، ${WHY[p.why]}`),
  };
}
