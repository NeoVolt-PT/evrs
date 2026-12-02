import type { MetadataRoute } from "next";
import { fetchAll } from "@/lib/fetchAll";
import { LOCALES, languageAlternates, localizePath, SITE_URL, slugify } from "@/lib/i18nRoutes";
import { isExcludedSource } from "@/lib/providerBlocklist";
import { getCanonicalVehicleKey, isValidCarBrandAndModel, normalizeVehicleIdentity } from "@/lib/validBrands";

export const revalidate = 3600; // Refresh sitemap every hour

type Freq = "daily" | "weekly" | "monthly" | "yearly";

function latest(a: Date | undefined, b: Date): Date {
  return !a || b > a ? b : a;
}

/** One entry per language for a locale-less path, each listing all language alternates (hreflang). */
function localized(path: string, opts: { lastModified?: Date; changeFrequency: Freq; priority: number }): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    Object.entries(languageAlternates(path)).map(([k, v]) => [k, `${SITE_URL}${v}`])
  );
  return LOCALES.map((lang) => ({
    url: `${SITE_URL}${localizePath(lang, path)}`,
    lastModified: opts.lastModified,
    changeFrequency: opts.changeFrequency,
    priority: opts.priority,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    ...localized("/", { lastModified: now, changeFrequency: "daily", priority: 1.0 }),
    ...localized("/incentives", { lastModified: now, changeFrequency: "daily", priority: 0.9 }),
    ...localized("/compare", { changeFrequency: "weekly", priority: 0.8 }),
    ...localized("/about", { changeFrequency: "monthly", priority: 0.6 }),
    ...localized("/contact", { changeFrequency: "yearly", priority: 0.3 }),
  ];

  try {
    const [vehicles, reports] = await Promise.all([
      fetchAll<{ id: string; brand: string; model: string }>("vehicles", "id, brand, model"),
      fetchAll<{ vehicle_id: string; created_at: string; source_link: string | null }>(
        "reports",
        "vehicle_id, created_at, source_link"
      ),
    ]);

    // Last visible report per vehicle: only vehicles with visible reports get URLs (no empty pages).
    const lastReportByVehicle = new Map<string, Date>();
    for (const r of reports) {
      if (isExcludedSource(r.source_link)) continue;
      const d = new Date(r.created_at);
      if (!Number.isNaN(d.getTime())) lastReportByVehicle.set(r.vehicle_id, latest(lastReportByVehicle.get(r.vehicle_id), d));
    }

    const brandLastMod = new Map<string, { brand: string; date: Date }>();
    const modelLastMod = new Map<string, { brand: string; model: string; date: Date }>();
    for (const v of vehicles) {
      const date = lastReportByVehicle.get(v.id);
      if (!date || !isValidCarBrandAndModel(v.brand, v.model)) continue;
      const { brand, model } = normalizeVehicleIdentity(v.brand, v.model);
      const brandKey = slugify(brand);
      brandLastMod.set(brandKey, { brand, date: latest(brandLastMod.get(brandKey)?.date, date) });
      const modelKey = getCanonicalVehicleKey(brand, model);
      modelLastMod.set(modelKey, { brand, model, date: latest(modelLastMod.get(modelKey)?.date, date) });
    }

    // Same slugs as the page canonicals (app/[lang]/ev/vehiclePage.tsx).
    for (const { brand, date } of brandLastMod.values()) {
      entries.push(...localized(`/ev/${slugify(brand)}`, { lastModified: date, changeFrequency: "daily", priority: 0.8 }));
    }
    for (const { brand, model, date } of modelLastMod.values()) {
      if (!slugify(model)) continue;
      entries.push(
        ...localized(`/ev/${slugify(brand)}/${slugify(model)}`, { lastModified: date, changeFrequency: "weekly", priority: 0.7 })
      );
    }
  } catch (err) {
    console.error("Sitemap generation fallback (static pages only):", err);
  }

  return entries;
}
