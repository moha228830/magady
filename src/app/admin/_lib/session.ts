import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { mayUse, ROLES, type Area } from "@/domain/staff";
import { adminConfig, sessionAccount, type Account } from "@/server/admin-auth";
import { getDb, type Db } from "@/server/db";

export const COOKIE = "sv-admin";
export const sessionToken = async () => (await cookies()).get(COOKIE)?.value;

export async function currentAccount(): Promise<Account | null> {
  const token = await sessionToken();
  const conf = adminConfig();
  return token && conf ? sessionAccount(await getDb(), conf, token) : null;
}

/**
 * First line of every dashboard page and action: a layout alone does not protect them. `area` says what the account must be
 * allowed to use; anyone else lands on their own first page. A handed-out password must be replaced before anything else.
 */
export async function requireAdmin(area: Area): Promise<{ db: Db; me: Account }> {
  const me = await currentAccount();
  if (!me) redirect("/admin/login");
  if (me.mustChange && area !== "account") redirect("/admin/account");
  if (!mayUse(me.role, area)) redirect(ROLES[me.role].home);
  return { db: await getDb(), me };
}
