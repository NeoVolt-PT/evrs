/** Shared server logic for /[lang]/incentives and /[lang]/incentives/[country]. */
import type { Metadata } from "next";
import ResultsView from "@/components/results/ResultsView";
import { isLocale, languageAlternates, localizePath, OG_LOCALES, slugify, type Locale } from "@/lib/i18nRoutes";
import { loadResultsData } from "@/lib/reportsData";
import { SEO_TEXT } from "@/lib/seoText";

export type IncentivesParams = Promise<{ lang: string; country?: string }>;

function toLocale(raw: string): Locale {
  return isLocale(raw) ? raw : "en";
}

/** "united-states" -> "United States" (matches the country labels used by the incentives data). */
function countryFromSlug(slug?: string): string {
  if (!slug) return "";
  return slugify(decodeURIComponent(slug))
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
    .slice(0, 60);
}

export async function incentivesMetadata(params: IncentivesParams): Promise<Metadata> {
  const { lang: rawLang, country: countrySlug } = await params;
  const lang = toLocale(rawLang);
  const t = SEO_TEXT[lang];
  const country = countryFromSlug(countrySlug);
  const subPath = country ? `/incentives/${slugify(country)}` : "/incentives";
  const title = country ? t.incentivesCountryTitle(country) : t.incentivesTitle;
  return {
    title,
    description: t.incentivesDescription,
    alternates: { canonical: localizePath(lang, subPath), languages: languageAlternates(subPath) },
    openGraph: { title, description: t.incentivesDescription, url: localizePath(lang, subPath), type: "website", locale: OG_LOCALES[lang] },
    // Country views are filters of the overview page: reachable, but not separate search results.
    robots: country ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export async function IncentivesPage({ params }: { params: IncentivesParams }) {
  const { country: countrySlug } = await params;
  const country = countryFromSlug(countrySlug);
  const data = await loadResultsData("Incentives", country);
  return <ResultsView brand="Incentives" model={country} initial={data} />;
}
