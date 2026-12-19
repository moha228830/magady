"use client";

import { useRouter, useT } from "@/i18n/client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { STORE_NAME } from "@/domain/brand";
import { whatsappUrl, type Contacts } from "@/domain/contacts";
import { cart, MAX_QTY } from "./cart-store";
import { CartIcon, HeartIcon, WhatsAppIcon } from "./icons";
import { useWishlist } from "./ProductCard";
import { QtyInput } from "./QtyInput";
import { loaderFor } from "./shopify-image";
import s from "./product-page.module.css";

function Quantity({ title, qty, onChange }: { title: string; qty: number; onChange: (n: number) => void }) {
  const t = useT();
  const set = (n: number) => onChange(Math.min(MAX_QTY, Math.max(1, n || 1)));
  return (
    <div className={s.qty}>
      <button type="button" onClick={() => set(qty - 1)} aria-label={t("تقليل الكمية لـ {title}", { title })}>
        −
      </button>
      <QtyInput qty={qty} onChange={set} label={t("الكمية")} />
      <button type="button" onClick={() => set(qty + 1)} aria-label={t("زيادة الكمية لـ {title}", { title })}>
        +
      </button>
    </div>
  );
}

/** Quantity, add to cart, buy now, and a direct WhatsApp order as a fallback. */
export function OrderBox({
  handle,
  title,
  sku,
  available,
  price,
  image,
  contacts,
}: {
  handle: string;
  title: string;
  sku: string;
  available: boolean;
  price: string;
  image: string | null;
  contacts: Contacts;
}) {
  const t = useT();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [wished, toggleWish] = useWishlist(handle);
  const text = [t("مرحباً {store}، أريد طلب:", { store: STORE_NAME }), title, sku ? `SKU: ${sku}` : "", t("الكمية: {n}", { n: qty })]
    .filter(Boolean)
    .join("\n");
  const chat = whatsappUrl(contacts, text);
  const box = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const o = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting), {
      rootMargin: "0px 0px 100000px", // below the screen still counts as seen: only scrolling past it shows the bar
    });
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  return (
    <div className={s.order} ref={box}>
      {available && <Quantity title={title} qty={qty} onChange={setQty} />}
      {available ? (
        <button type="button" className={s.orderBtn} onClick={() => cart.add(handle, qty)}>
          <CartIcon />
          {t("أضف إلى السلة")}
        </button>
      ) : (
        <span className={`${s.orderBtn} ${s.soldOut}`} aria-disabled="true">
          {t("غير متوفر حالياً")}
        </span>
      )}
      <button
        type="button"
        className={`${s.wish} ${wished ? s.wished : ""}`}
        onClick={toggleWish}
        aria-pressed={wished}
        aria-label={t(wished ? "إزالة من قائمة الأمنيات" : "أضف إلى قائمة الأمنيات")}
      >
        <HeartIcon />
      </button>
      {available && (
        <div className={s.buyRow}>
          <button
            type="button"
            className={s.buyNow}
            onClick={() => {
              cart.add(handle, qty, false);
              router.push("/checkout");
            }}
          >
            {t("اشترِ الآن")}
          </button>
          {chat && (
            <a className={s.waLink} href={chat} target="_blank" rel="noopener">
              <WhatsAppIcon />
              {t("أو اطلب عبر واتساب")}
            </a>
          )}
        </div>
      )}
      {available && (
        <div className={s.bar} hidden={!passed}>
          {image && <Image src={image} loader={loaderFor(image)} alt="" width={60} height={60} />}
          <bdi className={s.barTitle}>{title}</bdi>
          <span className={s.barPrice}>{price}</span>
          <Quantity title={title} qty={qty} onChange={setQty} />
          <button type="button" className={s.orderBtn} onClick={() => cart.add(handle, qty)}>
            {t("أضف إلى السلة")}
          </button>
        </div>
      )}
    </div>
  );
}
