"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BASE } from "@/lib/base-path";
import { logout } from "@/server/admin-auth";
import { record } from "@/server/audit";
import { COOKIE, requireAdmin, sessionToken } from "../_lib/session";

export async function logoutAction() {
  const { db, me } = await requireAdmin("account");
  const token = await sessionToken();
  if (token) await logout(db, token);
  await record(db, me, "logout");
  (await cookies()).delete({ name: COOKIE, path: `${BASE}/admin` });
  redirect("/admin/login");
}
