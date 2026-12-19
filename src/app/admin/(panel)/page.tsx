import Link from "next/link";
import { formatFils } from "@/domain/numbers";
import { STATUS_LABELS, type OrderStatus } from "@/domain/order-status";
import { changePercent, resolvePeriod } from "@/domain/periods";
import { listOrders, orderTotals } from "@/server/admin-orders";
import { ordersByStatus, salesByDay, salesTotals, stockHealth, topProducts } from "@/server/reports";
import { count, first, fullDay, type SearchParams } from "../_lib/format";
import { requireAdmin } from "../_lib/session";
import { BarList, Card, Columns, Empty, Facts, PageHeader, PeriodPicker, Stack, StatTile, Tiles } from "../_ui/kit";
import { OrderTable } from "../_ui/OrderTable";
import { ProductName } from "../_ui/ProductName";
import { SalesChart } from "../_ui/SalesChart";

export default async function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("reports");
  const sp = await searchParams;
  const period = resolvePeriod({ period: first(sp.period), from: first(sp.from), to: first(sp.to) });
  const [now, before, days, statuses, top, stock, recent, all] = await Promise.all([
    salesTotals(db, period),
    salesTotals(db, period.previous),
    salesByDay(db, period),
    ordersByStatus(db, period),
    topProducts(db, period, 5),
    stockHealth(db),
    listOrders(db, { page: 1 }),
    orderTotals(db),
  ]);
  const average = (t: typeof now) => (t.orders ? Math.round(t.sales / t.orders) : 0);
  const stockLink = (filter: string, n: number) => <Link href={`/admin/products?filter=${filter}`}>{count(n)} منتج</Link>;

  return (
    <Stack>
      <PageHeader title="نظرة عامة" sub={`من ${fullDay(period.from)} إلى ${fullDay(period.to)}`}>
        <PeriodPicker path="/admin" period={period} />
      </PageHeader>
      <Tiles>
        <StatTile label="المبيعات بدون الشحن" value={formatFils(now.sales)} change={changePercent(now.sales, before.sales)} />
        <StatTile label="الطلبات" value={count(now.orders)} change={changePercent(now.orders, before.orders)} />
        <StatTile label="متوسط الطلب" value={formatFils(average(now))} change={changePercent(average(now), average(before))} />
        <StatTile label="مبالغ لم تُحصّل" value={formatFils(all.due)} href="/admin/orders?due=1" />
      </Tiles>
      <Card title="المبيعات اليومية">
        <SalesChart period={period} sales={days} />
      </Card>
      <Columns>
        <Card title="الطلبات حسب الحالة" aside={<Link href="/admin/orders">كل الطلبات</Link>}>
          {statuses.length ? (
            <BarList
              rows={(Object.keys(STATUS_LABELS) as OrderStatus[]).map((k) => {
                const n = statuses.find((r) => r.status === k)?.n ?? 0;
                return { key: k, label: STATUS_LABELS[k], value: n, text: count(n) };
              })}
            />
          ) : (
            <Empty>لا توجد طلبات في هذه المدة.</Empty>
          )}
        </Card>
        <Card title="الأكثر مبيعاً" aside={<Link href="/admin/reports">التقارير</Link>}>
          {top.length ? (
            <BarList
              rows={top.map((p) => ({ key: p.handle, label: <ProductName {...p} sub={`${p.units} قطعة`} />, value: p.sales, text: formatFils(p.sales) }))}
            />
          ) : (
            <Empty>لا توجد مبيعات في هذه المدة.</Empty>
          )}
        </Card>
      </Columns>
      <Card title="أحدث الطلبات" aside={<Link href="/admin/orders">كل الطلبات</Link>}>
        {recent.rows.length ? (
          <OrderTable rows={recent.rows.slice(0, 6)} columns={["customer", "total", "status"]} />
        ) : (
          <Empty>لم يصل أي طلب بعد.</Empty>
        )}
      </Card>
      <Card title="حالة المخزون">
        <Facts
          rows={[
            ["نفد من المخزون", stockLink("out", stock.out)],
            ["أوشك على النفاد", stockLink("low", stock.low)],
            ["بدون كمية مسجّلة", stockLink("uncounted", stock.uncounted)],
            ["مخفي من المتجر", stockLink("hidden", stock.hidden)],
          ]}
        />
      </Card>
    </Stack>
  );
}
