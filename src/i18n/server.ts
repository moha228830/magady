import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/domain/locale";
import { translator } from "./translate";

/** The language of the page being rendered (Server Components only). */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

export async function getT() {
  return translator(await getLocale());
}
