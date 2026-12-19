import { requireAdmin } from "../../../_lib/session";
import { ActionForm, Check, Field, FieldGrid } from "../../../_ui/form";
import { Card, LinkButton, PageHeader, Stack } from "../../../_ui/kit";
import { createProductAction } from "../content-actions";
import { ProductFields } from "../ProductFields";

export const metadata = { title: "منتج جديد" };

export default async function NewProductPage() {
  const { db } = await requireAdmin("catalog");
  return (
    <>
      <PageHeader title="منتج جديد">
        <LinkButton href="/admin/products">كل المنتجات</LinkButton>
      </PageHeader>
      <ActionForm action={createProductAction} submit="إضافة المنتج">
        <ProductFields db={db}>
          <Card title="البيع">
            <Stack>
              <FieldGrid>
                <Field label="السعر (درهم)">
                  <input name="price" inputMode="decimal" dir="ltr" placeholder="25" required />
                </Field>
                <Field label="السعر قبل الخصم" hint="اتركه فارغاً إذا لم يكن عليه خصم.">
                  <input name="compare" inputMode="decimal" dir="ltr" />
                </Field>
                <Field label="الكمية على الرف" hint="فارغة: يُباع بلا حد ولا تُعدّ كميته.">
                  <input name="stock" inputMode="numeric" dir="ltr" />
                </Field>
              </FieldGrid>
              <Check name="hidden" label="أضفه مخفياً الآن، وسأظهره لاحقاً" />
            </Stack>
          </Card>
        </ProductFields>
      </ActionForm>
    </>
  );
}
