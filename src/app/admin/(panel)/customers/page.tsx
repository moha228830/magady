import Link from "next/link";
import { formatFils } from "@/domain/numbers";
import { CUSTOMERS_PER_PAGE, isCustomerSort, listCustomers } from "@/server/customers";
import { count, dateOnly, first, pageNumber, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { Field } from "../../_ui/form";
import { Card, DownloadLink, Empty, FilterForm, PageHeader, Pager, Sub, Table } from "../../_ui/kit";

export const metadata = { title: "العملاء" };
const PATH = "/admin/customers";

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("customers");
  const sp = await searchParams;
  const search = first(sp.q);
  const raw = first(sp.sort);
  const sort = isCustomerSort(raw) ? raw : "recent";
  const page = pageNumber(sp.page);
  const { rows, total } = await listCustomers(db, { search, sort, page });
  return (
    <>
      <PageHeader title="العملاء" sub={`${count(total)} عميل`}>
        <DownloadLink path={`${PATH}/export`}>تنزيل CSV</DownloadLink>
      </PageHeader>
      <FilterForm path={PATH}>
        <Field label="بحث">
          <input name="q" type="search" defaultValue={search} placeholder="الاسم أو الجوال" />
        </Field>
        <Field label="الترتيب">
          <select name="sort" defaultValue={sort}>
            <option value="recent">الأحدث طلباً</option>
            <option value="spent">الأعلى شراءً</option>
            <option value="orders">الأكثر طلبات</option>
          </select>
        </Field>
      </FilterForm>
      <Card>
        {rows.length ? (
          <Table
            head={["العميل", "الإمارة", "الطلبات", "المشتريات", "آخر طلب"]}
            rows={rows.map((c) => ({
              key: c.phone,
              cells: [
                <span key="name">
                  <Link href={`${PATH}/${c.phone.slice(1)}`}>{c.name}</Link>
                  <Sub>
                    <bdi dir="ltr">{c.phone}</bdi>
                  </Sub>
                </span>,
                c.emirate,
                <span key="orders">
                  {c.orders}
                  {c.lost > 0 && <Sub>{c.lost} ملغي أو مرتجع</Sub>}
                </span>,
                formatFils(c.spent),
                dateOnly(c.last_at),
              ],
            }))}
          />
        ) : (
          <Empty>لا يوجد عملاء هنا بعد.</Empty>
        )}
        <Pager page={page} total={total} size={CUSTOMERS_PER_PAGE} href={(n) => withQuery(PATH, { q: search, sort, page: n })} />
      </Card>
    </>
  );
}
