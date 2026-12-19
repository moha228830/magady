"use client";

import Image from "next/image";
import { Link, useT } from "@/i18n/client";
import { cart, MAX_QTY, money, type CartItemData, type CartLine } from "./cart-store";
import { CartIcon, CloseIcon } from "./icons";
import s from "./cart.module.css";
import { QtyInput } from "./QtyInput";
import { loaderFor } from "./shopify-image";

export type CartRow = { line: CartLine; data: CartItemData | null };

/** One list of cart lines, used by the drawer (compact) and the cart page. */
export function CartLines({
  items,
  loading,
  compact = false,
  onNavigate,
}: {
  items: CartRow[];
  loading: boolean;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const t = useT();
  return (
    <ul className={`${s.lines} ${compact ? s.compact : ""}`}>
      {items.map(({ line, data }) => {
        const gone = !loading && !data;
        const soldOut = !!data && !data.available;
        const title = data?.title ?? (loading ? "…" : line.h);
        return (
          <li key={line.h} className={`${s.line} ${gone || soldOut ? s.lineOff : ""}`}>
            <div className={s.thumb}>
              {data?.image ? (
                <Image src={data.image} loader={loaderFor(data.image)} alt="" fill sizes="90px" className={s.thumbImg} />
              ) : (
                <CartIcon />
              )}
            </div>
            <div className={s.lineInfo}>
              {data ? (
                <Link href={data.href} className={s.lineTitle} onClick={onNavigate}>
                  {title}
                </Link>
              ) : (
                <span className={s.lineTitle}>{title}</span>
              )}
              {data?.vendor && !compact && <span className={s.lineVendor}>{data.vendor}</span>}
              {data?.price != null && (
                <span className={s.linePrice}>
                  {money(data.price, t)}
                  {data.compareAt && <s>{money(data.compareAt, t)}</s>}
                </span>
              )}
              {soldOut && <span className={s.lineWarn}>{t("نفد من المخزون، لن يُحسب في الطلب")}</span>}
              {data?.available && data.left != null && line.q > data.left && (
                <span className={s.lineWarn}>{t("المتاح {n} فقط، قلّل الكمية", { n: data.left })}</span>
              )}
              {gone && <span className={s.lineWarn}>{t("هذا المنتج لم يعد متاحاً")}</span>}
              <div className={s.lineActions}>
                <div className={s.stepper}>
                  <button
                    type="button"
                    onClick={() => cart.setQty(line.h, line.q - 1)}
                    disabled={line.q <= 1}
                    aria-label={t("تقليل كمية {title}", { title })}
                  >
                    −
                  </button>
                  <QtyInput qty={line.q} onChange={(n) => cart.setQty(line.h, n)} label={t("كمية {title}", { title })} />
                  <button
                    type="button"
                    onClick={() => cart.setQty(line.h, line.q + 1)}
                    disabled={line.q >= MAX_QTY}
                    aria-label={t("زيادة كمية {title}", { title })}
                  >
                    +
                  </button>
                </div>
                <button type="button" className={s.remove} onClick={() => cart.remove(line.h)} aria-label={t("حذف {title} من السلة", { title })}>
                  <CloseIcon />
                  {!compact && <span>{t("حذف")}</span>}
                </button>
              </div>
            </div>
            {!compact && data?.price != null && !soldOut && (
              <span className={s.lineTotal}>{money(data.price * line.q, t)}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function EmptyCart({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT();
  return (
    <div className={s.empty}>
      <CartIcon />
      <p>{t("عربة التسوق فارغة")}</p>
      <Link href="/collections/all" className={s.primary} onClick={onNavigate}>
        {t("العودة إلى المتجر")}
      </Link>
    </div>
  );
}
