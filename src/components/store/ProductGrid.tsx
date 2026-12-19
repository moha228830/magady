"use client";

import { useT } from "@/i18n/client";
import { useSyncExternalStore, type ReactNode } from "react";
import s from "./listing.module.css";

const KEY = "sv-columns";
const EVENT = "sv-columns-change";
const VIEWS = [
  { cols: "1", label: "قائمة" },
  { cols: "2", label: "عمودان" },
  { cols: "3", label: "3 أعمدة" },
  { cols: "4", label: "4 أعمدة" },
];
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
const read = () => localStorage.getItem(KEY) ?? "";
/** The visitor's choice; empty = the layout's own columns for this screen. */
const useColumns = () => useSyncExternalStore(subscribe, read, () => "");

export function ProductGrid({ children }: { children: ReactNode }) {
  return (
    <div className={s.grid} data-cols={useColumns() || undefined}>
      {children}
    </div>
  );
}

export function ViewSwitch() {
  const t = useT();
  const chosen = useColumns();
  return (
    <div className={s.views} role="group" aria-label={t("طريقة العرض")}>
      {VIEWS.map(({ cols, label }) => {
        const n = Number(cols);
        return (
          <button
            key={cols}
            type="button"
            aria-pressed={chosen === cols}
            aria-label={t(label)}
            onClick={() => {
              localStorage.setItem(KEY, chosen === cols ? "" : cols);
              window.dispatchEvent(new Event(EVENT));
            }}
          >
            {n === 1 ? (
              <svg viewBox="0 0 24 18" fill="currentColor" aria-hidden="true">
                <path d="M0 0h24v4H0zM0 7h24v4H0zM0 14h24v4H0z" />
              </svg>
            ) : (
              <svg viewBox={`0 0 ${n * 12 - 2} 18`} fill="currentColor" aria-hidden="true">
                {Array.from({ length: n }, (_, i) => (
                  <rect key={i} x={i * 12} width="10" height="18" />
                ))}
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
