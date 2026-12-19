import { randomUUID } from "node:crypto";
import { getOrder } from "@/server/admin-orders";
import { getProductRows, getShippingFils } from "@/server/orders";
import { first, type SearchParams } from "../../../_lib/format";
import { requireAdmin } from "../../../_lib/session";
import { ActionForm, Field } from "../../../_ui/form";
import { Card, LinkButton, PageHeader, Split, Stack } from "../../../_ui/kit";
import { DeliveryFields } from "../DeliveryFields";
import { createOrderAction } from "./actions";
import { OrderKey } from "./OrderKey";
import { OrderLines } from "./OrderLines";

export const metadata = { title: "طلب جديد" };

/** `?from=SV-…` starts with a copy of that order, at today's prices. */
export default async function NewOrderPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("orders");
  const from = first((await searchParams).from);
  const [old, shipping] = await Promise.all([from ? getOrder(db, from) : null, getShippingFils(db)]);
  const items = old?.items ?? [];
  const today = new Map((await getProductRows(db, items.map((i) => i.handle))).map((p) => [p.handle, p]));
  const lines = items.flatMap((i) => {
    const product = today.get(i.handle);
    return product?.available ? [{ product, qty: i.qty }] : [];
  });
  return (
    <>
      <PageHeader title="طلب جديد" sub={old ? `نسخة من الطلب ${old.number} بأسعار اليوم` : "لطلبات الهاتف والواتساب"}>
        <LinkButton href="/admin/orders">كل الطلبات</LinkButton>
      </PageHeader>
      <ActionForm action={createOrderAction} submit="تسجيل الطلب">
        <OrderKey fresh={randomUUID()} />
        <Split>
          <Card title="المنتجات">
            <OrderLines start={lines} shipping={shipping} />
          </Card>
          <Card title="التوصيل">
            <Stack>
              <DeliveryFields value={old ?? undefined} />
              <Field label="كود الخصم (اختياري)">
                <input name="code" dir="ltr" maxLength={40} autoComplete="off" />
              </Field>
            </Stack>
          </Card>
        </Split>
      </ActionForm>
    </>
  );
}
