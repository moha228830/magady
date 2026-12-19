/**
 * Reads a JSON body without ever holding more than `max` bytes. JSON only: a form on another site cannot send that type
 * without a CORS preflight.
 */
export async function readJson(request: Request, max: number): Promise<{ body: unknown } | { status: 400 | 413 | 415 }> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return { status: 415 };
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return { status: 413 };
    }
    chunks.push(value);
  }
  try {
    return { body: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    return { status: 400 };
  }
}
