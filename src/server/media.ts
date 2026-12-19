import { createHash } from "node:crypto";
import type { Db } from "./db.ts";

/** The browser shrinks a picture before sending it (ImagePicker.tsx); this is the limit that counts. */
export const MAX_IMAGE_BYTES = 3_000_000;
const PATH = /^\/media\/([0-9a-f]{40})$/;

/** The type by the file's own first bytes. What the browser says about a file is not trusted. */
export function imageType(b: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const text = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (text(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Keeps a picture in the database, so a backup holds it too. Returns its address, or null when it is not a picture. */
export async function saveImage(db: Db, bytes: Uint8Array): Promise<string | null> {
  const type = imageType(bytes);
  if (!type || bytes.length > MAX_IMAGE_BYTES) return null;
  const id = createHash("sha256").update(bytes).digest("hex").slice(0, 40);
  await db.query("INSERT INTO media (id, type, bytes) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", [id, type, bytes]);
  return `/media/${id}`;
}

export async function readImage(db: Db, id: string): Promise<{ type: string; bytes: Uint8Array<ArrayBuffer> } | null> {
  if (!PATH.test(`/media/${id}`)) return null;
  const [r] = await db.query<{ type: string; bytes: Uint8Array }>("SELECT type, bytes FROM media WHERE id = $1", [id]);
  return r ? { type: r.type, bytes: new Uint8Array(r.bytes) } : null;
}

/** True when every address is one of `known` or a picture kept here: a form cannot point the store at another site. */
export async function areOurImages(db: Db, sources: string[], known: string[]): Promise<boolean> {
  const ids = new Set<string>();
  for (const src of sources) {
    if (known.includes(src)) continue;
    const id = src.match(PATH)?.[1];
    if (!id) return false;
    ids.add(id);
  }
  if (!ids.size) return true;
  const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM media WHERE id = ANY($1::text[])", [[...ids]]);
  return n === ids.size;
}
