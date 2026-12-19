import { formatFils } from "@/domain/numbers";
import { changePercent, resolvePeriod } from "@/domain/periods";
import { salesByDay, salesByEmirate, salesTotals, topProducts } from "@/server/reports";
import { count, first, fullDay, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { BarList, Card, Columns, DownloadLink, Empty, Hint, PageHeader, PeriodPicker, Stack, StatTile, Table, Tiles } from "../../_ui/kit";
import { ProductName } from "../../_ui/ProductName";
import { SalesChart } from "../../_ui/SalesChart";

export const metadata = { title: "التقارير" };
const PATH = "/admin/reports";

export default async function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("reports");
  const sp = await searchParams;
  const period = resolvePeriod({ period: first(sp.period), from: first(sp.from), to: first(sp.to) });
  const [now, before, days, emirates, top] = await Promise.all([
    salesTotals(db, period),
    salesTotals(db, period.previous),
    salesByDay(db, period),
    salesByEmirate(db, period),
    topProducts(db, period, 20),
  ]);
  const tile = (label: string, key: keyof typeof now, show: (n: number) => string) => (
    <StatTile label={label} value={show(now[key])} change={changePercent(now[key], before[key])} />
  );
  const lostRate = now.received ? Math.round((now.lost / now.received) * 100) : 0;
  const nothing = <Empty>لا توجد مبيعات في هذه المدة.</Empty>;

  return (
    <Stack>
      <PageHeader title="التقارير" sub={`من ${fullDay(period.from)} إلى ${fullDay(period.to)}`}>
        <PeriodPicker path={PATH} period={period} />
        <DownloadLink path={withQuery(`${PATH}/export`, { from: period.from, to: period.to })}>تنزيل CSV</DownloadLink>
      </PageHeader>
      <Tiles>
        {tile("المبيعات بدون الشحن", "sales", formatFils)}
        {tile("الطلبات", "orders", count)}
        {tile("القطع المباعة", "units", count)}
        {tile("العملاء", "customers", count)}
        <StatTile label="خصومات الأكواد" value={formatFils(now.discounts)} />
        <StatTile label="طلبات ملغاة أو مرتجعة" value={`${count(now.lost)} (${lostRate}%)`} />
      </Tiles>
      <Card title="المبيعات اليومية">
        <SalesChart period={period} sales={days} />
      </Card>
      <Columns>
        <Card title="المبيعات حسب الإمارة">
          {emirates.length ? (
            <BarList rows={emirates.map((e) => ({ key: e.emirate, label: `${e.emirate} (${e.orders} طلب)`, value: e.sales, text: formatFils(e.sales) }))} />
          ) : (
            nothing
          )}
        </Card>
        <Card title="أكثر 20 منتجاً مبيعاً">
          {top.length ? (
            <Table
              head={["المنتج", "القطع", "المبيعات"]}
              rows={top.map((p) => ({ key: p.handle, cells: [<ProductName key="name" {...p} />, count(p.units), formatFils(p.sales)] }))}
            />
          ) : (
            nothing
          )}
        </Card>
      </Columns>
      <Hint>تُحسب المبيعات في يوم وصول الطلب بتوقيت الإمارات، بعد أكواد الخصم وبدون الطلبات الملغاة والمرتجعة. مبيعات كل منتج قبل كود الخصم.</Hint>
    </Stack>
  );
}
