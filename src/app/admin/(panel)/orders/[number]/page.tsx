import Link from "next/link";
import { notFound } from "next/navigation";
import { STORE_NAME } from "@/domain/brand";
import { formatFils, plainFils } from "@/domain/numbers";
import { NEXT_STATUS, orderTotal, STATUS_LABELS } from "@/domain/order-status";
import { mayUse } from "@/domain/staff";
import { getOrder } from "@/server/admin-orders";
import { whatsApp, when } from "../../../_lib/format";
import { requireAdmin } from "../../../_lib/session";
import { ActionForm, Field, More } from "../../../_ui/form";
import { Badge, Card, Facts, Hint, LinkButton, Log, PageHeader, Split, Stack, StatusBadge, Table } from "../../../_ui/kit";
import { ProductName } from "../../../_ui/ProductName";
import { deliveryAction, noteAction, paidAction } from "../actions";
import { DeliveryFields } from "../DeliveryFields";
import { OrderSteps } from "./OrderSteps";
import { OrderSums } from "./OrderSums";

const EVENTS = { ...STATUS_LABELS, pending: "وصول الطلب", paid: "استلام المبلغ", note: "ملاحظة" };
type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: `طلب ${(await params).number}` };
}

export default async function OrderPage({ params }: Props) {
  const { db, me } = await requireAdmin("orders");
  const o = await getOrder(db, (await params).number);
  if (!o) notFound();
  const open = NEXT_STATUS[o.status].length > 0;
  const hello = `مرحباً ${o.name}، معك متجر ${STORE_NAME} بخصوص طلبك رقم ${o.number}.`;

  return (
    <>
      <PageHeader
        title={
          <>
            طلب <bdi>{o.number}</bdi> <StatusBadge status={o.status} />
          </>
        }
        sub={when(o.created_at)}
      >
        <LinkButton href={whatsApp(o.phone, hello)} external>
          واتساب العميل
        </LinkButton>
        <LinkButton href={`/admin/orders/${o.number}/print`}>بيان للطباعة</LinkButton>
        <LinkButton href={`/admin/orders/new?from=${o.number}`}>نسخ كطلب جديد</LinkButton>
        <LinkButton href="/admin/orders">كل الطلبات</LinkButton>
      </PageHeader>
      <Split>
        <Stack>
          <Card title="المنتجات">
            <Table
              head={["المنتج", "الكمية", "السعر", "الإجمالي"]}
              rows={o.items.map((i) => ({
                key: i.handle,
                cells: [
                  <ProductName
                    key="name"
                    {...i}
                    plain={!mayUse(me.role, "catalog")}
                    sub={
                      <>
                        {i.sku && <bdi>{i.sku}</bdi>}
                        {i.stock != null && open && ` · على الرف: ${i.stock}`}
                      </>
                    }
                  />,
                  i.qty,
                  formatFils(i.unit_fils),
                  formatFils(i.unit_fils * i.qty),
                ],
              }))}
            />
            <OrderSums order={o} />
          </Card>
          <Card title="سجل الطلب">
            <Log
              rows={o.events.map((e, i) => ({
                key: String(i),
                title: `${EVENTS[e.what]}${e.note && `: ${e.note}`}`,
                sub: when(e.at),
              }))}
            />
          </Card>
        </Stack>
        <Stack>
          {open && (
            <Card title="الخطوة التالية">
              <OrderSteps key={o.status} number={o.number} status={o.status} shipping={plainFils(o.shipping_fils)} />
            </Card>
          )}
          {o.status === "delivered" && (
            <Card title="التحصيل">
              {o.payment_status === "paid" ? (
                <Badge tone="good">تم استلام المبلغ</Badge>
              ) : (
                <ActionForm action={paidAction} hidden={{ number: o.number }} submit="استلمت المبلغ">
                  <Hint>اضغط بعد أن يصلك {formatFils(orderTotal(o))} من شركة الشحن.</Hint>
                </ActionForm>
              )}
            </Card>
          )}
          <Card title="العميل" aside={<Link href={`/admin/customers/${o.phone.slice(1)}`}>كل طلباته</Link>}>
            <Facts
              rows={[
                ["الاسم", o.name],
                ["الجوال", <a key="tel" href={`tel:${o.phone}`}><bdi dir="ltr">{o.phone}</bdi></a>],
                ["الإمارة", o.emirate],
                ["العنوان", o.address],
                ["ملاحظات", o.notes],
              ]}
            />
            {(o.status === "pending" || o.status === "confirmed") && (
              <More title="تعديل بيانات التوصيل">
                <ActionForm action={deliveryAction} hidden={{ number: o.number }} submit="حفظ البيانات">
                  <DeliveryFields value={o} />
                </ActionForm>
              </More>
            )}
          </Card>
          <Card title="ملاحظة داخلية">
            <ActionForm action={noteAction} hidden={{ number: o.number }} submit="إضافة" look="plain">
              <Field label="الملاحظة" hint="لا تظهر للعميل.">
                <textarea key={o.events.length} name="note" rows={2} maxLength={500} />
              </Field>
            </ActionForm>
          </Card>
        </Stack>
      </Split>
    </>
  );
}
