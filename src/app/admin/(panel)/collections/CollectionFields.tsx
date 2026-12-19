import { Field } from "../../_ui/form";
import { ImagePicker } from "../../_ui/ImagePicker";

export function CollectionFields({ title = "", description = "", image = null }: { title?: string; description?: string; image?: string | null }) {
  return (
    <>
      <Field label="اسم القسم">
        <input name="title" defaultValue={title} maxLength={120} required />
      </Field>
      <Field label="وصف القسم" hint="يظهر في نتائج البحث على جوجل.">
        <textarea name="description" rows={4} maxLength={5000} defaultValue={description} />
      </Field>
      <ImagePicker images={image ? [image] : []} max={1} />
    </>
  );
}
