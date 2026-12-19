import type { NextRequest } from "next/server";
import { exportOrders } from "@/server/admin-orders";
import { csvDownload } from "../../../_lib/download";
import { readOrderFilter } from "../query";

export async function GET(request: NextRequest) {
  const filter = readOrderFilter((k) => request.nextUrl.searchParams.get(k) ?? "");
  return csvDownload("orders", "orders", (db) => exportOrders(db, filter));
}
