"use client";

import Image from "next/image";
import { CartIcon } from "./icons";
import s from "./cart.module.css";
import { loaderFor } from "./shopify-image";

export interface OrderLine {
  id: string;
  title: string;
  image: string | null;
  qty: number;
  total: string;
}

/** Small read-only product list: the checkout summary and the saved order. */
export function OrderLines({ lines }: { lines: OrderLine[] }) {
  return (
    <ul className={s.miniLines}>
      {lines.map((l) => (
        <li key={l.id}>
          <span className={s.miniThumb}>
            {l.image ? (
              <Image src={l.image} loader={loaderFor(l.image)} alt="" fill sizes="56px" className={s.thumbImg} />
            ) : (
              <CartIcon />
            )}
            <span className={s.miniQty}>{l.qty}</span>
          </span>
          <span className={s.miniTitle}>{l.title}</span>
          <span className={s.miniPrice}>{l.total}</span>
        </li>
      ))}
    </ul>
  );
}
