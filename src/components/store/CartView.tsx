"use client";

import { Link, useT } from "@/i18n/client";
import { cart, money, shippingNote, useCartItems, useCartLines } from "./cart-store";
import { CartLines, EmptyCart } from "./CartLines";
import s from "./cart.module.css";

/** Full cart page (/cart). */
export function CartView() {
  const t = useT();
  const lines = useCartLines();
  const { items, loading, subtotal, savings, buyableCount, buyableQty, shipping } = useCartItems(lines);

  if (!lines.length) return <EmptyCart />;
  return (
    <div className={s.page}>
      <section className={s.pageLines} aria-label={t("المنتجات في السلة")}>
        <div className={s.pageLinesHead}>
          <span>{t("المنتج")}</span>
          <span>{t("الإجمالي")}</span>
        </div>
        <CartLines items={items} loading={loading} />
        <div className={s.pageLinesFoot}>
          <Link href="/collections/all" className={s.textLink}>
            {t("متابعة التسوق")}
          </Link>
          <button type="button" className={s.textLink} onClick={() => cart.clear()}>
            {t("إفراغ السلة")}
          </button>
        </div>
      </section>
      <aside className={s.summary} aria-label={t("ملخص الطلب")}>
        <h2>{t("ملخص الطلب")}</h2>
        <div className={s.totalRow}>
          <span>{t("عدد المنتجات")}</span>
          <span>{loading ? "…" : buyableQty}</span>
        </div>
        {savings > 0 && (
          <div className={`${s.totalRow} ${s.saving}`}>
            <span>{t("وفّرت")}</span>
            <span>{money(savings, t)}</span>
          </div>
        )}
        <div className={`${s.totalRow} ${s.grand}`}>
          <span>{t("المجموع الفرعي")}</span>
          <strong>{loading ? "…" : money(subtotal, t)}</strong>
        </div>
        <p className={s.note}>{shippingNote(shipping, t)}</p>
        <Link
          href="/checkout"
          className={`${s.primary} ${buyableCount ? "" : s.disabled}`}
          aria-disabled={!buyableCount}
          onClick={(e) => !buyableCount && e.preventDefault()}
        >
          {t("إتمام الطلب")}
        </Link>
      </aside>
    </div>
  );
}
