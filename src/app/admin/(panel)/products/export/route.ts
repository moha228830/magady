import { exportStock } from "@/server/inventory";
import { csvDownload } from "../../../_lib/download";

export const GET = () => csvDownload("catalog", "stock", exportStock);
