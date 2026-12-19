import { getDb } from "@/server/db";
import { readImage } from "@/server/media";

/** Pictures added in the dashboard. The address comes from the content, so it can be kept forever. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const image = await readImage(await getDb(), (await params).id);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(image.bytes, {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
