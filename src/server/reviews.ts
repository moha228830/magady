import type { Db } from "./db.ts";

export type ReviewStatus = "pending" | "published" | "hidden";
export const MAX_REVIEW = 1000;

/** Saves a review by someone who received the product. It shows in the store once the merchant publishes it. */
export async function addReview(db: Db, r: { token: string; handle: string; rating: number; body: string }): Promise<boolean> {
  if (!Number.isInteger(r.rating) || r.rating < 1 || r.rating > 5) return false;
  const rows = await db.query(
    `INSERT INTO reviews (order_id, handle, rating, body)
     SELECT o.id, i.handle, $3::int, $4 FROM orders o JOIN order_items i ON i.order_id = o.id
     WHERE o.token = $1 AND i.handle = $2 AND o.status = 'delivered'
     ON CONFLICT (order_id, handle) DO NOTHING RETURNING id`,
    [r.token, r.handle, r.rating, r.body.trim().slice(0, MAX_REVIEW)],
  );
  return rows.length > 0;
}

/** Products of an order that already have the customer's review. */
export async function reviewedHandles(db: Db, token: string): Promise<string[]> {
  const rows = await db.query<{ handle: string }>(
    "SELECT r.handle FROM reviews r JOIN orders o ON o.id = r.order_id WHERE o.token = $1",
    [token],
  );
  return rows.map((r) => r.handle);
}

export interface PublicReview {
  id: string;
  rating: number;
  body: string;
  /** First name only. */
  name: string;
  created_at: Date;
}
export function productReviews(db: Db, handle: string): Promise<PublicReview[]> {
  return db.query<PublicReview>(
    `SELECT r.id::text, r.rating, r.body, split_part(btrim(o.name), ' ', 1) AS name, r.created_at
     FROM reviews r JOIN orders o ON o.id = r.order_id
     WHERE r.handle = $1 AND r.status = 'published' ORDER BY r.id DESC LIMIT 50`,
    [handle],
  );
}

export const REVIEWS_PER_PAGE = 30;
export interface AdminReview {
  id: string;
  handle: string;
  title: string;
  rating: number;
  body: string;
  status: ReviewStatus;
  number: string;
  name: string;
  created_at: Date;
}
export async function listReviews(db: Db, status: ReviewStatus, page: number) {
  const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM reviews WHERE status = $1", [status]);
  const rows = await db.query<AdminReview>(
    `SELECT r.id::text, r.handle, i.title, r.rating, r.body, r.status, o.number, o.name, r.created_at
     FROM reviews r JOIN orders o ON o.id = r.order_id JOIN order_items i ON i.order_id = o.id AND i.handle = r.handle
     WHERE r.status = $1 ORDER BY r.id DESC LIMIT ${REVIEWS_PER_PAGE} OFFSET $2`,
    [status, (page - 1) * REVIEWS_PER_PAGE],
  );
  return { rows, total: n };
}

export async function setReviewStatus(db: Db, id: string, status: ReviewStatus): Promise<boolean> {
  if (!/^\d{1,15}$/.test(id)) return false;
  return (await db.query("UPDATE reviews SET status = $2 WHERE id = $1 RETURNING id", [id, status])).length > 0;
}
