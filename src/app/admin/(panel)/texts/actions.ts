"use server";

import { revalidatePath } from "next/cache";
import { record } from "@/server/audit";
import { isTextSlug, MAX_TEXT, saveText, TEXT_TITLES } from "@/server/texts";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

export async function saveTextAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("settings");
  const [slug, body] = [text(form, "slug"), text(form, "body").replace(/\r\n?/g, "\n")];
  if (!isTextSlug(slug)) return { error: "الصفحة غير موجودة." };
  if (!body) return { error: "النص فارغ. لإرجاع النص الأصلي استخدم الزر المخصص." };
  if (body.length > MAX_TEXT) return { error: "النص طويل جداً." };
  if (slug === "faq" && !/^#+\s/m.test(body)) return { error: "ابدأ كل سؤال بعلامة ## ثم اكتب إجابته في السطر التالي." };
  await saveText(db, slug, body);
  await record(db, me, "page", TEXT_TITLES[slug]);
  revalidatePath("/admin/texts");
  return { ok: "تم الحفظ. النص الجديد ظاهر الآن في المتجر." };
}

export async function restoreTextAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("settings");
  const slug = text(form, "slug");
  if (!isTextSlug(slug)) return { error: "الصفحة غير موجودة." };
  await saveText(db, slug, "");
  await record(db, me, "page", TEXT_TITLES[slug], "النص الأصلي");
  revalidatePath("/admin/texts");
  return { ok: "رجع النص الأصلي." };
}
