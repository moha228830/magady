import { getLocale, getT } from "@/i18n/server";
import { localeHref } from "@/domain/locale";
import { translator } from "@/i18n/translate";
import { BASE } from "@/lib/base-path";
import { Link } from "@/i18n/client";
import { type ListQuery, type ListResult, SORTS, toProduct } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { ProductGrid, ViewSwitch } from "./ProductGrid";
import { SortSelect } from "./SortSelect";
import s from "./listing.module.css";

type Crumb = { title: string; href?: string };

/** Heading band shared by collection, search and product pages (source: "unified page heading"). */
export async function PageHeading({ title, crumbs, count }: { title: string; crumbs: Crumb[]; count?: number }) {
  const t = await getT();
  return (
    <div className={s.heading}>
      <div className={`sv-container ${s.headingInner}`}>
        <Breadcrumbs crumbs={crumbs} />
        <h1 className={s.title}>{title}</h1>
        {count != null && <span className={s.count}>{t("{n} منتج", { n: count.toLocaleString("en-US") })}</span>}
      </div>
    </div>
  );
}

export async function Breadcrumbs({ crumbs, className = "" }: { crumbs: Crumb[]; className?: string }) {
  const t = await getT();
  return (
    <nav className={`${s.bc} ${className}`} aria-label={t("مسار التنقل")}>
      <Link href="/" className={s.bcHome}>
        {t("الرئيسية")}
      </Link>
      {crumbs.map((c, i) => (
        <span key={i} className={s.bcItem}>
          <span className={s.bcSep} aria-hidden="true">
            ›
          </span>
          {c.href ? <Link href={c.href}>{c.title}</Link> : <span aria-current="page">{c.title}</span>}
        </span>
      ))}
    </nav>
  );
}

const isFiltered = (q: ListQuery) => q.inStock || Boolean(q.animal || q.vendor) || q.min != null || q.max != null;

