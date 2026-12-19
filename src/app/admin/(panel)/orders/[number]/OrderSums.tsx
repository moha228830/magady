import { formatFils } from "@/domain/numbers";
import { orderTotal } from "@/domain/order-status";
import type { AdminOrder } from "@/server/admin-orders";
import { Totals } from "../../../_ui/kit";

export function OrderSums({ order: o }: { order: AdminOrder }) {
  return (
    <Totals
      rows={[
        ["المجموع الفرعي", formatFils(o.subtotal_fils)],
        ...(o.discount_fils > 0 ? [[`خصم (${o.discount_code})`, `− ${formatFils(o.discount_fils)}`] as [string, string]] : []),
        ["الشحن", o.shipping_fils == null ? "لم يُحدَّد بعد" : formatFils(o.shipping_fils)],
        ["المطلوب عند الاستلام", formatFils(orderTotal(o))],
      ]}
    />
  );
}
