import { waiting } from "@/server/reports";
import { requireAdmin } from "../_lib/session";
import { Shell } from "../_ui/Shell";
import { logoutAction } from "./actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { db, me } = await requireAdmin("account");
  return (
    <Shell waiting={await waiting(db)} me={{ name: me.name, role: me.role, locked: me.mustChange }} logout={logoutAction}>
      {children}
    </Shell>
  );
}
