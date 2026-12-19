import { contactsFrom, NO_CONTACTS, type Contacts } from "../domain/contacts.ts";
import { DEFAULT_THEME, isTheme, type ThemeId } from "../domain/themes.ts";
import type { Db } from "./db.ts";

/** What every page of the store needs to know about it. */
export interface StoreInfo {
  theme: ThemeId;
  contacts: Contacts;
}
export const DEFAULT_INFO: StoreInfo = { theme: DEFAULT_THEME, contacts: NO_CONTACTS };

export async function getStoreInfo(db: Db): Promise<StoreInfo> {
  const [r] = await db.query<{ theme: string; contacts: unknown }>("SELECT theme, contacts FROM settings");
  return { theme: isTheme(r.theme) ? r.theme : DEFAULT_THEME, contacts: contactsFrom(r.contacts) };
}
export const setTheme = (db: Db, theme: ThemeId) => db.query("UPDATE settings SET theme = $1", [theme]);
export const saveContacts = (db: Db, contacts: Contacts) =>
  db.query("UPDATE settings SET contacts = $1::jsonb", [JSON.stringify(contacts)]);
