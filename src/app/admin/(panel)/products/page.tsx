import { isStockFilter, listStock, LOW_STOCK, PRODUCTS_PER_PAGE, type StockFilter } from "@/server/inventory";
import { count, first, pageNumber, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { ActionForm, Field, More } from "../../_ui/form";
import { Badge, Card, DownloadLink, Empty, FilterForm, Hint, LinkButton, PageHeader, Pager, Table, Tabs } from "../../_ui/kit";
import { ProductName } from "../../_ui/ProductName";
import { importAction } from "./actions";
import { PriceForm, StockForm } from "./ProductForms";

export const metadata = { title: "المنتجات" };
const PATH = "/admin/products";
const TABS: [StockFilter | undefined, string][] = [
  [undefined, "الكل"],
  ["uncounted", "بدون كمية"],
  ["low", `أوشك على النفاد (${LOW_STOCK} أو أقل)`],
  ["out", "نفد"],
  ["sale", "عليه خصم"],
  ["hidden", "مخفي"],
  ["added", "أضفته بنفسك"],
];

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("catalog");
  const sp = await searchParams;
  const search = first(sp.q);
  const raw = first(sp.filter);
  const filter = isStockFilter(raw) ? raw : undefined;
  const page = pageNumber(sp.page);
  const { rows, total } = await listStock(db, { filter, search, page });

  return (
    <>
      <PageHeader title="المنتجات والمخزون" sub={`${count(total)} منتج`}>
        <LinkButton href={`${PATH}/new`}>منتج جديد</LinkButton>
        <DownloadLink path={`${PATH}/export`}>تنزيل ملف الكميات</DownloadLink>
      </PageHeader>
      <Tabs label="تصفية المنتجات" items={TABS.map(([key, title]) => ({ title, href: withQuery(PATH, { filter: key, q: search }), on: filter === key }))} />
      <FilterForm path={PATH} keep={{ filter }}>
        <Field label="بحث">
          <input name="q" type="search" defaultValue={search} placeholder="اسم المنتج أو SKU" />
        </Field>
      </FilterForm>
      <Card>
        <More title="تحديث الكميات من Excel">
          <ActionForm action={importAction} submit="رفع الكميات">
            <Hint>
              نزّل ملف الكميات من أعلى الصفحة، واكتب الكمية الموجودة فعلاً على الرف (ومعها المحجوز للطلبات المفتوحة) في عمود quantity، ثم احفظه
              بصيغة CSV UTF-8 وارفعه هنا. الصف الذي كميته فارغة لا يتغيّر.
            </Hint>
            <Field label="ملف الكميات">
              <input type="file" name="file" accept=".csv,text/csv" required />
            </Field>
          </ActionForm>
        </More>
        {rows.length ? (
          <Table
            head={["المنتج", "السعر، وقبل الخصم", "محجوز", "الكمية على الرف"]}
            rows={rows.map((p) => ({
              key: p.handle,
              cells: [
                <ProductName
                  key="name"
                  {...p}
                  sub={
                    <>
                      {p.sku && <bdi>{p.sku}</bdi>}
                      {p.stock == null && ` · ${p.available ? "متوفر بلا حد" : "معروض كغير متوفر"} `}
                      {p.hidden && <Badge tone="idle">مخفي</Badge>}
                    </>
                  }
                />,
                <PriceForm key="price" product={p} />,
                p.reserved,
                <StockForm key="stock" product={p} />,
              ],
            }))}
          />
        ) : (
          <Empty>لا توجد منتجات هنا.</Empty>
        )}
        <Pager page={page} total={total} size={PRODUCTS_PER_PAGE} href={(n) => withQuery(PATH, { filter, q: search, page: n })} />
      </Card>
    </>
  );
}
