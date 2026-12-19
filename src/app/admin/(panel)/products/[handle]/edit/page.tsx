import { notFound } from "next/navigation";
import { decodeHandle } from "@/lib/catalog";
import { getContent } from "@/server/products";
import { requireAdmin } from "../../../../_lib/session";
import { ActionForm, More } from "../../../../_ui/form";
import { Card, Hint, LinkButton, PageHeader, Stack } from "../../../../_ui/kit";
import { adminProductHref } from "../../../../_ui/ProductName";
import { deleteProductAction, editProductAction } from "../../content-actions";
import { ProductFields } from "../../ProductFields";

export const metadata = { title: "تعديل منتج" };

export default async function EditProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { db } = await requireAdmin("catalog");
  const p = await getContent(db, decodeHandle((await params).handle));
  if (!p) notFound();
  return (
    <Stack>
      <PageHeader title="تعديل بيانات المنتج" sub={p.title}>
        <LinkButton href={adminProductHref(p.handle)}>السعر والكمية</LinkButton>
      </PageHeader>
      <ActionForm action={editProductAction} hidden={{ handle: p.handle }} submit="حفظ التعديلات">
        <ProductFields db={db} product={p} />
      </ActionForm>
      {p.added && (
        <Card>
          <More title="حذف المنتج">
            <ActionForm action={deleteProductAction} hidden={{ handle: p.handle }} submit="حذف نهائي" look="danger">
              <Hint>يُحذف المنتج وتقييماته وحركة مخزونه ولا يمكن استرجاعه. الطلبات السابقة تبقى كما هي.</Hint>
            </ActionForm>
          </More>
        </Card>
      )}
    </Stack>
  );
}
