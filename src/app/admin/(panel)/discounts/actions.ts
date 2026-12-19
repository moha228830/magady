"use server";

import { revalidatePath } from "next/cache";
import { normalizeCode } from "@/domain/discounts";
import { latinDigits, parseFils, parseQty } from "@/domain/numbers";
import { normalizePhone } from "@/domain/order-input";
import { parseDay, storeDay } from "@/domain/periods";
import { record } from "@/server/audit";
import { createDiscount, setDiscountActive } from "@/server/discounts";
import { checked, text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

const MAX_PERCENT = 90;

export async function createAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("marketing");
  const code = normalizeCode(text(form, "code"));
  if (!code) return { error: "الكود من 3 إلى 30 حرفاً إنجليزياً أو رقماً، بدون مسافات." };
  const kind = text(form, "kind") === "fixed" ? "fixed" : "percent";
  const amount = text(form, "value");
  const value = kind === "fixed" ? parseFils(amount) : parseQty(latinDigits(amount));
  if (!value || (kind === "percent" && value > MAX_PERCENT))
    return { error: kind === "fixed" ? "اكتب مبلغاً صحيحاً بالدرهم." : `اكتب نسبة من 1 إلى ${MAX_PERCENT}.` };

  // each optional field: empty is fine, unreadable is not
  const raw = { min: text(form, "min"), uses: text(form, "uses"), ends: text(form, "ends"), phone: text(form, "phone") };
  const min = raw.min ? parseFils(raw.min) : 0;
  if (min == null) return { error: "الحد الأدنى للسلة غير صحيح." };
  const uses = raw.uses ? parseQty(raw.uses) : null;
  if (raw.uses && !uses) return { error: "عدد مرات الاستخدام غير صحيح." };
  const ends = raw.ends ? parseDay(raw.ends) : null;
  if (raw.ends && (!ends || ends < storeDay(new Date()))) return { error: "تاريخ الانتهاء يجب أن يكون اليوم أو بعده." };
  const phone = raw.phone ? normalizePhone(raw.phone) : null;
  if (raw.phone && !phone) return { error: "رقم الجوال غير صحيح." };

  const created = await createDiscount(db, {
    code, kind, value, combines: checked(form, "combines"), min_fils: min, max_uses: uses, once: checked(form, "once"),
    phone, ends_on: ends, note: text(form, "note").slice(0, 200),
  });
  if (!created) return { error: "هذا الكود موجود بالفعل." };
  await record(db, me, "discount_new", code, kind === "fixed" ? `${value / 100} د.إ.` : `${value}%`);
  revalidatePath("/admin/discounts");
  return { ok: `تم إنشاء الكود ${code}.` };
}

export async function activeAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("marketing");
  const [code, on] = [text(form, "code"), text(form, "on") === "yes"];
  if (!(await setDiscountActive(db, code, on))) return { error: "الكود غير موجود." };
  await record(db, me, on ? "discount_on" : "discount_off", code);
  revalidatePath("/admin/discounts");
  return {};
}
