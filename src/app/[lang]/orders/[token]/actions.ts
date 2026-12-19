"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/server/db";
import { addReview } from "@/server/reviews";

/** The order's secret address is what proves the customer bought the product. */
export async function reviewAction(_: string, form: FormData): Promise<string> {
  const text = (k: string) => String(form.get(k) ?? "");
  const token = text("token");
  const rating = Number(text("rating"));
  if (!rating) return "اختر عدد النجوم أولاً.";
  const ok = await addReview(await getDb(), { token, handle: text("handle"), rating, body: text("body") });
  if (!ok) return "تعذر حفظ التقييم. حدّث الصفحة ثم حاول مرة أخرى.";
  revalidatePath(`/orders/${token}`);
  return "";
}
