import { EMIRATES } from "@/domain/order-input";
import { STATUS_LABELS, type OrderStatus } from "@/domain/order-status";
import { listOrders, ORDERS_PER_PAGE, orderTotals } from "@/server/admin-orders";
import { count, first, pageNumber, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { Field } from "../../_ui/form";
import { Card, DownloadLink, Empty, FilterForm, LinkButton, PageHeader, Pager, Tabs } from "../../_ui/kit";
import { OrderTable } from "../../_ui/OrderTable";
import { orderQuery, readOrderFilter } from "./query";

export const metadata = { title: "الطلبات" };
const PATH = "/admin/orders";

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("orders");
  const sp = await searchParams;
  const filter = readOrderFilter((k) => first(sp[k]));
  const query = orderQuery(filter);
  const page = pageNumber(sp.page);
  const [{ rows, total }, { counts }] = await Promise.all([listOrders(db, { ...filter, page }), orderTotals(db)]);
  const tab = (over: object) => withQuery(PATH, { ...query, status: undefined, due: undefined, ...over });

  return (
    <>
      <PageHeader title="الطلبات" sub={`${count(total)} طلب`}>
        <LinkButton href={`${PATH}/new`}>طلب جديد</LinkButton>
        <DownloadLink path={withQuery(`${PATH}/export`, query)}>تنزيل CSV</DownloadLink>
      </PageHeader>
      <Tabs
        label="حالة الطلب"
        items={[
          { title: "الكل", href: tab({}), on: !filter.status && !filter.due },
          ...(Object.keys(STATUS_LABELS) as OrderStatus[]).map((k) => ({
            title: STATUS_LABELS[k], href: tab({ status: k }), on: filter.status === k, count: counts[k] ?? 0,
          })),
          { title: "لم يُحصّل", href: tab({ due: 1 }), on: !!filter.due },
        ]}
      />
      <FilterForm path={PATH} keep={{ status: query.status, due: query.due }}>
        <Field label="بحث">
          <input name="q" type="search" defaultValue={filter.search} placeholder="رقم الطلب أو الاسم أو الجوال" />
        </Field>
        <Field label="الإمارة">
          <select name="emirate" defaultValue={filter.emirate ?? ""}>
            <option value="">الكل</option>
            {EMIRATES.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </Field>
        <Field label="من يوم">
          <input name="from" type="date" defaultValue={filter.from ?? ""} />
        </Field>
        <Field label="إلى يوم">
          <input name="to" type="date" defaultValue={filter.to ?? ""} />
        </Field>
      </FilterForm>
      <Card>
        {rows.length ? (
          <OrderTable rows={rows} columns={["customer", "units", "total", "status", "payment"]} />
        ) : (
          <Empty>لا توجد طلبات بهذه المواصفات.</Empty>
        )}
        <Pager page={page} total={total} size={ORDERS_PER_PAGE} href={(n) => withQuery(PATH, { ...query, page: n })} />
      </Card>
    </>
  );
}
