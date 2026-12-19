import { createHash } from "node:crypto";
import type { Db } from "./db.ts";

/** Counts one try for `key` and says whether it is still allowed. One statement, so parallel tries all count. */
export async function withinLimit(db: Db, key: string, max: number, seconds: number): Promise<boolean> {
  const [{ hits }] = await db.query<{ hits: number }>(
    `INSERT INTO rate_limits AS r (key, hits, resets_at) VALUES ($1, 1, now() + make_interval(secs => $2::int))
     ON CONFLICT (key) DO UPDATE SET
       hits = CASE WHEN r.resets_at < now() THEN 1 ELSE r.hits + 1 END,
       resets_at = CASE WHEN r.resets_at < now() THEN EXCLUDED.resets_at ELSE r.resets_at END
     RETURNING hits`,
    [key, seconds],
  );
  if (hits === 1) await db.query("DELETE FROM rate_limits WHERE resets_at < now() - interval '1 hour'");
  return hits <= max;
}

export async function clearHits(db: Db, key: string) {
  await db.query("DELETE FROM rate_limits WHERE key = $1", [key]);
}

/**
 * A short stand-in for the visitor's address, so the table holds no addresses. The proxy in front (Caddy) writes the
 * last X-Forwarded-For entry; anything before it comes from the visitor and is not trusted.
 */
export function visitorKey(headers: Headers): string {
  const ip = (headers.get("x-forwarded-for")?.split(",").at(-1) ?? "").trim().replace(/^::ffff:/i, "");
  // one home or phone owns a whole IPv6 /64
  const who = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  return createHash("sha256").update(`${process.env.ADMIN_PASSWORD_HASH ?? ""}|${who || "unknown"}`).digest("hex").slice(0, 24);
}
