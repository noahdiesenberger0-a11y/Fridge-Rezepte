import "server-only";
import { cookies, headers } from "next/headers";
import { defaultLocale, dictionaries, isLocale, type Locale } from "./dictionaries";

export const LOCALE_COOKIE = "locale";

/** Locale from cookie, else browser language, else German. */
export async function getLocale(): Promise<Locale> {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const accept = (await headers()).get("accept-language") ?? "";
  const preferred = accept.split(",")[0]?.trim().slice(0, 2).toLowerCase();
  return isLocale(preferred) ? preferred : defaultLocale;
}

export async function getDictionary() {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
