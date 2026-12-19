import { exportCustomers } from "@/server/customers";
import { csvDownload } from "../../../_lib/download";

export const GET = () => csvDownload("customers", "customers", exportCustomers);
