import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import { Providers } from "@/components/Providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import ConsentBanner from "@/components/ConsentBanner";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { isLocale, languageAlternates, LOCALES, OG_LOCALES, type Locale } from "@/lib/i18nRoutes";
import { SEO_TEXT } from "@/lib/seoText";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The 5 languages are pre-rendered. Unknown languages are rejected with notFound() below rather than
// dynamicParams = false, because that flag is inherited and would 404 every on-demand vehicle page.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  const t = SEO_TEXT[lang];
  return {
    metadataBase: new URL("https://www.neovolt.app"),
    title: { default: t.siteTitle, template: "%s | EVRS by NeoVolt-PT" },
    description: t.siteDescription,
    authors: [{ name: "NeoVolt-PT", url: "https://www.neovolt.app" }],
    creator: "NeoVolt-PT",
    publisher: "NeoVolt-PT",
    // Home canonical + hreflang; every other route sets its own in generateMetadata.
    alternates: { canonical: `/${lang}`, languages: languageAlternates("/") },
    // Google Search Console HTML-tag verification: set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in Vercel.
    verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : undefined,
    openGraph: {
      type: "website",
      locale: OG_LOCALES[lang],
      alternateLocale: LOCALES.filter((l) => l !== lang).map((l) => OG_LOCALES[l]),
      url: `/${lang}`,
      siteName: "EVRS | by NeoVolt-PT",
      title: t.siteTitle,
      description: t.siteDescription,
    },
    twitter: { card: "summary_large_image", title: t.siteTitle, description: t.siteDescription },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
    },
  };
}

const jsonLdSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://www.neovolt.app/#website",
      name: "EVRS | by NeoVolt-PT",
      alternateName: "EVRS",
      url: "https://www.neovolt.app",
      description:
        "Worldwide Electric Vehicle real-world range, battery, and mechanical reliability tracker.",
      inLanguage: ["pt-PT", "en", "fr", "es", "de"],
      publisher: { "@id": "https://www.neovolt.app/#organization" },
      // SearchAction removed: Google retired the sitelinks search box in Nov 2024.
    },
    {
      "@type": "Organization",
      "@id": "https://www.neovolt.app/#organization",
      name: "NeoVolt-PT",
      url: "https://www.neovolt.app",
      founder: {
        "@type": "Person",
        name: "Filipe Fernandes",
        url: "https://jfilipefernandes.com",
      },
    },
  ],
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ lang: string }> }>) {
  const { lang: raw } = await params;
  if (!isLocale(raw)) notFound();
  const lang: Locale = raw;
  return (
    <html
      lang={lang}
      data-theme="dark"
      // The pre-paint script may switch data-theme to the saved value before hydration.
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema).replace(/</g, "\\u003c") }}
        />
        <GoogleAnalytics />
        <Providers lang={lang}>
          <Header />
          <div className="flex-grow">
            {children}
          </div>
          <Footer />
          <ConsentBanner />
        </Providers>
      </body>
    </html>
  );
}
