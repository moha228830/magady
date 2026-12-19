import { notFound } from "next/navigation";
import { STORE_NAME } from "@/domain/brand";
import { formatFils } from "@/domain/numbers";
import { getOrder } from "@/server/admin-orders";
import { when } from "../../../../_lib/format";
import { requireAdmin } from "../../../../_lib/session";
import { Card, Facts, PageHeader, Stack, Table } from "../../../../_ui/kit";
import { OrderSums } from "../OrderSums";
import { PrintButton } from "./PrintButton";

/** Goes in the parcel. Not a tax invoice, and it does not call itself one. */
export default async function PrintPage({ params }: { params: Promise<{ number: string }> }) {
  const { db } = await requireAdmin("orders");
  const o = await getOrder(db, (await params).number);
  if (!o) notFound();
  return (
    <Stack>
      <PageHeader title={<>بيان طلب <bdi>{o.number}</bdi></>} sub={`متجر ${STORE_NAME} · ${when(o.created_at)}`}>
        <PrintButton />
      </PageHeader>
      <Card title="التوصيل إلى">
        <Facts
          rows={[
            ["الاسم", o.name],
            ["الجوال", <bdi key="tel" dir="ltr">{o.phone}</bdi>],
            ["العنوان", `${o.emirate}، ${o.address}`],
            ["ملاحظات", o.notes],
          ]}
        />
      </Card>
      <Card title="المنتجات">
        <Table
          head={["المنتج", "SKU", "الكمية", "السعر", "الإجمالي"]}
          rows={o.items.map((i) => ({
            key: i.handle,
            cells: [i.title, <bdi key="sku">{i.sku || "—"}</bdi>, i.qty, formatFils(i.unit_fils), formatFils(i.unit_fils * i.qty)],
          }))}
        />
        <OrderSums order={o} />
      </Card>
    </Stack>
  );
}
