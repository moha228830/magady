import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminConfig, isSession } from "@/server/admin-auth";
import { getDb } from "@/server/db";

export const COOKIE = "sv-admin";

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  const conf = adminConfig();
  return !!token && !!conf && isSession(await getDb(), conf, token);
}

/** First line of every dashboard page and action: a layout alone does not protect them. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
