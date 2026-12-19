import { notFound } from "next/navigation";
import { htmlToText } from "@/domain/rich-text";
import { decodeHandle } from "@/lib/catalog";
import { getCollectionInfo } from "@/server/collections";
import { requireAdmin } from "../../../_lib/session";
import { ActionForm, More } from "../../../_ui/form";
import { Card, Hint, LinkButton, PageHeader, Stack } from "../../../_ui/kit";
import { deleteCollectionAction, editCollectionAction } from "../actions";
import { CollectionFields } from "../CollectionFields";

export const metadata = { title: "تعديل قسم" };

export default async function CollectionPage({ params }: { params: Promise<{ handle: string }> }) {
  const { db } = await requireAdmin("catalog");
  const c = await getCollectionInfo(db, decodeHandle((await params).handle));
  if (!c) notFound();
  const hidden = { handle: c.handle };
  return (
    <Stack>
      <PageHeader title={c.title}>
        <LinkButton href={`/collections/${encodeURIComponent(c.handle)}`} external>
          فتح في المتجر
        </LinkButton>
        <LinkButton href="/admin/collections">كل الأقسام</LinkButton>
      </PageHeader>
      <Card>
        <ActionForm action={editCollectionAction} hidden={hidden} submit="حفظ">
          <CollectionFields title={c.title} description={htmlToText(c.description)} image={c.image} />
          {!c.added && <Hint>الاسم الجديد يظهر في صفحة القسم. اسمه في قائمة المتجر الرئيسية لا يتغيّر.</Hint>}
        </ActionForm>
      </Card>
      {c.added && (
        <Card>
          <More title="حذف القسم">
            <ActionForm action={deleteCollectionAction} hidden={hidden} submit="حذف نهائي" look="danger">
              <Hint>يُحذف القسم فقط. منتجاته تبقى في المتجر.</Hint>
            </ActionForm>
          </More>
        </Card>
      )}
    </Stack>
  );
}
