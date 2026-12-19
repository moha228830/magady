import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Role } from "../domain/staff.ts";
import type { Db, Queryable } from "./db.ts";
import { clearHits, withinLimit } from "./rate-limit.ts";

/** The owner's account, kept in the environment: ADMIN_EMAIL and ADMIN_PASSWORD_HASH (npm run admin:password). */
export interface AdminConfig {
  email: string;
  hash: string;
}
/** Whoever is signed in. `id` is null for the owner. */
export interface Account {
  id: string | null;
  name: string;
  email: string;
  role: Role;
  /** Still on the password the owner handed out. */
  mustChange: boolean;
}
type Known = Account & { hash: string };

export const SESSION_HOURS = 12;
/** Wrong tries one address has before it must wait. */
const MAX_TRIES = 5;
const WAIT_SECONDS = 5 * 60;
/** Tries per hour from all addresses together: stops a distributed guess without letting one visitor lock the owner out. */
const MAX_TRIES_TOTAL = 200;

export function adminConfig(env: Record<string, string | undefined> = process.env): AdminConfig | null {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const hash = env.ADMIN_PASSWORD_HASH?.trim();
  return email && hash && /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/.test(hash) ? { email, hash } : null;
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 64, { N: 2 ** 16, r: 8, p: 1, maxmem: 2 ** 27 }, (e, key) =>
      e ? reject(e) : resolve(key),
    ),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

async function verify(password: string, stored: string): Promise<boolean> {
  const [, salt, key] = stored.split(":");
  return timingSafeEqual(await derive(password.slice(0, 200), Buffer.from(salt, "hex")), Buffer.from(key, "hex"));
}

/* ------------------------------------------------------------------ accounts */

/** A password changed in the dashboard replaces the one in the environment, until that one is set anew. */
async function owner(q: Queryable, c: AdminConfig): Promise<Known> {
  const [s] = await q.query<{ owner_hash: string | null; owner_hash_over: string | null }>("SELECT owner_hash, owner_hash_over FROM settings");
  const hash = s?.owner_hash && s.owner_hash_over === sha(c.hash) ? s.owner_hash : c.hash;
  return { id: null, name: "المالك", email: c.email, role: "owner", mustChange: false, hash };
}
async function activeStaff(q: Queryable, column: "id" | "email", value: string): Promise<Known | null> {
  const [r] = await q.query<Known>(
    `SELECT id::text, name, email, role, must_change AS "mustChange", password_hash AS hash FROM staff WHERE ${column} = $1 AND active`,
    [value],
  );
  return r ?? null;
}
const withoutHash = (k: Known): Account => ({ id: k.id, name: k.name, email: k.email, role: k.role, mustChange: k.mustChange });

/** Stored with each session, so a new email or password ends every session of that account. */
const credential = (k: Pick<Known, "email" | "hash">) => sha(`${k.email}\n${k.hash}`);

/* ------------------------------------------------------------------ sessions */

export type LoginResult = { token: string; account: Account } | "wrong" | "locked";

/** Tries are counted before the password is checked, so parallel guesses cannot slip through. */
export async function login(
  db: Db,
  c: AdminConfig,
  t: { email: string; password: string; address: string; device?: string },
): Promise<LoginResult> {
  const mine = `login:${t.address}`;
  const allowed = (await withinLimit(db, mine, MAX_TRIES, WAIT_SECONDS)) && (await withinLimit(db, "login:all", MAX_TRIES_TOTAL, 3600));
  if (!allowed) return "locked";
  const email = t.email.trim().toLowerCase();
  const known = email === c.email ? await owner(db, c) : await activeStaff(db, "email", email);
  // an unknown address costs the same time as a wrong password, so the two cannot be told apart
  const ok = await verify(t.password, known?.hash ?? c.hash);
  if (!known || !ok) return "wrong";
  await clearHits(db, mine);
  await db.query("DELETE FROM admin_sessions WHERE expires_at < now()");
  const token = randomBytes(32).toString("base64url");
  await db.query(
    `INSERT INTO admin_sessions (token_hash, credential, staff_id, device, expires_at)
     VALUES ($1, $2, $3, $4, now() + make_interval(hours => $5::int))`,
    [sha(token), credential(known), known.id, (t.device ?? "").slice(0, 300), SESSION_HOURS],
  );
  if (known.id) await db.query("UPDATE staff SET last_login = now() WHERE id = $1", [known.id]);
  return { token, account: withoutHash(known) };
}

/** Whose session this is, read afresh every time: a changed role or a switched-off account counts at once. */
export async function sessionAccount(db: Db, c: AdminConfig, token: string | undefined): Promise<Account | null> {
  if (!token) return null;
  const [s] = await db.query<{ credential: string; staff_id: string | null }>(
    "SELECT credential, staff_id::text FROM admin_sessions WHERE token_hash = $1 AND expires_at > now()",
    [sha(token)],
  );
  if (!s) return null;
  const known = s.staff_id ? await activeStaff(db, "id", s.staff_id) : await owner(db, c);
  return known && credential(known) === s.credential ? withoutHash(known) : null;
}

export async function logout(db: Db, token: string) {
  await db.query("DELETE FROM admin_sessions WHERE token_hash = $1", [sha(token)]);
}

const SAME_ACCOUNT = "credential = (SELECT credential FROM admin_sessions WHERE token_hash = $1)";
export interface SessionRow {
  device: string;
  created_at: Date;
  current: boolean;
}
/** The devices signed in to the same account as this session. */
export function listSessions(db: Db, token: string): Promise<SessionRow[]> {
  return db.query<SessionRow>(
    `SELECT device, created_at, token_hash = $1 AS current FROM admin_sessions
     WHERE ${SAME_ACCOUNT} AND expires_at > now() ORDER BY current DESC, created_at DESC`,
    [sha(token)],
  );
}

/** Ends every other session of the same account. Returns how many. */
export async function logoutOthers(db: Db, token: string): Promise<number> {
  return (await db.query(`DELETE FROM admin_sessions WHERE ${SAME_ACCOUNT} AND token_hash <> $1 RETURNING 1`, [sha(token)])).length;
}

/** Needs the current password. The session asking stays; the account's others end. */
export async function changePassword(
  db: Db,
  c: AdminConfig,
  a: { account: Account; token: string; current: string; next: string },
): Promise<"ok" | "wrong" | "locked"> {
  const tries = `password:${a.account.id ?? "owner"}`;
  if (!(await withinLimit(db, tries, MAX_TRIES, WAIT_SECONDS))) return "locked";
  const known = a.account.id ? await activeStaff(db, "id", a.account.id) : await owner(db, c);
  if (!known || !(await verify(a.current, known.hash))) return "wrong";
  const hash = await hashPassword(a.next);
  await db.tx(async (q) => {
    if (known.id) await q.query("UPDATE staff SET password_hash = $2, must_change = false WHERE id = $1", [known.id, hash]);
    else await q.query("UPDATE settings SET owner_hash = $1, owner_hash_over = $2", [hash, sha(c.hash)]);
    await q.query("DELETE FROM admin_sessions WHERE credential = $1 AND token_hash <> $2", [credential(known), sha(a.token)]);
    await q.query("UPDATE admin_sessions SET credential = $2 WHERE token_hash = $1", [sha(a.token), credential({ email: known.email, hash })]);
  });
  await clearHits(db, tries);
  return "ok";
}
