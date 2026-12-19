"use server";

import { revalidatePath } from "next/cache";
import { LINK_KEYS, parseContacts } from "@/domain/contacts";
import { isTheme, THEMES } from "@/domain/themes";
import { record } from "@/server/audit";
import { saveContacts, setTheme } from "@/server/store-info";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

export async function themeAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("settings");
  const theme = text(form, "theme");
  if (!isTheme(theme)) return { error: "اختر ثيماً من القائمة" };
  await setTheme(db, theme);
  await record(db, me, "brand", "الثيم", THEMES[theme].label);
  revalidatePath("/", "layout");
  return { ok: "تم. المتجر واللوحة يعملان الآن بهذا الثيم." };
}

export async function contactsAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("settings");
  const keys = ["phone", "whatsapp", "email", "address", "hours", "legal", ...LINK_KEYS] as const;
  const parsed = parseContacts(Object.fromEntries(keys.map((k) => [k, text(form, k)])));
  if ("error" in parsed) return { error: parsed.error };
  await saveContacts(db, parsed.contacts);
  await record(db, me, "brand", "بيانات التواصل");
  revalidatePath("/", "layout");
  return { ok: "تم الحفظ. تظهر البيانات في كل صفحات المتجر الآن." };
}
