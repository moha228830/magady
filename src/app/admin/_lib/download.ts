import { STORE_NAME } from "@/domain/brand";
import { mayUse, type Area } from "@/domain/staff";
import { record } from "@/server/audit";
import { getDb, type Db } from "@/server/db";
import { currentAccount } from "./session";

/** Sends a sheet to an account that may use `area` and notes it in the activity log. */
export async function csvDownload(area: Area, name: string, make: (db: Db) => Promise<string>): Promise<Response> {
  const me = await currentAccount();
  if (!me || me.mustChange) return new Response("Unauthorized", { status: 401 });
  if (!mayUse(me.role, area)) return new Response("Forbidden", { status: 403 });
  const db = await getDb();
  const body = await make(db);
  await record(db, me, "export", name);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${STORE_NAME}-${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
