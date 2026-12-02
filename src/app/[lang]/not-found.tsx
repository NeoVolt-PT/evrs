"use client";

import Link from "next/link";
import { localizePath } from "@/lib/i18nRoutes";
import { SEO_TEXT } from "@/lib/seoText";
import { useLocale } from "@/lib/useLocale";

/** Localised 404 (e.g. an unknown vehicle brand). */
export default function NotFound() {
  const lang = useLocale();
  return (
    <main className="max-w-2xl mx-auto px-6 py-24 text-center space-y-6">
      <p className="text-6xl font-extrabold text-primary">404</p>
      <h1 className="text-2xl font-bold text-white">{SEO_TEXT[lang].notFoundTitle}</h1>
      <Link
        href={localizePath(lang, "/")}
        className="inline-block px-5 py-2.5 rounded-lg border border-border bg-card hover:bg-border transition text-sm"
      >
        ← EVRS
      </Link>
    </main>
  );
}