/** Build a listing URL from the current query plus changes; page resets unless set. */
function hrefWith(basePath: string, q: ListQuery, extra: Record<string, string>, change: Partial<Record<string, string | null>>) {
  const params = new URLSearchParams(extra);
  const state: Record<string, string | null> = {
    sort: q.sort === "featured" ? null : q.sort,
    stock: q.inStock ? "1" : null,
    animal: q.animal,
    vendor: q.vendor,
    min: q.min == null ? null : String(q.min),
    max: q.max == null ? null : String(q.max),
    page: null,
    ...change,
  };
  for (const [k, v] of Object.entries(state)) if (v) params.set(k, v);
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function FilterLink({ href, on, label, count }: { href: string; on: boolean; label: string; count: number }) {
  return (
    <li>
      <Link href={href} className={`${s.filterLink} ${on ? s.filterOn : ""}`} aria-current={on ? "true" : undefined} scroll={false}>
        <span className={s.check} aria-hidden="true" />
        <span>
          {label} <span className={s.filterCount}>({count})</span>
        </span>
      </Link>
    </li>
  );
}

async function Filters({ result, q, basePath, extra }: { result: ListResult; q: ListQuery; basePath: string; extra: Record<string, string> }) {
  const locale = await getLocale();
  const t = translator(locale);
  const url = (change: Partial<Record<string, string | null>>) => hrefWith(basePath, q, extra, change);
  const active = isFiltered(q);
  const vendor = (v: { name: string; count: number }) => (
    <FilterLink
      key={v.name}
      href={url({ vendor: q.vendor === v.name ? null : v.name })}
      on={q.vendor === v.name}
      label={v.name}
      count={v.count}
    />
  );
  return (
    <>
      {active && (
        <Link className={s.clear} href={url({ stock: null, animal: null, vendor: null, min: null, max: null })} scroll={false}>
          {t("مسح الكل")}
        </Link>
      )}
      <div className={s.widget}>
        <h2 className={s.widgetTitle}>{t("التوفر")}</h2>
        <ul className={s.filterList}>
          <FilterLink href={url({ stock: q.inStock ? null : "1" })} on={q.inStock} label={t("متوفر")} count={result.facets.inStock} />
        </ul>
      </div>
      <form className={s.widget} action={BASE + localeHref(locale, basePath)} key={`${q.min}-${q.max}`}>
        <h2 className={s.widgetTitle}>{t("السعر (درهم)")}</h2>
        {[...new URLSearchParams(url({ min: null, max: null }).split("?")[1] ?? "")].map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <div className={s.priceRow}>
          <input name="min" type="number" min={0} step="any" inputMode="decimal" defaultValue={q.min ?? ""} placeholder={t("من")} aria-label={t("أقل سعر")} />
          <input name="max" type="number" min={0} step="any" inputMode="decimal" defaultValue={q.max ?? ""} placeholder={t("إلى")} aria-label={t("أعلى سعر")} />
          <button>{t("تطبيق")}</button>
        </div>
      </form>
      {result.facets.animals.length > 0 && (
        <div className={s.widget}>
          <h2 className={s.widgetTitle}>{t("نوع الحيوان")}</h2>
          <ul className={s.filterList}>
            {result.facets.animals.map((a) => (
              <FilterLink
                key={a.tag}
                href={url({ animal: q.animal === a.tag ? null : a.tag })}
                on={q.animal === a.tag}
                label={t(a.label)}
                count={a.count}
              />
            ))}
          </ul>
        </div>
      )}
      {result.facets.vendors.length > 1 && (
        <div className={s.widget}>
          <h2 className={s.widgetTitle}>{t("العلامة التجارية")}</h2>
          <ul className={s.filterList}>
            {result.facets.vendors.slice(0, 12).map(vendor)}
          </ul>
          {result.facets.vendors.length > 12 && (
            <details open={result.facets.vendors.slice(12).some((v) => v.name === q.vendor)}>
              <summary className={s.moreVendors}>{t("علامات أكثر")}</summary>
              <ul className={s.filterList}>{result.facets.vendors.slice(12).map(vendor)}</ul>
            </details>
          )}
        </div>
      )}
    </>
  );
}

async function Pagination({ result, q, basePath, extra }: { result: ListResult; q: ListQuery; basePath: string; extra: Record<string, string> }) {
  const t = await getT();
  if (result.pages <= 1) return null;
  const url = (p: number) => hrefWith(basePath, q, extra, { page: p > 1 ? String(p) : null });
  const nums = new Set([1, result.pages, result.page - 1, result.page, result.page + 1]);
  const list = [...nums].filter((n) => n >= 1 && n <= result.pages).sort((a, b) => a - b);
  return (
    <nav className={s.pagination} aria-label={t("الصفحات")}>
      {result.page > 1 && (
        <Link className={s.pageBtn} href={url(result.page - 1)} aria-label={t("الصفحة السابقة")}>
          ›
        </Link>
      )}
      {list.map((n, i) => (
        <span key={n} className={s.pageGroup}>
          {i > 0 && n - list[i - 1] > 1 && <span className={s.gap}>…</span>}
          {n === result.page ? (
            <span className={`${s.pageBtn} ${s.pageOn}`} aria-current="page">
              {n}
            </span>
          ) : (
            <Link className={s.pageBtn} href={url(n)}>
              {n}
            </Link>
          )}
        </span>
      ))}
      {result.page < result.pages && (
        <Link className={`${s.pageBtn} ${s.next}`} href={url(result.page + 1)}>
          {t("الصفحة التالية")}
        </Link>
      )}
    </nav>
  );
}

export async function Listing({
  result,
  q,
  basePath,
  extra = {},
  empty,
}: {
  result: ListResult;
  q: ListQuery;
  basePath: string;
  extra?: Record<string, string>;
  empty: React.ReactNode;
}) {
  const locale = await getLocale();
  const t = translator(locale);
  const hasFacets = result.total > 0 || isFiltered(q);
  const activeCount = Number(q.min != null || q.max != null) + Number(q.inStock) + Number(Boolean(q.animal)) + Number(Boolean(q.vendor));
  return (
    <div className={`sv-container ${s.shop}`}>
      {hasFacets && (
        <aside className={s.sidebar} aria-label={t("تصفية المنتجات")}>
          <div className={s.filterDesktop}>
            <Filters result={result} q={q} basePath={basePath} extra={extra} />
          </div>
          <details className={s.filterDrawer}>
            <summary className={s.filterToggle}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              {t("تصفية")}
              {activeCount > 0 && <span className={s.activeBadge}>{activeCount}</span>}
            </summary>
            <div className={s.filterBody}>
              <Filters result={result} q={q} basePath={basePath} extra={extra} />
            </div>
          </details>
        </aside>
      )}
      <div className={s.content}>
        {result.total > 0 && (
          <div className={s.toolbar}>
            <p className={s.showing}>
              {t("عرض {from}–{to} من {total} منتج", {
                from: ((result.page - 1) * 20 + 1).toLocaleString("en-US"),
                to: Math.min(result.page * 20, result.total).toLocaleString("en-US"),
                total: result.total.toLocaleString("en-US"),
              })}
            </p>
            <ViewSwitch />
            <SortSelect
              value={q.sort}
              options={SORTS.map((o) => ({ value: o.value, label: o.label, href: hrefWith(basePath, q, extra, { sort: o.value === "featured" ? null : o.value }) }))}
            />
          </div>
        )}
        {result.items.length > 0 ? (
          <ProductGrid>
            {result.items.map((c) => (
              <ProductCard key={c.h} product={toProduct(c, locale)} />
            ))}
          </ProductGrid>
        ) : (
          <div className={s.empty}>{empty}</div>
        )}
        <Pagination result={result} q={q} basePath={basePath} extra={extra} />
      </div>
    </div>
  );
}
