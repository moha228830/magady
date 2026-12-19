"use client";

import { useState } from "react";
import { MAX_QTY } from "./cart-store";

/** Quantity typed by hand. It may be empty while the customer is typing; leaving it empty keeps the last quantity. */
export function QtyInput({ qty, onChange, label }: { qty: number; onChange: (n: number) => void; label: string }) {
  const [empty, setEmpty] = useState(false);
  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={MAX_QTY}
      value={empty ? "" : qty}
      onChange={(e) => {
        const n = parseInt(e.target.value, 10);
        setEmpty(Number.isNaN(n));
        if (!Number.isNaN(n)) onChange(n);
      }}
      onBlur={() => setEmpty(false)}
      aria-label={label}
    />
  );
}
