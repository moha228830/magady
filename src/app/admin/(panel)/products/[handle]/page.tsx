import Link from "next/link";
import { notFound } from "next/navigation";
import { formatFils } from "@/domain/numbers";
import { decodeHandle, productHref } from "@/lib/catalog";
import { getStockItem, type StockMove } from "@/server/inventory";
import { count, when } from "../../../_lib/format";
import { requireAdmin } from "../../../_lib/session";
import { ActionForm } from "../../../_ui/form";
import { Badge, Card, Empty, Hint, LinkButton, PageHeader, Split, Stack, StatTile, Table, Tiles } from "../../../_ui/kit";
import { adminProductHref } from "../../../_ui/ProductName";
import { visibilityAction } from "../actions";
import { PriceForm, StockForm } from "../ProductForms";

export const metadata = { title: "منتج" };
const WHY: Record<StockMove["why"], string> = { count: "تعديل يدوي", sheet: "ملف كميات", shipped: "خرج مع طلب", returned: "رجع من طلب" };

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { db } = await requireAdmin("catalog");
  const item = await getStockItem(db, decodeHandle((await params).handle));
  if (!item) notFound();
  const { product: p, moves, sold } = item;
  return (
    <Stack>
      <PageHeader title={<>{p.title} {p.hidden && <Badge tone="idle">مخفي</Badge>}</>} sub={p.sku && <bdi>{p.sku}</bdi>}>
        {!p.hidden && (
          <LinkButton href={productHref(p.handle)} external>
            فتح في المتجر
          </LinkButton>
        )}
        <LinkButton href={`${adminProductHref(p.handle)}/edit`}>تعديل البيانات والصور</LinkButton>
        <LinkButton href="/admin/products">كل المنتجات</LinkButton>
      </PageHeader>
      <Tiles>
        <StatTile label="متاح للبيع" value={p.stock == null ? (p.available ? "بلا حد" : "غير متوفر") : count(p.stock - p.reserved)} />
        <StatTile label="محجوز لطلبات مفتوحة" value={count(p.reserved)} />
        <StatTile label="قطع مباعة" value={count(sold.units)} />
        <StatTile label="قيمة المبيعات" value={formatFils(sold.fils)} />
      </Tiles>
      <Split>
        <Card title="حركة المخزون">
          {moves.length ? (
            <Table
              head={["السبب", "من", "إلى", "الطلب", "الوقت"]}
              rows={moves.map((m, i) => ({
                key: String(i),
                cells: [
                  WHY[m.why],
                  m.was ?? "—",
                  m.now ?? "—",
                  m.order_number ? <Link key="order" href={`/admin/orders/${m.order_number}`}>{m.order_number}</Link> : "—",
                  when(m.at),
                ],
              }))}
            />
          ) : (
            <Empty>لم تتغيّر الكمية بعد.</Empty>
          )}
        </Card>
        <Stack>
          <Card title="السعر، وقبل الخصم">
            <PriceForm product={p} />
          </Card>
          <Card title="الكمية على الرف">
            <StockForm product={p} />
            <Hint>اتركها فارغة لإيقاف العدّ.</Hint>
          </Card>
          <Card title="الظهور في المتجر">
            <ActionForm
              action={visibilityAction}
              hidden={{ handle: p.handle, hidden: p.hidden ? "no" : "yes" }}
              submit={p.hidden ? "إظهار في المتجر" : "إخفاء من المتجر"}
              look={p.hidden ? "primary" : "danger"}
            >
              <Hint>المنتج المخفي لا يظهر في المتجر ولا يمكن طلبه. الطلبات السابقة لا تتأثر.</Hint>
            </ActionForm>
          </Card>
        </Stack>
      </Split>
    </Stack>
  );
}
