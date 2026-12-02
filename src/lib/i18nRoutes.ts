/**
 * Language-prefixed URL scheme:  /{lang}/...  for every page.
 *   /pt  /en  /fr  /es  /de                   home
 *   /{lang}/ev/{brand}                        all models of a brand
 *   /{lang}/ev/{brand}/{model}                one vehicle
 *   /{lang}/incentives[/{country}]            incentives overview
 *   /{lang}/about | /compare | /contact
 * Shared by proxy.ts (server edge of routing), server pages and client components.
 */
export const LOCALES = ["pt", "en", "fr", "es", "de"] as const;
export type Locale = (typeof LOCALES)[number];

/** Used when nothing tells us the visitor's language (no cookie, header or known country). */
export const DEFAULT_LOCALE: Locale = "en";
/** Language of the pre-i18n URLs (/about, /results?...): permanent redirects keep their ranking. */
export const LEGACY_LOCALE: Locale = "pt";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const SITE_URL = "https://www.neovolt.app";

export const OG_LOCALES: Record<Locale, string> = {
  pt: "pt_PT",
  en: "en_US",
  fr: "fr_FR",
  es: "es_ES",
  de: "de_DE",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** "Model 3" -> "model-3", "ID. Buzz" -> "id-buzz", "Mercedes-Benz" -> "mercedes-benz", "Škoda" -> "skoda". */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Prefix an unlocalised path ("/about", "/") with the locale. */
export function localizePath(lang: Locale, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? `/${lang}` : `/${lang}${clean}`;
}

export function vehiclePath(lang: Locale, brand: string, model?: string | null): string {
  const b = slugify(brand);
  const m = model ? slugify(model) : "";
  return localizePath(lang, m ? `/ev/${b}/${m}` : `/ev/${b}`);
}

export function incentivesPath(lang: Locale, country?: string | null): string {
  const c = country ? slugify(country) : "";
  return localizePath(lang, c ? `/incentives/${c}` : "/incentives");
}

/** Same page in another language: "/en/ev/tesla" -> "/fr/ev/tesla". */
export function swapLocale(pathname: string, lang: Locale): string {
  const parts = pathname.split("/");
  if (isLocale(parts[1])) parts[1] = lang;
  else parts.splice(1, 0, lang);
  const joined = parts.join("/").replace(/\/$/, "");
  return joined || `/${lang}`;
}

/** hreflang map for a path given WITHOUT locale ("/ev/tesla"); x-default points to English. */
export function languageAlternates(pathWithoutLocale: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const l of LOCALES) map[l] = localizePath(l, pathWithoutLocale);
  map["x-default"] = localizePath(DEFAULT_LOCALE, pathWithoutLocale);
  return map;
}
