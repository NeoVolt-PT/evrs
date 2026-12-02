import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  incentivesPath,
  isLocale,
  LEGACY_LOCALE,
  localizePath,
  LOCALE_COOKIE,
  vehiclePath,
  type Locale,
} from "@/lib/i18nRoutes";

/** Country (ISO 3166-1, from Vercel's x-vercel-ip-country) -> site language. Others -> English. */
const COUNTRY_LOCALE: Record<string, Locale> = {
  PT: "pt", BR: "pt", AO: "pt", MZ: "pt", CV: "pt", GW: "pt", ST: "pt", TL: "pt",
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", VE: "es", EC: "es", GT: "es", CU: "es",
  BO: "es", DO: "es", HN: "es", PY: "es", SV: "es", NI: "es", CR: "es", PA: "es", UY: "es", PR: "es",
  FR: "fr", BE: "fr", LU: "fr", MC: "fr", SN: "fr", CI: "fr", CM: "fr", MA: "fr", TN: "fr", DZ: "fr",
  DE: "de", AT: "de", CH: "de", LI: "de",
};

/** Accept-Language "fr-CH,fr;q=0.9,en;q=0.8" -> first supported primary language by quality. */
function fromAcceptLanguage(header: string | null): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { lang: tag.trim().slice(0, 2).toLowerCase(), q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((x) => x.lang && x.q > 0)
    .sort((a, b) => b.q - a.q);
  return ranked.find((x) => isLocale(x.lang))?.lang as Locale | undefined ?? null;
}

/** Explicit choice (cookie) > browser language > country > English. */
function detectLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;
  const header = fromAcceptLanguage(request.headers.get("accept-language"));
  if (header) return header;
  const country = (request.headers.get("x-vercel-ip-country") || "").toUpperCase();
  return COUNTRY_LOCALE[country] ?? DEFAULT_LOCALE;
}

function redirect(request: NextRequest, path: string, status: 307 | 308): NextResponse {
  const url = new URL(path, request.url);
  return NextResponse.redirect(url, status);
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const first = pathname.split("/")[1];

  // Already localised: serve as-is.
  if (isLocale(first)) return NextResponse.next();

  // Home: language detection (temporary redirect, the target depends on the visitor).
  if (pathname === "/") return redirect(request, `/${detectLocale(request)}`, 307);

  // Legacy URLs (before per-language routes) were Portuguese: permanent redirects keep their ranking.
  if (pathname === "/results") {
    const brand = (searchParams.get("brand") || "").trim();
    const model = (searchParams.get("model") || "").trim();
    if (!brand) return redirect(request, `/${LEGACY_LOCALE}`, 308);
    const target =
      brand.toLowerCase() === "incentives"
        ? incentivesPath(LEGACY_LOCALE, model || null)
        : vehiclePath(LEGACY_LOCALE, brand, model || null);
    return redirect(request, target, 308);
  }
  if (["/about", "/compare", "/contact"].includes(pathname)) {
    const query = request.nextUrl.search; // keeps ?ref= on removal-request links
    return redirect(request, `${localizePath(LEGACY_LOCALE, pathname)}${query}`, 308);
  }

  // Anything else without a language: send to the visitor's language (404s are handled there).
  return redirect(request, localizePath(detectLocale(request), pathname) + request.nextUrl.search, 307);
}

export const config = {
  // Skip API routes, Next internals, metadata routes and any file with an extension.
  matcher: ["/((?!api/|_next/|opengraph-image|icon|apple-icon|.*\\..*).*)"],
};
