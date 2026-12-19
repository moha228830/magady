import Link from "next/link";
import { formatFils } from "@/domain/numbers";
import { orderTotal } from "@/domain/order-status";
import type { OrderRow } from "@/server/admin-orders";
import { when } from "../_lib/format";
import { Badge, StatusBadge, Sub, Table } from "./kit";

const COLUMNS = {
  customer: { head: "العميل", cell: (o: OrderRow) => <span>{o.name}<Sub>{o.emirate}</Sub></span> },
  units: { head: "القطع", cell: (o: OrderRow) => o.units },
  total: {
    head: "الإجمالي",
    cell: (o: OrderRow) => (
      <span>
        {formatFils(orderTotal(o))}
        {o.shipping_fils == null && <Sub>بدون الشحن</Sub>}
      </span>
    ),
  },
  status: { head: "الحالة", cell: (o: OrderRow) => <StatusBadge status={o.status} /> },
  payment: {
    head: "التحصيل",
    cell: (o: OrderRow) =>
      o.payment_status === "paid" ? <Badge tone="good">محصّل</Badge> : o.status === "delivered" ? <Badge tone="warn">لم يُحصّل</Badge> : "—",
  },
};
type Column = keyof typeof COLUMNS;

export function OrderTable({ rows, columns }: { rows: OrderRow[]; columns: Column[] }) {
  return (
    <Table
      head={["الطلب", ...columns.map((c) => COLUMNS[c].head)]}
      rows={rows.map((o) => ({
        key: o.number,
        cells: [
          <span key="order">
            <Link href={`/admin/orders/${o.number}`}>
              <bdi>{o.number}</bdi>
            </Link>
            <Sub>{when(o.created_at)}</Sub>
          </span>,
          ...columns.map((c) => COLUMNS[c].cell(o)),
        ],
      }))}
    />
  );
}
