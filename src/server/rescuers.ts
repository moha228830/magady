import { randomInt } from "node:crypto";
import { normalizePhone } from "../domain/order-input.ts";
import { APPLICATION_FIELDS, RESCUE_PERCENT, type Application, type RescuerStatus } from "../domain/rescuers.ts";
import type { Db } from "./db.ts";
import { createDiscount, setDiscountActive } from "./discounts.ts";

/** Saves a validated application. False when this phone already has one that is waiting or approved. */
export async function applyAsRescuer(db: Db, a: Application): Promise<boolean> {
  const phone = normalizePhone(a.phone);
  if (!phone) throw new Error("applyAsRescuer needs a validated application");
  const form = Object.fromEntries(APPLICATION_FIELDS.filter((k) => k !== "phone").map((k) => [k, a[k].trim()]));
  const rows = await db.query(
    `INSERT INTO rescuers (phone, form) VALUES ($1, $2::text::jsonb)
     ON CONFLICT (phone) WHERE status IN ('pending','approved') DO NOTHING RETURNING id`,
    [phone, JSON.stringify(form)],
  );
  return rows.length > 0;
}

export interface Rescuer {
  id: string;
  status: RescuerStatus;
  phone: string;
  form: Omit<Application, "phone">;
  code: string | null;
  note: string;
  created_at: Date;
}
export const RESCUERS_PER_PAGE = 20;
export async function listRescuers(db: Db, status: RescuerStatus, page: number) {
  const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM rescuers WHERE status = $1", [status]);
  const rows = await db.query<Rescuer>(
    `SELECT id::text, status, phone, form, code, note, created_at FROM rescuers
     WHERE status = $1 ORDER BY rescuers.id DESC LIMIT ${RESCUERS_PER_PAGE} OFFSET $2`,
    [status, (page - 1) * RESCUERS_PER_PAGE],
  );
  return { rows, total: n };
}

// no 0/O or 1/I: people read these out over the phone
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => `RESCUE-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;
const isId = (id: string) => /^\d{1,15}$/.test(id);

/** Approves an application and makes its personal, permanent code. Null when it is no longer waiting. */
export async function approveRescuer(db: Db, id: string): Promise<string | null> {
  if (!isId(id)) return null;
  return db.tx(async (q) => {
    const [r] = await q.query<{ phone: string; form: { name: string } }>(
      "SELECT phone, form FROM rescuers WHERE id = $1 AND status = 'pending' FOR UPDATE",
      [id],
    );
    if (!r) return null;
    const code = newCode();
    await createDiscount(q, {
      code, kind: "percent", value: RESCUE_PERCENT, combines: false, min_fils: 0, max_uses: null, once: false,
      phone: r.phone, ends_on: null, note: `منقذ حيوانات: ${r.form.name}`,
    });
    await q.query("UPDATE rescuers SET status = 'approved', code = $2, decided_at = now() WHERE id = $1", [id, code]);
    return code;
  });
}

/** Refuses an application, or takes an approval back: its code stops working at once. */
export async function rejectRescuer(db: Db, id: string, note: string): Promise<boolean> {
  if (!isId(id)) return false;
  return db.tx(async (q) => {
    const [r] = await q.query<{ code: string | null }>(
      `UPDATE rescuers SET status = 'rejected', note = $2, decided_at = now()
       WHERE id = $1 AND status <> 'rejected' RETURNING code`,
      [id, note],
    );
    if (r?.code) await setDiscountActive(q, r.code, false);
    return !!r;
  });
}
