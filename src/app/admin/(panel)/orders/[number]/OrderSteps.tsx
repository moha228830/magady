import type { OrderStatus } from "@/domain/order-status";
import { ActionForm, Check, Field, More } from "../../../_ui/form";
import { Hint } from "../../../_ui/kit";
import { statusAction } from "../actions";

/** What the merchant can do with an order in its current status. */
export function OrderSteps({ number, status, shipping }: { number: string; status: OrderStatus; shipping: string }) {
  const step = (to: OrderStatus, submit: string) => ({ action: statusAction, hidden: { number, from: status, to }, submit });
  const cancel = (
    <More title="إلغاء الطلب">
      <ActionForm {...step("cancelled", "تأكيد الإلغاء")} look="danger">
        <Field label="سبب الإلغاء (اختياري)">
          <input name="note" maxLength={300} />
        </Field>
        <Hint>تعود الكميات المحجوزة متاحة للبيع. الإلغاء نهائي.</Hint>
      </ActionForm>
    </More>
  );
  if (status === "pending")
    return (
      <>
        <ActionForm {...step("confirmed", "تأكيد الطلب")}>
          <Field label="رسوم الشحن (درهم)" hint="اتصل بالعميل واتفق معه على الإجمالي قبل التأكيد.">
            <input name="shipping" inputMode="decimal" dir="ltr" defaultValue={shipping} placeholder="25" />
          </Field>
        </ActionForm>
        {cancel}
      </>
    );
  if (status === "confirmed")
    return (
      <>
        <ActionForm {...step("shipped", "خرج للتوصيل")}>
          <Hint>تُخصم الكميات من المخزون.</Hint>
        </ActionForm>
        {cancel}
      </>
    );
  if (status === "shipped")
    return (
      <>
        <ActionForm {...step("delivered", "تم التوصيل")} />
        <More title="العميل رفض الاستلام">
          <ActionForm {...step("returned", "تسجيل الرجوع")} look="danger">
            <Check name="restock" label="المنتجات سليمة، أعدها إلى المخزون" />
            <Field label="ملاحظة (اختياري)">
              <input name="note" maxLength={300} />
            </Field>
          </ActionForm>
        </More>
      </>
    );
  return null;
}
