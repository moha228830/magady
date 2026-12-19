"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Hint } from "./kit";
import s from "./fields.module.css";
import k from "./kit.module.css";

/** Ticks in a list too long to show whole: what is picked stays in view, the rest is found by typing. */
export function PickList({ name, label, options, picked }: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  picked: string[];
}) {
  const [on, setOn] = useState(picked);
  const [find, setFind] = useState("");
  const needle = find.trim().toLowerCase();
  const shown = options.filter((o) => o.label.toLowerCase().includes(needle));
  const toggle = (v: string) => setOn((now) => (now.includes(v) ? now.filter((x) => x !== v) : [...now, v]));
  const titles = new Map(options.map((o) => [o.value, o.label]));
  return (
    <fieldset className={s.block}>
      <legend>{`${label} (${on.length})`}</legend>
      {on.map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}
      <div className={s.chips}>
        {on.map((v) => (
          <button key={v} type="button" onClick={() => toggle(v)} aria-label={`إزالة ${titles.get(v) ?? v}`}>
            {titles.get(v) ?? v}
            <X aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className={k.field}>
        <input
          type="search"
          value={find}
          onChange={(e) => setFind(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} // Enter would send the whole form
          placeholder="ابحث في الأقسام"
          aria-label={`بحث: ${label}`}
        />
      </div>
      <div className={s.options}>
        {shown.map((o) => (
          <label key={o.value} className={k.check}>
            <input type="checkbox" checked={on.includes(o.value)} onChange={() => toggle(o.value)} />
            {o.label}
          </label>
        ))}
        {!shown.length && <Hint>لا يوجد قسم بهذا الاسم.</Hint>}
      </div>
    </fieldset>
  );
}
