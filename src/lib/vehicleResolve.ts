/**
 * Turns URL slugs (/ev/{brand}/{model}) back into the real brand/model names stored in the database.
 * Matching is punctuation- and case-insensitive (slug "id-4" == "ID.4", "mercedes-benz" == "Mercedes-Benz").
 */
import { cache } from "react";
import { supabase } from "@/lib/supabase";
import { normalizeVehicleIdentity } from "@/lib/validBrands";

export interface ResolvedSlug {
  brand: string;
  model: string;
  /** Brand exists in the database. */
  brandFound: boolean;
  /** Model slug was given and matches a stored model of that brand. */
  modelFound: boolean;
  /** The lookup itself failed (database error): callers must not 404 or de-index. */
  lookupFailed: boolean;
}

const alnum = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "mercedes-benz" -> "Mercedes Benz", used only when the database has no match. */
function unslug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
    .slice(0, 60);
}

export const resolveVehicleSlug = cache(async (brandSlug: string, modelSlug?: string): Promise<ResolvedSlug> => {
  const fallback = normalizeVehicleIdentity(unslug(brandSlug), modelSlug ? unslug(modelSlug) : "");
  const words = brandSlug.split("-").filter(Boolean).map((w) => w.replace(/[\\%_]/g, ""));
  if (words.length === 0) return { ...fallback, brandFound: false, modelFound: false, lookupFailed: false };

  try {
    const { data, error } = await supabase
      .from("vehicles")
      .select("brand, model")
      .ilike("brand", `%${words.join("%")}%`)
      .limit(1000);
    if (error) throw error;

    const brandKey = alnum(brandSlug);
    const sameBrand = ((data || []) as { brand: string; model: string }[])
      .map((v) => normalizeVehicleIdentity(v.brand, v.model))
      .filter((v) => alnum(v.brand) === brandKey);
    if (sameBrand.length === 0) return { ...fallback, brandFound: false, modelFound: false, lookupFailed: false };

    const brand = sameBrand[0].brand;
    if (!modelSlug) return { brand, model: "", brandFound: true, modelFound: false, lookupFailed: false };

    const modelKey = alnum(modelSlug);
    const match = sameBrand.find((v) => alnum(v.model) === modelKey);
    return match
      ? { brand, model: match.model, brandFound: true, modelFound: true, lookupFailed: false }
      : { brand, model: fallback.model, brandFound: true, modelFound: false, lookupFailed: false };
  } catch (err) {
    console.warn("[vehicleResolve] lookup failed:", err);
    return { ...fallback, brandFound: true, modelFound: Boolean(modelSlug), lookupFailed: true };
  }
});
