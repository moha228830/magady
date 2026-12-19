import { connection } from "next/server";
import { cache } from "react";
import { getDb } from "@/server/db";
import { DEFAULT_INFO, getStoreInfo, type StoreInfo } from "@/server/store-info";

/** Read once per request. The store still opens, in its default look, while the database cannot be reached. */
export const storeInfo = cache(async (): Promise<StoreInfo> => {
  await connection();
  return getDb()
    .then(getStoreInfo)
    .catch(() => DEFAULT_INFO);
});
