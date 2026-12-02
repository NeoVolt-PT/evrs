"use client";

import { useParams } from "next/navigation";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "@/lib/i18nRoutes";

/** Current locale from the [lang] route segment. */
export function useLocale(): Locale {
  const params = useParams<{ lang?: string }>();
  return isLocale(params?.lang) ? params.lang : DEFAULT_LOCALE;
}

/** Remembers the visitor's explicit language choice (used by proxy.ts on the next visit to "/"). */
export function rememberLocale(lang: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${
    window.location.protocol === "https:" ? "; Secure" : ""
  }`;
}
