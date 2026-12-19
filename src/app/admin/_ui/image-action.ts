"use server";

import { MAX_IMAGE_BYTES, saveImage } from "@/server/media";
import { requireAdmin } from "../_lib/session";

/** Keeps one picture and returns its address, or null when it is not a picture we accept. */
export async function uploadImageAction(form: FormData): Promise<string | null> {
  const { db } = await requireAdmin("catalog");
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size > MAX_IMAGE_BYTES) return null;
  return saveImage(db, new Uint8Array(await file.arrayBuffer()));
}
