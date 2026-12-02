/**
 * Homepage statistics, computed on the server (crawlable, and complete thanks to pagination).
 * Only vehicles with at least one VISIBLE report count: excluded sources (Reddit) and removed reports
 * no longer inflate the Brands / Models / Reports totals.
 */
import { fetchAll } from "@/lib/fetchAll";
import { isExcludedSource } from "@/lib/providerBlocklist";
import { getCanonicalVehicleKey, isValidCarBrandAndModel, normalizeVehicleIdentity } from "@/lib/validBrands";

export interface RankedVehicle {
  brand: string;
  model: string;
  count: number;
  createdAt?: string;
}

export interface HomeStats {
  brandCount: number | null;
  modelCount: number | null;
  reportCount: number | null;
  /** All vehicles with reports, most reported first (search autocomplete). */
  vehicles: RankedVehicle[];
  topVehicles: RankedVehicle[];
  latestVehicles: RankedVehicle[];
}

export const EMPTY_HOME_STATS: HomeStats = {
  brandCount: null,
  modelCount: null,
  reportCount: null,
  vehicles: [],
  topVehicles: [],
  latestVehicles: [],
};

export async function loadHomeStats(): Promise<HomeStats> {
  try {
    const [vehicles, reports] = await Promise.all([
      fetchAll<{ id: string; brand: string; model: string }>("vehicles", "id, brand, model"),
      fetchAll<{ vehicle_id: string; created_at: string | null; source_link: string | null }>(
        "reports",
        "vehicle_id, created_at, source_link"
      ),
    ]);

    let reportCount = 0;
    const countByVehicle = new Map<string, number>();
    const latestByVehicle = new Map<string, string>();
    for (const r of reports) {
      if (isExcludedSource(r.source_link)) continue;
      reportCount += 1;
      countByVehicle.set(r.vehicle_id, (countByVehicle.get(r.vehicle_id) || 0) + 1);
      if (r.created_at && r.created_at > (latestByVehicle.get(r.vehicle_id) || "")) {
        latestByVehicle.set(r.vehicle_id, r.created_at);
      }
    }

    const aggregated = new Map<string, RankedVehicle>();
    const brands = new Set<string>();
    for (const v of vehicles) {
      const count = countByVehicle.get(v.id) || 0;
      if (count === 0 || !isValidCarBrandAndModel(v.brand, v.model)) continue;
      const canonical = normalizeVehicleIdentity(v.brand, v.model);
      brands.add(canonical.brand);
      const key = getCanonicalVehicleKey(canonical.brand, canonical.model);
      const latest = latestByVehicle.get(v.id) || "";
      const existing = aggregated.get(key);
      if (!existing) {
        aggregated.set(key, { brand: canonical.brand, model: canonical.model, count, createdAt: latest });
      } else {
        existing.count += count;
        if (latest > (existing.createdAt || "")) existing.createdAt = latest;
      }
    }

    const list = [...aggregated.values()];
    const byCount = [...list].sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
    const byLatest = [...list].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

    return {
      brandCount: brands.size,
      modelCount: list.length,
      reportCount,
      vehicles: byCount,
      topVehicles: byCount.slice(0, 16),
      latestVehicles: byLatest.slice(0, 16),
    };
  } catch (err) {
    console.error("[homeData] Failed to load homepage statistics:", err);
    return EMPTY_HOME_STATS;
  }
}
