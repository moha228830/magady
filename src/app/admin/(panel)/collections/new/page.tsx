import { requireAdmin } from "../../../_lib/session";
import { ActionForm } from "../../../_ui/form";
import { Card, LinkButton, PageHeader } from "../../../_ui/kit";
import { createCollectionAction } from "../actions";
import { CollectionFields } from "../CollectionFields";

export const metadata = { title: "قسم جديد" };

export default async function NewCollectionPage() {
  await requireAdmin("catalog");
  return (
    <>
      <PageHeader title="قسم جديد">
        <LinkButton href="/admin/collections">كل الأقسام</LinkButton>
      </PageHeader>
      <Card>
        <ActionForm action={createCollectionAction} submit="إنشاء القسم">
          <CollectionFields />
        </ActionForm>
      </Card>
    </>
  );
}
