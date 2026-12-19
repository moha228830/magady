"use client";

import { Link, useT } from "@/i18n/client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cart, money, shippingNote, useCartCount, useCartItems, useCartLines } from "./cart-store";
import { CartLines, EmptyCart } from "./CartLines";
import { CloseIcon } from "./icons";
import s from "./cart.module.css";

/** Slide-in cart, opened by the header icon and by every "add to cart" button. */
export function CartDrawer() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const lines = useCartLines();
  const count = useCartCount();
  const { items, loading, subtotal, buyableCount, shipping } = useCartItems(open ? lines : []);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => cart.onOpen(() => setOpen(true)), []);

  // the cart and checkout pages show the full cart already; navigating also closes the drawer
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus();
    };
  }, [open]);

  const close = () => setOpen(false);
  return (
    <>
      <div className={`${s.overlay} ${open ? s.overlayOn : ""}`} onClick={close} aria-hidden="true" />
      <aside
        className={`${s.drawer} ${open ? s.drawerOn : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={t("عربة التسوق")}
        aria-hidden={!open}
        inert={!open}
      >
        <div className={s.drawerHead}>
          <h2>
            {t("عربة التسوق")} <span>({count})</span>
          </h2>
          <button type="button" ref={closeRef} onClick={close} className={s.closeBtn} aria-label={t("إغلاق السلة")}>
            <CloseIcon />
          </button>
        </div>
        {lines.length === 0 ? (
          <EmptyCart onNavigate={close} />
        ) : (
          <>
            <div className={s.drawerBody}>
              <CartLines items={items} loading={loading} compact onNavigate={close} />
            </div>
            <div className={s.drawerFoot}>
              <div className={s.totalRow}>
                <span>{t("المجموع الفرعي")}</span>
                <strong>{loading ? "…" : money(subtotal, t)}</strong>
              </div>
              <p className={s.note}>{shippingNote(shipping, t)}</p>
              <Link
                href="/checkout"
                className={`${s.primary} ${buyableCount ? "" : s.disabled}`}
                aria-disabled={!buyableCount}
                onClick={(e) => (buyableCount ? close() : e.preventDefault())}
              >
                {t("إتمام الطلب")}
              </Link>
              <Link href="/cart" className={s.secondary} onClick={close}>
                {t("عرض السلة")}
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
