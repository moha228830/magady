"use client";

import { useRouter, useT } from "@/i18n/client";
import s from "./listing.module.css";

/** Sort dropdown; each option carries the URL it leads to, so the server stays the source of truth. */
export function SortSelect({ value, options }: { value: string; options: { value: string; label: string; href: string }[] }) {
  const t = useT();
  const router = useRouter();
  return (
    <label className={s.sort}>
      <span className="sr-only">{t("ترتيب حسب")}</span>
      <select
        value={value}
        onChange={(e) => {
          const o = options.find((x) => x.value === e.target.value);
          if (o) router.push(o.href, { scroll: false });
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </select>
    </label>
  );
}
