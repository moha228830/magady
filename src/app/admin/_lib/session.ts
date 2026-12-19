import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminConfig, isSession } from "@/server/admin-auth";
import { getDb, type Db } from "@/server/db";

export const COOKIE = "sv-admin";
export const sessionToken = async () => (await cookies()).get(COOKIE)?.value;

export async function isAdmin(): Promise<boolean> {
  const token = await sessionToken();
  const conf = adminConfig();
  return !!token && !!conf && isSession(await getDb(), conf, token);
}

/** First line of every dashboard page and action: a layout alone does not protect them. */
export async function requireAdmin(): Promise<Db> {
  if (!(await isAdmin())) redirect("/admin/login");
  return getDb();
}
