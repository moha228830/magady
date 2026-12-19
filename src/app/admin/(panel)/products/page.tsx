import { BASE } from "@/lib/base-path";
import Link from "next/link";
import { productHref } from "@/lib/catalog";
import { getDb } from "@/server/db";
import { isStockFilter, listStock, LOW_STOCK, PRODUCTS_PER_PAGE } from "@/server/inventory";
import s from "../../admin.module.css";
import { ImportForm, PriceForm, StockForm } from "../../forms";
import { requireAdmin } from "../../session";
import { first, Pager, pageNumber, type SearchParams, withQuery } from "../../ui";

const TABS = [
  [undefined, "الكل"],
  ["uncounted", "من غير كمية"],
  ["low", `قرّب يخلص (${LOW_STOCK} أو أقل)`],
  ["out", "خلص"],
] as const;

const plain = (fils: number | null) => (fils == null ? "" : (fils / 100).toFixed(2).replace(/\.00$/, ""));

export default async function AdminProductsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const search = first(sp.q);
  const raw = first(sp.filter);
  const filter = isStockFilter(raw) ? raw : undefined;
  const page = pageNumber(sp.page);
  const { rows, total } = await listStock(await getDb(), { filter, search, page });

  return (
    <>
      <div className={s.head}>
        <h1>المنتجات</h1>
        <form action={`${BASE}/admin/products`} className={s.search} role="search">
          {filter && <input type="hidden" name="filter" value={filter} />}
          <input name="q" type="search" defaultValue={search} placeholder="اسم المنتج أو SKU" aria-label="بحث في المنتجات" />
          <button className={s.small}>بحث</button>
        </form>
      </div>
      <div className={s.cols}>
        <section className={s.card}>
          <nav className={s.tabs} aria-label="تصفية المخزون">
            {TABS.map(([key, label]) => (
              <Link key={label} href={withQuery("/admin/products", { filter: key, q: search })} aria-current={filter === key ? "page" : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          <p className={s.hint}>{total.toLocaleString("en-US")} منتج</p>
          {rows.length === 0 ? (
            <p className={s.empty}>مفيش منتجات هنا.</p>
          ) : (
            <table className={s.table}>
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>السعر، وقبل الخصم</th>
                  <th>محجوز</th>
                  <th>الكمية على الرف</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.handle}>
                    <td className={`${s.title} ${s.wide}`}>
                      <Link href={productHref(p.handle)} target="_blank">
                        {p.title}
                      </Link>
                      {p.sku && (
                        <span className={s.sub}>
                          <bdi>{p.sku}</bdi>
                        </span>
                      )}
                      {p.stock == null && <span className={s.sub}>{p.available ? "معروض كمتوفر من غير حد" : "معروض كغير متوفر"}</span>}
                    </td>
                    <td className={s.wide}>
                      <PriceForm
                        key={`${p.price_fils}:${p.compare_fils}`}
                        handle={p.handle}
                        title={p.title}
                        price={plain(p.price_fils)}
                        compare={p.compare_fils != null && p.compare_fils > (p.price_fils ?? 0) ? plain(p.compare_fils) : ""}
                      />
                    </td>
                    <td className={`${s.num} ${s.wide}`}>
                      <span className={s.phoneOnly}>محجوز: </span>
                      {p.reserved}
                    </td>
                    <td className={s.wide}>
                      <span className={s.phoneOnly}>الكمية على الرف</span>
                      <StockForm key={`${p.handle}:${p.stock}`} handle={p.handle} title={p.title} stock={p.stock} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Pager page={page} pages={Math.ceil(total / PRODUCTS_PER_PAGE)} href={(n) => withQuery("/admin/products", { filter, q: search, page: n })} />
        </section>

        <section className={s.card}>
          <h2>تحديث الكميات من Excel</h2>
          <p>
            1. <a href={`${BASE}/admin/products/export`} download>نزّل ملف المنتجات</a>
          </p>
          <p>2. اكتب الكميات في عمود quantity واحفظه بصيغة CSV UTF-8.</p>
          <p>3. ارفع الملف هنا:</p>
          <ImportForm />
          <p className={s.hint}>
            اكتب الكمية الموجودة فعلاً على الرف، ومعاها المحجوز للطلبات اللي لسه ما خرجتش. الصف اللي كميته فاضية مش هيتغيّر.
          </p>
        </section>
      </div>
    </>
  );
}
