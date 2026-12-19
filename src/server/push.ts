import webpush from "web-push";
import { mayUse, STAFF_ROLES } from "../domain/staff.ts";
import type { Db } from "./db.ts";
import { getStoreInfo } from "./store-info.ts";

/** Who the browsers' push services may contact about these messages: the store's public address. */
async function senderAddress(db: Db) {
  const { email } = (await getStoreInfo(db)).contacts;
  if (email) return `mailto:${email}`;
  return process.env.SITE_URL?.startsWith("https://") ? process.env.SITE_URL : "mailto:store@example.com";
}

export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

async function vapidKeys(db: Db) {
  const fresh = webpush.generateVAPIDKeys();
  // the first caller's keys stay; everyone reads back what was saved
  await db.query("UPDATE settings SET vapid_public = $1, vapid_private = $2 WHERE vapid_public IS NULL", [
    fresh.publicKey,
    fresh.privateKey,
  ]);
  const [k] = await db.query<{ publicKey: string; privateKey: string }>(
    `SELECT vapid_public AS "publicKey", vapid_private AS "privateKey" FROM settings`,
  );
  return k;
}

export const pushPublicKey = async (db: Db) => (await vapidKeys(db)).publicKey;

/** The push services of Chrome/Edge/Samsung, Firefox, Windows and Safari. The server contacts no other address. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];

/** Checks what the browser sent before it is stored and later contacted. */
export function parsePushTarget(raw: string): PushTarget | null {
  try {
    const t = JSON.parse(raw) as PushTarget;
    const url = new URL(t.endpoint);
    const ok =
      url.protocol === "https:" && !url.port && PUSH_HOSTS.some((h) => h.test(url.hostname)) && t.endpoint.length < 1000 &&
      /^[\w-]{80,100}=*$/.test(t.keys.p256dh) && /^[\w-]{16,40}=*$/.test(t.keys.auth);
    return ok ? { endpoint: t.endpoint, keys: { p256dh: t.keys.p256dh, auth: t.keys.auth } } : null;
  } catch {
    return null;
  }
}

export async function addPushTarget(db: Db, t: PushTarget, staffId: string | null) {
  await db.query(
    `INSERT INTO push_subscriptions (endpoint, p256dh, auth, staff_id) VALUES ($1, $2, $3, $4)
     ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, staff_id = EXCLUDED.staff_id`,
    [t.endpoint, t.keys.p256dh, t.keys.auth, staffId],
  );
}
export async function removePushTarget(db: Db, endpoint: string) {
  await db.query("DELETE FROM push_subscriptions WHERE endpoint = $1", [endpoint]);
}

type Send = (target: PushTarget, payload: string, options: webpush.RequestOptions) => Promise<unknown>;

/** Tells every registered device whose account may still see orders. Carries the order number only, no customer data. Returns how many got it. */
export async function notifyNewOrder(db: Db, number: string, send: Send = webpush.sendNotification): Promise<number> {
  const rows = await db.query<{ endpoint: string; p256dh: string; auth: string }>(
    `SELECT endpoint, p256dh, auth FROM push_subscriptions p LEFT JOIN staff s ON s.id = p.staff_id
     WHERE p.staff_id IS NULL OR (s.active AND s.role = ANY($1::text[]))`,
    [STAFF_ROLES.filter((r) => mayUse(r, "orders"))],
  );
  if (!rows.length) return 0;
  const options = { vapidDetails: { subject: await senderAddress(db), ...(await vapidKeys(db)) }, TTL: 24 * 3600, timeout: 10_000 };
  const sent = await Promise.all(
    rows.map(async (r) => {
      try {
        await send({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, JSON.stringify({ number }), options);
        return true;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await removePushTarget(db, r.endpoint); // the device unsubscribed
        else console.error("push failed:", code ?? "network");
        return false;
      }
    }),
  );
  return sent.filter(Boolean).length;
}
