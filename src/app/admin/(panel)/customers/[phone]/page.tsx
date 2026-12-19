import { notFound } from "next/navigation";
import { STORE_NAME } from "@/domain/brand";
import { formatFils } from "@/domain/numbers";
import { getCustomer } from "@/server/customers";
import { count, dateOnly, whatsApp } from "../../../_lib/format";
import { requireAdmin } from "../../../_lib/session";
import { Card, Facts, LinkButton, PageHeader, Stack, StatTile, Tiles } from "../../../_ui/kit";
import { OrderTable } from "../../../_ui/OrderTable";

export const metadata = { title: "عميل" };

export default async function CustomerPage({ params }: { params: Promise<{ phone: string }> }) {
  const { db } = await requireAdmin("customers");
  const c = await getCustomer(db, `+${(await params).phone}`);
  if (!c) notFound();
  const kept = c.orders - c.lost;
  return (
    <Stack>
      <PageHeader title={c.name} sub={<bdi dir="ltr">{c.phone}</bdi>}>
        <LinkButton href={whatsApp(c.phone, `مرحباً ${c.name}، معك متجر ${STORE_NAME}.`)} external>
          واتساب
        </LinkButton>
        <LinkButton href="/admin/customers">كل العملاء</LinkButton>
      </PageHeader>
      <Tiles>
        <StatTile label="المشتريات" value={formatFils(c.spent)} />
        <StatTile label="الطلبات" value={count(c.orders)} />
        <StatTile label="متوسط الطلب" value={formatFils(kept ? Math.round(c.spent / kept) : 0)} />
        <StatTile label="ملغي أو مرتجع" value={count(c.lost)} />
      </Tiles>
      <Card title="آخر عنوان">
        <Facts rows={[["الإمارة", c.emirate], ["العنوان", c.address], ["أول طلب", dateOnly(c.first_at)]]} />
      </Card>
      <Card title="الطلبات">
        <OrderTable rows={c.history} columns={["units", "total", "status", "payment"]} />
      </Card>
    </Stack>
  );
}
