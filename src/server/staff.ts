import { randomBytes } from "node:crypto";
import type { StaffRole } from "../domain/staff.ts";
import { hashPassword } from "./admin-auth.ts";
import type { Db } from "./db.ts";

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  must_change: boolean;
  last_login: Date | null;
}
export const listStaff = (db: Db) =>
  db.query<StaffRow>("SELECT id::text, name, email, role, active, must_change, last_login FROM staff ORDER BY active DESC, staff.id");

/** Handed over once; its owner must replace it at the first sign-in. */
const firstPassword = () => randomBytes(12).toString("base64url");

/** Returns the first password, or null when the address already has an account. */
export async function createStaff(db: Db, s: { name: string; email: string; role: StaffRole }): Promise<string | null> {
  const password = firstPassword();
  const rows = await db.query(
    "INSERT INTO staff (name, email, role, password_hash) VALUES ($1, lower($2), $3, $4) ON CONFLICT (email) DO NOTHING RETURNING id",
    [s.name, s.email, s.role, await hashPassword(password)],
  );
  return rows.length ? password : null;
}

/** A new first password. The old one and every session on it stop working. */
export async function resetStaffPassword(db: Db, id: string): Promise<{ name: string; password: string } | null> {
  const password = firstPassword();
  const [r] = await db.query<{ name: string }>(
    "UPDATE staff SET password_hash = $2, must_change = true WHERE id = $1 RETURNING name",
    [id, await hashPassword(password)],
  );
  return r ? { name: r.name, password } : null;
}

type Named = { name: string };
/** These three return the person's name, or null when there is no such account. */
export async function setStaffRole(db: Db, id: string, role: StaffRole): Promise<string | null> {
  const [r] = await db.query<Named>("UPDATE staff SET role = $2 WHERE id = $1 RETURNING name", [id, role]);
  return r?.name ?? null;
}
export function setStaffActive(db: Db, id: string, active: boolean): Promise<string | null> {
  return db.tx(async (q) => {
    // switched off means signed out, also if the account comes back later
    if (!active) await q.query("DELETE FROM admin_sessions WHERE staff_id = $1", [id]);
    const [r] = await q.query<Named>("UPDATE staff SET active = $2 WHERE id = $1 RETURNING name", [id, active]);
    return r?.name ?? null;
  });
}
/** Their entries in the activity log stay. */
export async function removeStaff(db: Db, id: string): Promise<string | null> {
  const [r] = await db.query<Named>("DELETE FROM staff WHERE id = $1 RETURNING name", [id]);
  return r?.name ?? null;
}
