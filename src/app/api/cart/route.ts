import { productHref } from "@/lib/catalog";
import { getDb } from "@/server/db";
import { cardsOf } from "@/server/live-catalog";
import { getProductRows, getShippingFils } from "@/server/orders";

/** Current title, price and stock for the handles in a browser's cart (max 100 per call). */
export async function GET(request: Request) {
  const handles = [...new Set(new URL(request.url).searchParams.getAll("h"))].slice(0, 100);
  const db = await getDb();
  const [rows, shippingFils, cards] = await Promise.all([getProductRows(db, handles), getShippingFils(db), cardsOf(handles)]);
  const vendors = new Map(cards.map((c) => [c.h, c.v]));
  const items = rows.map((r) => ({
    h: r.handle,
    title: r.title,
    vendor: vendors.get(r.handle) ?? "",
    sku: r.sku,
    price: r.price_fils == null ? null : r.price_fils / 100,
    compareAt:
      r.compare_fils != null && r.price_fils != null && r.compare_fils > r.price_fils ? r.compare_fils / 100 : null,
    available: r.available,
    left: r.left,
    image: r.image,
    href: productHref(r.handle),
  }));
  return Response.json({ items, shippingFils }, { headers: { "Cache-Control": "no-store" } });
}
