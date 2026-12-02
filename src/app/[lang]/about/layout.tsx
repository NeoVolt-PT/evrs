import type { Metadata } from "next";
import { isLocale, languageAlternates, localizePath, OG_LOCALES } from "@/lib/i18nRoutes";
import { SEO_TEXT } from "@/lib/seoText";

// Server-side, localised metadata for the client-rendered /about page.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang = isLocale(raw) ? raw : "en";
  const t = SEO_TEXT[lang];
  return {
    title: t.aboutTitle,
    description: t.aboutDescription,
    alternates: { canonical: localizePath(lang, "/about"), languages: languageAlternates("/about") },
    openGraph: { title: t.aboutTitle, description: t.aboutDescription, url: localizePath(lang, "/about"), type: "website", locale: OG_LOCALES[lang] },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
