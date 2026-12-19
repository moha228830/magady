import { getDb } from "@/server/db";
import { exportStock } from "@/server/inventory";
import { isAdmin } from "../../../session";

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  return new Response(await exportStock(await getDb()), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="shopivet-stock.csv"',
      "Cache-Control": "no-store",
    },
  });
}
