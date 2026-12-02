import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";
import { isExcludedSource } from "@/lib/providerBlocklist";
import {
  getCanonicalVehicleKey,
  isValidCarBrandAndModel,
  normalizeVehicleIdentity,
} from "@/lib/validBrands";

export const revalidate = 3600; // Refresh sitemap every hour

const BASE_URL = "https://www.neovolt.app";
const PAGE_SIZE = 1000; // Supabase returns at most 1000 rows per request
const MAX_ROWS = 50_000;

/** Reads every row of a query in 1000-row pages (a single select would silently stop at 1000). */
async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE_SIZE) {
    const { data, error } = await supabase.from(table).select(columns).range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...((data || []) as T[]));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}

function latest(a: Date | undefined, b: Date): Date {
  return !a || b > a ? b : a;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/compare`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE_URL}/results?brand=Incentives`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/contact`, changeFrequency: "yearly", priority: 0.3 },
  ];

  try {
    const [vehicles, reports] = await Promise.all([
      fetchAll<{ id: string; brand: string; model: string }>("vehicles", "id, brand, model"),
      fetchAll<{ vehicle_id: string; created_at: string; source_link: string | null }>(
        "reports",
        "vehicle_id, created_at, source_link"
      ),
    ]);

    // Last published report per vehicle (only vehicles with visible reports get a URL: no empty pages).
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

      const brandKey = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
      const b = brandLastMod.get(brandKey);
      brandLastMod.set(brandKey, { brand, date: latest(b?.date, date) });

      const modelKey = getCanonicalVehicleKey(brand, model);
      const m = modelLastMod.get(modelKey);
      modelLastMod.set(modelKey, { brand, model, date: latest(m?.date, date) });
    }

    // Same parameter order/normalisation as the page canonical (results/page.tsx).
    for (const { brand, date } of brandLastMod.values()) {
      entries.push({
        url: `${BASE_URL}/results?${new URLSearchParams({ brand })}`,
        lastModified: date,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
    for (const { brand, model, date } of modelLastMod.values()) {
      entries.push({
        url: `${BASE_URL}/results?${new URLSearchParams({ brand, model })}`,
        lastModified: date,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch (err) {
    console.error("Sitemap generation fallback (static pages only):", err);
  }

  return entries;
}
