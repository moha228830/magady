import { record } from "@/server/audit";
import { getDb, type Db } from "@/server/db";
import { isAdmin } from "./session";

/** Sends a sheet to a signed-in merchant and notes it in the activity log. */
export async function csvDownload(name: string, make: (db: Db) => Promise<string>): Promise<Response> {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const db = await getDb();
  const body = await make(db);
  await record(db, "export", name);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="shopivet-${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
