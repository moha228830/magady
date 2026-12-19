import { MAX_DESCRIPTION, MAX_IMAGES, type ProductContent } from "@/domain/product";
import { hasRichParts, htmlToText } from "@/domain/rich-text";
import { ANIMALS } from "@/lib/catalog";
import { collectionChoices } from "@/server/collections";
import type { Db } from "@/server/db";
import { vendorChoices } from "@/server/products";
import { Check, Field, FieldGrid } from "../../_ui/form";
import f from "../../_ui/fields.module.css";
import { ImagePicker } from "../../_ui/ImagePicker";
import { Card, Stack } from "../../_ui/kit";
import { PickList } from "../../_ui/PickList";

const EMPTY: ProductContent = { title: "", sku: "", vendor: "", html: "", images: [], tags: [], collections: [] };

/** Texts, pictures and places of a product, for a new one and for an existing one. */
export async function ProductFields({ db, product = EMPTY, children }: { db: Db; product?: ProductContent; children?: React.ReactNode }) {
  const [vendors, collections] = [await vendorChoices(db), await collectionChoices(db)];
  const about = [
    "السطر الذي يبدأ بـ ## يصبح عنواناً، والذي يبدأ بـ - يصبح نقطة في قائمة.",
    hasRichParts(product.html) && "الوصف الحالي فيه صور أو جدول: إذا عدّلت النص تُحذف منه، وإذا تركته كما هو تبقى.",
  ];
  return (
    <>
      <Card>
        <Stack>
          <Field label="اسم المنتج">
            <input name="title" defaultValue={product.title} maxLength={250} required />
          </Field>
          <ImagePicker images={product.images} max={MAX_IMAGES} />
          <Field label="الوصف" hint={about.filter(Boolean).join(" ")}>
            <textarea name="description" rows={10} maxLength={MAX_DESCRIPTION} defaultValue={htmlToText(product.html)} />
          </Field>
          <FieldGrid>
            <Field label="العلامة التجارية">
              <input name="vendor" list="vendors" defaultValue={product.vendor} maxLength={100} autoComplete="off" />
            </Field>
            <Field label="رمز المنتج SKU">
              <input name="sku" dir="ltr" defaultValue={product.sku} maxLength={100} autoComplete="off" />
            </Field>
          </FieldGrid>
          <datalist id="vendors">
            {vendors.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </Stack>
      </Card>
      {children}
      <Card title="أين يظهر المنتج">
        <Stack>
          <fieldset className={f.block}>
            <legend>لأي حيوان</legend>
            <div className={f.ticks}>
              {ANIMALS.map((a) => (
                <Check key={a.tag} name={`tag:${a.tag}`} label={a.label} on={product.tags.includes(a.tag)} />
              ))}
            </div>
          </fieldset>
          <PickList name="collections" label="الأقسام" options={collections} picked={product.collections} />
        </Stack>
      </Card>
    </>
  );
}
