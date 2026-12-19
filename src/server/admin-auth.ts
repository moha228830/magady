import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Db } from "./db.ts";

/** One owner account, kept in the environment: ADMIN_EMAIL and ADMIN_PASSWORD_HASH (npm run admin:password). */
export interface AdminConfig {
  email: string;
  hash: string;
}
export const SESSION_HOURS = 12;
const MAX_FAILS = 5;
const LOCK_MINUTES = 5;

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

/** Five wrong tries in a row lock the form, for everyone, for five minutes. */
export function login(db: Db, c: AdminConfig, email: string, password: string): Promise<LoginResult> {
  return db.tx<LoginResult>(async (q) => {
    // the row lock makes parallel guesses wait for each other
    const [s] = await q.query<{ fails: number; locked: boolean }>(
      "SELECT fails, COALESCE(locked_until > now(), false) AS locked FROM admin_login FOR UPDATE",
    );
    if (s.locked) return "locked";
    const ok = (await verify(password.slice(0, 200), c.hash)) && email.trim().toLowerCase() === c.email;
    if (!ok) {
      const lock = s.fails + 1 >= MAX_FAILS;
      await q.query("UPDATE admin_login SET fails = $1, locked_until = now() + make_interval(mins => $2::int)", [
        lock ? 0 : s.fails + 1,
        lock ? LOCK_MINUTES : 0,
      ]);
      return lock ? "locked" : "wrong";
    }
    await q.query("UPDATE admin_login SET fails = 0, locked_until = NULL");
    await q.query("DELETE FROM admin_sessions WHERE expires_at < now()");
    const token = randomBytes(32).toString("base64url");
    await q.query(
      `INSERT INTO admin_sessions (token_hash, credential, expires_at)
       VALUES ($1, $2, now() + make_interval(hours => $3::int))`,
      [sha(token), credential(c), SESSION_HOURS],
    );
    return { token };
  });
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
