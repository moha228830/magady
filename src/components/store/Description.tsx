"use client";

import { useT } from "@/i18n/client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "./icons";
import s from "./product-page.module.css";

const FOLDED = 300; // px, the same as --folded in the styles

/** The product's own text (cleaned on the server). It starts folded; text that nearly fits is simply shown. */
export function Description({ html }: { html: string }) {
  const t = useT();
  const text = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState<boolean>();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = text.current;
    if (!el) return;
    const o = new ResizeObserver(() => setLong(el.scrollHeight > FOLDED * 1.35));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const toggle = () => {
    setOpen(!open);
    if (open) text.current?.scrollIntoView({ block: "start" });
  };
  const fold = open || long === false ? "" : s.folded;
  return (
    <div className={s.about}>
      <div
        id="description"
        ref={text}
        className={`${s.desc} ${fold} ${fold && long ? s.fade : ""}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {long && (
        <button type="button" className={s.more} onClick={toggle} aria-expanded={open} aria-controls="description">
          {t(open ? "عرض أقل" : "عرض المزيد")}
          <ChevronDown />
        </button>
      )}
    </div>
  );
}
