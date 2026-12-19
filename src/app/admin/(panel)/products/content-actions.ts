"use server";

import { redirect } from "next/navigation";
import { MAX_PRICE_FILS, normalizeSpaces, parseFils, parseQty } from "@/domain/numbers";
import { MAX_DESCRIPTION, productProblem, type ProductContent } from "@/domain/product";
import { htmlToText, textToHtml } from "@/domain/rich-text";
import { ANIMALS } from "@/lib/catalog";
import { record } from "@/server/audit";
import { collectionChoices } from "@/server/collections";
import type { Db } from "@/server/db";
import { areOurImages } from "@/server/media";
import { createProduct, deleteProduct, getContent, saveContent } from "@/server/products";
import { checked, texts, text, type FormState } from "../../_lib/form";
import { refreshStore } from "../../_lib/refresh";
import { requireAdmin } from "../../_lib/session";
import { adminProductHref } from "../../_ui/ProductName";

/** Reads the fields of ProductFields.tsx. `was` is the product before the change. */
async function readContent(db: Db, form: FormData, was?: ProductContent): Promise<ProductContent | { error: string }> {
  const written = text(form, "description").replace(/\r\n?/g, "\n");
  if (written.length > MAX_DESCRIPTION) return { error: "الوصف طويل جداً." };
  const known = new Set((await collectionChoices(db)).map((c) => c.value));
  const kept = was?.tags.filter((t) => !ANIMALS.some((a) => a.tag === t)) ?? [];
  const content: ProductContent = {
    title: normalizeSpaces(text(form, "title")),
    sku: text(form, "sku"),
    vendor: normalizeSpaces(text(form, "vendor")),
    // an untouched description keeps its pictures and tables
    html: was && written === htmlToText(was.html) ? was.html : textToHtml(written),
    images: [...new Set(texts(form, "images"))],
    tags: [...kept, ...ANIMALS.filter((a) => checked(form, `tag:${a.tag}`)).map((a) => a.tag)],
    // a collection the list does not offer ("discounts" fills itself) stays as it was
    collections: [...new Set([...(was?.collections.filter((c) => !known.has(c)) ?? []), ...texts(form, "collections").filter((c) => known.has(c))])],
  };
  const problem = productProblem(content);
  if (problem) return { error: problem };
  if (!(await areOurImages(db, content.images, was?.images ?? []))) return { error: "إحدى الصور غير معروفة. احذفها وارفعها من جديد." };
  return content;
}

export async function createProductAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("catalog");
  const [was, shelf] = [text(form, "compare"), text(form, "stock")];
  const price = parseFils(text(form, "price"), MAX_PRICE_FILS);
  const compare = was ? parseFils(was, MAX_PRICE_FILS) : null;
  const stock = shelf ? parseQty(shelf) : null;
  if (!price || (was && compare == null)) return { error: "اكتب سعراً صحيحاً، مثل 25 أو 25.50" };
  if (compare != null && compare <= price) return { error: "السعر قبل الخصم يجب أن يكون أعلى من السعر." };
  if (shelf && stock == null) return { error: "اكتب الكمية رقماً صحيحاً، أو اتركها فارغة." };
  const content = await readContent(db, form);
  if ("error" in content) return content;
  const handle = await createProduct(db, content, { price, compare, stock, hidden: checked(form, "hidden") });
  await record(db, me, "product_new", handle);
  refreshStore();
  redirect(adminProductHref(handle));
}

export async function editProductAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("catalog");
  const was = await getContent(db, text(form, "handle"));
  if (!was) return { error: "المنتج غير موجود." };
  const content = await readContent(db, form, was);
  if ("error" in content) return content;
  await saveContent(db, was.handle, content);
  await record(db, me, "product_edit", was.handle);
  refreshStore();
  return { ok: "تم الحفظ. التعديل ظاهر الآن في المتجر." };
}

export async function deleteProductAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("catalog");
  const was = await getContent(db, text(form, "handle"));
  if (!was || !(await deleteProduct(db, was.handle))) return { error: "لا يمكن حذفه الآن: عليه طلب مفتوح. أخفه من المتجر بدلاً من ذلك." };
  await record(db, me, "product_delete", was.title);
  refreshStore();
  redirect("/admin/products");
}
