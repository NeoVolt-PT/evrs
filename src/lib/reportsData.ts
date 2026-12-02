/**
 * Report loading for the vehicle / incentives pages. Runs on the SERVER so the report text is part of
 * the HTML (crawlable by Google and AI answer engines), and the client component receives it as props.
 * Logic moved unchanged from the former client-side useEffect in results/ResultsClient.tsx.
 */
import { supabase } from "@/lib/supabase";
import { CURATED_INCENTIVES, detectCountryFromReport, isIncentiveText } from "@/lib/defaultIncentives";
import { normalizeVehicleIdentity } from "@/lib/validBrands";
import { filterBlockedReports, loadBlockedProviderTerms } from "@/lib/providerBlocklist";

export interface ReportItem {
  id: string;
  vehicle_id: string;
  type: string;
  description: string;
  description_pt?: string;
  description_en?: string;
  source_link?: string | null;
  report_date: string;
  /** When the scraper fetched the source (falls back to report_date for older rows). */
  consulted_at?: string | null;
  /** When the row was inserted into the database. */
  created_at?: string | null;
  language_original?: string;
  contradictory_info?: boolean;
  estimated_range_km?: number | null;
  vehicle_brand?: string;
  vehicle_model?: string;
  model_pt?: string;
  model_en?: string;
  country?: string;
  isActive?: boolean;
  validPeriod?: string;
}

export interface ResultsData {
  reports: ReportItem[];
  averageRangeKm: number | null;
  /** The requested model had no reports, so all reports of the brand are shown. */
  fallbackActive: boolean;
  /** Non-empty when loading failed (the page shows an error message). */
  error: string;
}

const EMPTY: ResultsData = { reports: [], averageRangeKm: null, fallbackActive: false, error: "" };

function alnum(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null) {
    const e = err as { message?: string; details?: string };
    return e.message || e.details || JSON.stringify(err);
  }
  return "Failed to fetch reports";
}

async function loadIncentives(): Promise<ResultsData> {
  const [vRes, rRes, blockRegex] = await Promise.all([
    supabase.from("vehicles").select("id, brand, model"),
    supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(300),
    loadBlockedProviderTerms(),
  ]);
  if (rRes.error) throw rRes.error;

  const vMap = new Map(((vRes.data || []) as { id: string; brand: string; model: string }[]).map((v) => [v.id, v]));
  const dbIncentives: ReportItem[] = [];
  for (const r of (rRes.data || []) as ReportItem[]) {
    const v = vMap.get(r.vehicle_id);
    const combinedText = `${v?.brand || ""} ${v?.model || ""} ${r.description || ""}`;
    if (r.type === "Incentives" || v?.brand === "Incentives" || isIncentiveText(combinedText)) {
      const detectedCountry = detectCountryFromReport(combinedText, v?.model);
      dbIncentives.push({
        ...r,
        type: "Incentives",
        vehicle_brand: v?.brand === "Incentives" ? detectedCountry : v?.brand,
        vehicle_model: v?.brand === "Incentives" ? "" : v?.model,
        country: detectedCountry,
      });
    }
  }
  return { ...EMPTY, reports: [...CURATED_INCENTIVES, ...filterBlockedReports(dbIncentives, blockRegex)] };
}

async function loadVehicle(brand: string, model: string): Promise<ResultsData> {
  const target = normalizeVehicleIdentity(brand, model);
  const targetBrand = alnum(target.brand);
  const targetModel = alnum(target.model || "");

  // Fetch all vehicles of the brand (case-insensitive) and unify model variations
  // like ("Nissan", "Leaf") + ("Nissan", "LEAF") or ("Volkswagen", "ID.4") + ("Volkswagen", "id4").
  const { data: brandVehicles, error: vehicleError } = await supabase
    .from("vehicles")
    .select("id, brand, model")
    .ilike("brand", `%${brand.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  if (vehicleError) throw vehicleError;

  const sameBrand = (brandVehicles || []).filter(
    (v) => alnum(normalizeVehicleIdentity(v.brand, v.model).brand) === targetBrand
  );
  if (sameBrand.length === 0) return EMPTY;

  let matched = sameBrand;
  let fallbackActive = false;
  if (model.trim()) {
    matched = sameBrand.filter((v) => {
      const m = alnum(normalizeVehicleIdentity(v.brand, v.model).model);
      return m === targetModel || m.includes(targetModel) || targetModel.includes(m);
    });
    if (matched.length === 0) {
      matched = sameBrand;
      fallbackActive = true;
    }
  }

  const vehicleIds = matched.map((v) => v.id);
  const vehicleMap = new Map(
    matched.map((v) => {
      const norm = normalizeVehicleIdentity(v.brand, v.model);
      return [v.id, { brand: norm.brand, model: norm.model }];
    })
  );

  const [{ data: reportsData, error: reportsError }, blockRegex, { data: statsData }] = await Promise.all([
    supabase.from("reports").select("*").in("vehicle_id", vehicleIds).order("created_at", { ascending: false }),
    loadBlockedProviderTerms(),
    supabase.from("stats").select("average_range_km").in("vehicle_id", vehicleIds),
  ]);
  if (reportsError) throw reportsError;

  const reports: ReportItem[] = filterBlockedReports((reportsData || []) as ReportItem[], blockRegex).map((r) => {
    const vehicle = vehicleMap.get(r.vehicle_id);
    const isInc = r.type === "Incentives" || isIncentiveText(r.description || "");
    return {
      ...r,
      type: isInc ? "Incentives" : r.type,
      vehicle_brand: vehicle?.brand,
      vehicle_model: vehicle?.model,
      country: isInc ? detectCountryFromReport(r.description || "", vehicle?.model) : undefined,
    };
  });

  const statRanges = ((statsData || []) as { average_range_km: number | null }[])
    .map((s) => (s.average_range_km !== null ? Number(s.average_range_km) : null))
    .filter((v): v is number => v !== null && !Number.isNaN(v) && v > 0);
  const reportRanges = reports
    .map((r) => (typeof r.estimated_range_km === "number" ? r.estimated_range_km : null))
    .filter((v): v is number => v !== null && v > 0);
  const ranges = statRanges.length > 0 ? statRanges : reportRanges;
  const averageRangeKm = ranges.length > 0 ? ranges.reduce((a, b) => a + b, 0) / ranges.length : null;

  return { reports, averageRangeKm, fallbackActive, error: "" };
}

/** Loads the data for a vehicle (brand + optional model) or the incentives overview (brand = "Incentives"). */
export async function loadResultsData(brand: string, model: string): Promise<ResultsData> {
  if (!brand) return EMPTY;
  try {
    return brand.toLowerCase() === "incentives" ? await loadIncentives() : await loadVehicle(brand, model);
  } catch (err) {
    console.error("[reportsData] Failed to load reports:", err);
    let message = errorMessage(err);
    if ((process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co") === "https://placeholder.supabase.co") {
      message += " | __SUPABASE_ENV_ERROR__";
    }
    return { ...EMPTY, error: message };
  }
}
