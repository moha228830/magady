"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import type { FormAction, FormState } from "../_lib/form";
import { Button, Message, type Look } from "./kit";
import s from "./kit.module.css";

/** A form bound to one server action: sends it, locks the button meanwhile, and shows the answer. */
export function ActionForm({ action, submit, hidden, look = "primary", inline, children }: {
  action: FormAction;
  submit: string;
  hidden?: Record<string, string>;
  look?: Look;
  /** Fields and button in one row, for use inside a table. */
  inline?: boolean;
  children?: ReactNode;
}) {
  const [state, send, busy] = useActionState(action, {});
  // React empties a form after `action={…}`, which would lose what was typed when the server says no
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(() => send(form));
  };
  return (
    <form onSubmit={onSubmit} className={inline ? s.inline : s.form}>
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
      {!inline && <Result state={state} />}
      <Button look={look} small={inline} disabled={busy}>
        {busy ? "لحظة…" : submit}
      </Button>
      {inline && <Result state={state} />}
    </form>
  );
}

function Result({ state }: { state: FormState }) {
  return (
    <>
      {state.ok && <Message tone="good">{state.ok}</Message>}
      {state.copy && (
        <code className={s.copy} dir="ltr">
          {state.copy}
        </code>
      )}
      {state.error && <Message tone="bad">{state.error}</Message>}
      {!!state.details?.length && (
        <ul className={s.messageList}>
          {state.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className={s.field}>
      {label}
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export const FieldGrid = ({ children }: { children: ReactNode }) => <div className={s.formGrid}>{children}</div>;
export function Check({ name, label, type = "checkbox", value, on }: {
  name: string;
  label: string;
  type?: "checkbox" | "radio";
  value?: string;
  on?: boolean;
}) {
  return (
    <label className={s.check}>
      <input type={type} name={name} value={value} defaultChecked={on} />
      {label}
    </label>
  );
}
export function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className={s.more}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}
