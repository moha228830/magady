import { revalidatePath } from "next/cache";
import { forgetLive } from "@/server/live-catalog";

/** After a change that the store shows: the next store page and every dashboard page read it afresh. */
export function refreshStore() {
  forgetLive();
  revalidatePath("/admin", "layout");
}
