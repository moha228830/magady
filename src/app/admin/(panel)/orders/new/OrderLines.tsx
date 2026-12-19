"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { CatalogImage } from "@/components/sites/shopivet/CatalogImage";
import { formatFils } from "@/domain/numbers";
import { MAX_LINE_QTY } from "@/domain/order-input";
import type { ProductRow } from "@/server/orders";
import s from "../../../_ui/fields.module.css";
import { Empty, Hint, Totals } from "../../../_ui/kit";
import k from "../../../_ui/kit.module.css";
import { findProductsAction } from "./actions";

export interface Line {
  product: ProductRow;
  qty: number;
}
const stockText = (p: ProductRow) => (!p.available ? "غير متاح" : p.left == null ? "متوفر" : `المتاح ${p.left}`);
const About = ({ p }: { p: ProductRow }) => (
  <span className={s.name}>
    {p.title}
    <small>
      {formatFils(p.price_fils ?? 0)} · {stockText(p)}
    </small>
  </span>
);

/** Finds products and keeps the order's lines in a hidden `lines` field. The server sets prices; the sum here is a preview. */
export function OrderLines({ start, shipping }: { start: Line[]; shipping: number | null }) {
  const [lines, setLines] = useState(start);
  const [find, setFind] = useState("");
  const [found, setFound] = useState<{ for: string; rows: ProductRow[] } | null>(null);
  const term = find.trim();

  useEffect(() => {
    if (term.length < 2) return;
    let stale = false;
    const wait = setTimeout(async () => {
      const rows = await findProductsAction(term).catch(() => []);
      if (!stale) setFound({ for: term, rows });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(wait);
    };
  }, [term]);

  const setQty = (handle: string, qty: number) => setLines((now) => now.map((l) => (l.product.handle === handle ? { ...l, qty } : l)));
  const add = (product: ProductRow) => {
    setFind("");
    const has = lines.find((l) => l.product.handle === product.handle);
    if (has) setQty(product.handle, Math.min(has.qty + 1, MAX_LINE_QTY));
    else setLines([...lines, { product, qty: 1 }]);
  };
  const sum = lines.reduce((n, l) => n + (l.product.price_fils ?? 0) * l.qty, 0);
  const searching = term.length >= 2;
  const rows = searching && found?.for === term ? found.rows : null;

  return (
    <div className={k.stack}>
      <input type="hidden" name="lines" value={JSON.stringify(lines.map((l) => ({ h: l.product.handle, q: l.qty })))} />
      <label className={k.field}>
        أضف منتجاً
        <input
          type="search"
          value={find}
          onChange={(e) => setFind(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} // Enter would send the whole form
          placeholder="اكتب اسم المنتج أو SKU"
        />
      </label>
      {searching && !rows && <Hint>جارٍ البحث…</Hint>}
      {rows?.length === 0 && <Hint>لا يوجد منتج بهذا الاسم.</Hint>}
      {!!rows?.length && (
        <ul className={s.found}>
          {rows.map((p) => (
            <li key={p.handle}>
              <button type="button" disabled={!p.available} onClick={() => add(p)}>
                {p.image ? <CatalogImage src={p.image} size={44} /> : <span className={k.noImage} />}
                <About p={p} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {lines.length ? (
        <>
          <ul className={s.lines}>
            {lines.map(({ product: p, qty }) => (
              <li key={p.handle}>
                <About p={p} />
                <input
                  type="number"
                  min={1}
                  max={MAX_LINE_QTY}
                  value={qty || ""}
                  onChange={(e) => setQty(p.handle, Number(e.target.value))}
                  aria-label={`كمية ${p.title}`}
                  required
                />
                <button
                  type="button"
                  className={s.remove}
                  onClick={() => setLines(lines.filter((l) => l.product.handle !== p.handle))}
                  aria-label={`حذف ${p.title}`}
                >
                  <Trash2 />
                </button>
              </li>
            ))}
          </ul>
          <Totals
            rows={[
              ["المجموع الفرعي", formatFils(sum)],
              ["الشحن", shipping == null ? "يُحدَّد عند التأكيد" : formatFils(shipping)],
              ["الإجمالي قبل كود الخصم", formatFils(sum + (shipping ?? 0))],
            ]}
          />
        </>
      ) : (
        <Empty>لم تُضف منتجات بعد.</Empty>
      )}
    </div>
  );
}
