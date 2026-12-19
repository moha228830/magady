"use server";

import { redirect } from "next/navigation";
import { normalizeSpaces } from "@/domain/numbers";
import { record } from "@/server/audit";
import { createCollection, deleteCollection, getCollectionInfo, saveCollection } from "@/server/collections";
import type { Db } from "@/server/db";
import { areOurImages } from "@/server/media";
import { text, texts, type FormState } from "../../_lib/form";
import { refreshStore } from "../../_lib/refresh";
import { requireAdmin } from "../../_lib/session";

async function readFields(db: Db, form: FormData, known: string[]) {
  const c = { title: normalizeSpaces(text(form, "title")), description: text(form, "description"), image: texts(form, "images")[0] ?? null };
  if (c.title.length < 2 || c.title.length > 120) return { error: "اكتب اسم القسم (من حرفين إلى 120 حرفاً)." };
  if (c.description.length > 6000) return { error: "الوصف طويل جداً." };
  if (c.image && !(await areOurImages(db, [c.image], known))) return { error: "الصورة غير معروفة. ارفعها من جديد." };
  return c;
}

export async function createCollectionAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("catalog");
  const c = await readFields(db, form, []);
  if ("error" in c) return c;
  await createCollection(db, c);
  await record(db, me, "collection_new", c.title);
  refreshStore();
  redirect("/admin/collections");
}

export async function editCollectionAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("catalog");
  const was = await getCollectionInfo(db, text(form, "handle"));
  if (!was) return { error: "القسم غير موجود." };
  const c = await readFields(db, form, was.image ? [was.image] : []);
  if ("error" in c) return c;
  await saveCollection(db, was.handle, c);
  await record(db, me, "collection_edit", c.title);
  refreshStore();
  return { ok: "تم الحفظ." };
}

export async function deleteCollectionAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("catalog");
  const was = await getCollectionInfo(db, text(form, "handle"));
  if (!was || !(await deleteCollection(db, was.handle))) return { error: "هذا القسم من الكتالوج الأصلي ولا يُحذف." };
  await record(db, me, "collection_delete", was.title);
  refreshStore();
  redirect("/admin/collections");
}
