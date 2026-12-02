import type { Metadata } from "next";
import { isLocale, languageAlternates, localizePath, OG_LOCALES } from "@/lib/i18nRoutes";
import { SEO_TEXT } from "@/lib/seoText";

// Server-side, localised metadata for the client-rendered /compare page.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang = isLocale(raw) ? raw : "en";
  const t = SEO_TEXT[lang];
  return {
    title: t.compareTitle,
    description: t.compareDescription,
    alternates: { canonical: localizePath(lang, "/compare"), languages: languageAlternates("/compare") },
    openGraph: { title: t.compareTitle, description: t.compareDescription, url: localizePath(lang, "/compare"), type: "website", locale: OG_LOCALES[lang] },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
