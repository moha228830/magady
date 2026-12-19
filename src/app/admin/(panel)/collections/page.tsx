import { listCollections } from "@/server/collections";
import { count, first, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { Field } from "../../_ui/form";
import { Badge, Card, Empty, FilterForm, Hint, LinkButton, PageHeader, Stack, Table } from "../../_ui/kit";
import { ItemName } from "../../_ui/ProductName";

export const metadata = { title: "الأقسام" };
const PATH = "/admin/collections";

export default async function CollectionsPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("catalog");
  const search = first((await searchParams).q);
  const rows = await listCollections(db, search);
  return (
    <>
      <PageHeader title="الأقسام" sub={`${count(rows.length)} قسم`}>
        <LinkButton href={`${PATH}/new`}>قسم جديد</LinkButton>
      </PageHeader>
      <FilterForm path={PATH}>
        <Field label="بحث">
          <input name="q" type="search" defaultValue={search} placeholder="اسم القسم" />
        </Field>
      </FilterForm>
      <Card>
        <Stack>
          <Hint>
            لإضافة منتج إلى قسم أو إزالته منه افتح المنتج ثم «تعديل البيانات والصور». القسم الجديد يظهر للعملاء أعلى صفحة «جميع المنتجات»، أما قائمة المتجر
            الرئيسية فثابتة.
          </Hint>
          {rows.length ? (
            <Table
              head={["القسم", "المنتجات", "في المتجر"]}
              rows={rows.map((c) => ({
                key: c.handle,
                cells: [
                  <ItemName
                    key="name"
                    href={`${PATH}/${encodeURIComponent(c.handle)}`}
                    title={c.title}
                    image={c.image}
                    sub={c.added && <Badge tone="info">مضاف من اللوحة</Badge>}
                  />,
                  count(c.count),
                  <LinkButton key="open" href={`/collections/${encodeURIComponent(c.handle)}`} external>
                    فتح
                  </LinkButton>,
                ],
              }))}
            />
          ) : (
            <Empty>لا يوجد قسم بهذا الاسم.</Empty>
          )}
        </Stack>
      </Card>
    </>
  );
}
