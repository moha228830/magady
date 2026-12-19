import type { Viewport } from "next";
import { THEMES } from "@/domain/themes";
import { storeInfo } from "./store-info";

export async function generateViewport(): Promise<Viewport> {
  return { width: "device-width", initialScale: 1, themeColor: THEMES[(await storeInfo()).theme].chrome };
}
