import { plainFils } from "@/domain/numbers";
import type { StockRow } from "@/server/inventory";
import { ActionForm } from "../../_ui/form";
import { priceAction, stockAction } from "./actions";

// the key sits on the input: a saved value replaces the typed one, and the form keeps its message
export function StockForm({ product: p }: { product: StockRow }) {
  return (
    <ActionForm inline look="plain" action={stockAction} hidden={{ handle: p.handle }} submit="حفظ">
      <input
        key={p.stock}
        name="stock"
        inputMode="numeric"
        dir="ltr"
        defaultValue={p.stock ?? ""}
        placeholder="—"
        aria-label={`الكمية على الرف: ${p.title}`}
      />
    </ActionForm>
  );
}

export function PriceForm({ product: p }: { product: StockRow }) {
  const compare = p.compare_fils != null && p.compare_fils > (p.price_fils ?? 0) ? p.compare_fils : null;
  return (
    <ActionForm inline look="plain" action={priceAction} hidden={{ handle: p.handle }} submit="حفظ">
      <input key={`now${p.price_fils}`} name="price" inputMode="decimal" dir="ltr" defaultValue={plainFils(p.price_fils)} aria-label={`السعر: ${p.title}`} />
      <input
        key={`was${compare}`}
        name="compare"
        inputMode="decimal"
        dir="ltr"
        defaultValue={plainFils(compare)}
        placeholder="قبل الخصم"
        aria-label={`السعر قبل الخصم: ${p.title}`}
      />
    </ActionForm>
  );
}
