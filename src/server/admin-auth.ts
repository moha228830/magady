import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Db } from "./db.ts";
import { clearHits, withinLimit } from "./rate-limit.ts";

/** One owner account, kept in the environment: ADMIN_EMAIL and ADMIN_PASSWORD_HASH (npm run admin:password). */
export interface AdminConfig {
  email: string;
  hash: string;
}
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
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex")), Buffer.from(key, "hex"));
}

/** Stored with each session, so changing the email or password ends every session. */
const credential = (c: AdminConfig) => sha(`${c.email}\n${c.hash}`);

export type LoginResult = { token: string } | "wrong" | "locked";

/** Tries are counted before the password is checked, so parallel guesses cannot slip through. */
export async function login(
  db: Db,
  c: AdminConfig,
  t: { email: string; password: string; address: string; device?: string },
): Promise<LoginResult> {
  const mine = `login:${t.address}`;
  const allowed = (await withinLimit(db, mine, MAX_TRIES, WAIT_SECONDS)) && (await withinLimit(db, "login:all", MAX_TRIES_TOTAL, 3600));
  if (!allowed) return "locked";
  const ok = (await verify(t.password.slice(0, 200), c.hash)) && t.email.trim().toLowerCase() === c.email;
  if (!ok) return "wrong";
  await clearHits(db, mine);
  await db.query("DELETE FROM admin_sessions WHERE expires_at < now()");
  const token = randomBytes(32).toString("base64url");
  await db.query(
    `INSERT INTO admin_sessions (token_hash, credential, device, expires_at)
     VALUES ($1, $2, $3, now() + make_interval(hours => $4::int))`,
    [sha(token), credential(c), (t.device ?? "").slice(0, 300), SESSION_HOURS],
  );
  return { token };
}

export async function isSession(db: Db, c: AdminConfig, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const rows = await db.query(
    "SELECT 1 FROM admin_sessions WHERE token_hash = $1 AND credential = $2 AND expires_at > now()",
    [sha(token), credential(c)],
  );
  return rows.length > 0;
}

export async function logout(db: Db, token: string) {
  await db.query("DELETE FROM admin_sessions WHERE token_hash = $1", [sha(token)]);
}

export interface SessionRow {
  device: string;
  created_at: Date;
  current: boolean;
}
export function listSessions(db: Db, c: AdminConfig, token: string): Promise<SessionRow[]> {
  return db.query<SessionRow>(
    `SELECT device, created_at, token_hash = $1 AS current FROM admin_sessions
     WHERE credential = $2 AND expires_at > now() ORDER BY current DESC, created_at DESC`,
    [sha(token), credential(c)],
  );
}

/** Ends every session except the one asking. Returns how many. */
export async function logoutOthers(db: Db, token: string): Promise<number> {
  return (await db.query("DELETE FROM admin_sessions WHERE token_hash <> $1 RETURNING 1", [sha(token)])).length;
}
