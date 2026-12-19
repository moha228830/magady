import { eachDay, type Period } from "@/domain/periods";
import { formatFils } from "@/domain/numbers";
import type { DaySales } from "@/server/reports";
import { dayLabel } from "../_lib/format";
import { More } from "./form";
import { Table } from "./kit";
import { TrendChart } from "./TrendChart";

/** Sales per day, with the same numbers as a table for anyone who cannot read the curve. */
export function SalesChart({ period, sales }: { period: Period; sales: DaySales[] }) {
  const byDay = new Map(sales.map((d) => [d.day, d]));
  const days = eachDay(period).map((day) => byDay.get(day) ?? { day, sales: 0, orders: 0 });
  return (
    <>
      <TrendChart
        label={`المبيعات اليومية من ${period.from} إلى ${period.to}`}
        points={days.map((d) => ({
          label: dayLabel(d.day),
          value: d.sales / 100,
          text: formatFils(d.sales),
          note: `الطلبات: ${d.orders}`,
        }))}
      />
      <More title="عرض كجدول">
        <Table
          head={["اليوم", "المبيعات", "الطلبات"]}
          rows={days.toReversed().map((d) => ({ key: d.day, cells: [dayLabel(d.day), formatFils(d.sales), d.orders] }))}
        />
      </More>
    </>
  );
}
