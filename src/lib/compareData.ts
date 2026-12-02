/**
 * Vehicles offered in the side-by-side comparator: only brand/model pairs that have at least one
 * VISIBLE report in the database (excluded sources and removed reports do not count).
 * Duplicate spellings of the same vehicle are merged; all their ids are kept for the report query.
 */
import { fetchAll } from "@/lib/fetchAll";
import { isExcludedSource } from "@/lib/providerBlocklist";
import { getCanonicalVehicleKey, isValidCarBrandAndModel, normalizeVehicleIdentity } from "@/lib/validBrands";

export interface CompareVehicle {
  key: string;
  brand: string;
  model: string;
  ids: string[];
}

export async function loadComparableVehicles(): Promise<CompareVehicle[]> {
  try {
    const [vehicles, reports] = await Promise.all([
      fetchAll<{ id: string; brand: string; model: string }>("vehicles", "id, brand, model"),
      fetchAll<{ vehicle_id: string; source_link: string | null }>("reports", "vehicle_id, source_link"),
    ]);

    const withReports = new Set<string>();
    for (const r of reports) {
      if (!isExcludedSource(r.source_link)) withReports.add(r.vehicle_id);
    }

    const map = new Map<string, CompareVehicle>();
    for (const v of vehicles) {
      if (!withReports.has(v.id) || !isValidCarBrandAndModel(v.brand, v.model)) continue;
      const canonical = normalizeVehicleIdentity(v.brand, v.model);
      const key = getCanonicalVehicleKey(canonical.brand, canonical.model);
      const existing = map.get(key);
      if (existing) existing.ids.push(v.id);
      else map.set(key, { key, brand: canonical.brand, model: canonical.model, ids: [v.id] });
    }

    return [...map.values()].sort(
      (a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model)
    );
  } catch (err) {
    console.error("[compareData] could not load vehicles:", err);
    return [];
  }
}
