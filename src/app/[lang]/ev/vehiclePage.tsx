/**
 * Shared server logic for /[lang]/ev/[brand] and /[lang]/ev/[brand]/[model]:
 * slug resolution, localised metadata + hreflang, canonical-slug redirects, server-loaded reports.
 */
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ResultsView from "@/components/results/ResultsView";
import { isLocale, languageAlternates, localizePath, OG_LOCALES, SITE_URL, slugify, type Locale } from "@/lib/i18nRoutes";
import { jsonLd } from "@/lib/jsonLd";
import { loadResultsData } from "@/lib/reportsData";
import { SEO_TEXT } from "@/lib/seoText";
import { resolveVehicleSlug } from "@/lib/vehicleResolve";

export type VehicleParams = Promise<{ lang: string; brand: string; model?: string }>;

function toLocale(raw: string): Locale {
  return isLocale(raw) ? raw : "en";
}

function vehicleSubPath(brand: string, model?: string): string {
  return model ? `/ev/${slugify(brand)}/${slugify(model)}` : `/ev/${slugify(brand)}`;
}

export async function vehicleMetadata(params: VehicleParams): Promise<Metadata> {
  const { lang: rawLang, brand: brandSlug, model: modelSlug } = await params;
  const lang = toLocale(rawLang);
  const t = SEO_TEXT[lang];
  const v = await resolveVehicleSlug(brandSlug, modelSlug);
  if (!v.brandFound) return { title: t.notFoundTitle, robots: { index: false, follow: true } };

  const name = v.model ? `${v.brand} ${v.model}` : v.brand;
  const title = v.model ? t.vehicleTitle(name) : t.brandTitle(v.brand);
  const description = v.model ? t.vehicleDescription(name) : t.brandDescription(v.brand);
  const subPath = vehicleSubPath(v.brand, modelSlug ? v.model : undefined);
  // A model that does not exist shows the brand's reports as a fallback: useful for people, thin for Google.
  const indexable = v.lookupFailed || !modelSlug || v.modelFound;

  return {
    title,
    description,
    alternates: { canonical: localizePath(lang, subPath), languages: languageAlternates(subPath) },
    openGraph: { title, description, url: localizePath(lang, subPath), type: "website", locale: OG_LOCALES[lang] },
    twitter: { title, description },
    robots: indexable
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" } }
      : { index: false, follow: true },
  };
}

export async function VehiclePage({ params }: { params: VehicleParams }) {
  const { lang: rawLang, brand: brandSlug, model: modelSlug } = await params;
  const lang = toLocale(rawLang);
  const v = await resolveVehicleSlug(brandSlug, modelSlug);
  if (!v.brandFound) notFound();

  // One URL per vehicle: /en/ev/Tesla/Model_3 -> /en/ev/tesla/model-3
  const canonicalSub = vehicleSubPath(v.brand, modelSlug ? v.model : undefined);
  const requestedSub = modelSlug ? `/ev/${brandSlug}/${modelSlug}` : `/ev/${brandSlug}`;
  if (!v.lookupFailed && decodeURIComponent(requestedSub) !== canonicalSub) {
    permanentRedirect(localizePath(lang, canonicalSub));
  }

  const data = await loadResultsData(v.brand, modelSlug ? v.model : "");

  const crumbs = [
    { name: "EVRS", path: localizePath(lang, "/") },
    { name: v.brand, path: localizePath(lang, vehicleSubPath(v.brand)) },
    ...(modelSlug ? [{ name: `${v.brand} ${v.model}`, path: localizePath(lang, canonicalSub) }] : []),
  ];
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE_URL}${c.path}` })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />
      <ResultsView brand={v.brand} model={modelSlug ? v.model : ""} initial={data} />
    </>
  );
}
