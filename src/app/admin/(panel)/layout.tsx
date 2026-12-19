import { waiting } from "@/server/reports";
import { requireAdmin } from "../_lib/session";
import { Shell } from "../_ui/Shell";
import { logoutAction } from "./actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const db = await requireAdmin();
  return (
    <Shell waiting={await waiting(db)} logout={logoutAction}>
      {children}
    </Shell>
  );
}
