"use server";

import { revalidatePath } from "next/cache";
import { formatFils, parseFils } from "@/domain/numbers";
import { setShippingFils } from "@/server/admin-orders";
import { record } from "@/server/audit";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

export async function shippingAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("settings");
  const fixed = text(form, "mode") === "fixed";
  const fils = fixed ? parseFils(text(form, "shipping")) : null;
  if (fixed && fils == null) return { error: "اكتب مبلغاً صحيحاً، مثل 25 أو 25.50" };
  await setShippingFils(db, fils);
  await record(db, me, "settings", "رسوم الشحن", fils == null ? "تتحدد عند التأكيد" : formatFils(fils));
  revalidatePath("/admin/settings");
  return { ok: "تم الحفظ. يُطبَّق على الطلبات الجديدة." };
}
