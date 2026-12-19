import type { NextRequest } from "next/server";
import { resolvePeriod } from "@/domain/periods";
import { exportSales } from "@/server/reports";
import { csvDownload } from "../../../_lib/download";

export async function GET(request: NextRequest) {
  const { searchParams: q } = request.nextUrl;
  const period = resolvePeriod({ from: q.get("from") ?? "", to: q.get("to") ?? "" });
  return csvDownload("reports", "sales", (db) => exportSales(db, period));
}
