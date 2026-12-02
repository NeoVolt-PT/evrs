import seed from "./providerBlocklist.seed.json";
import { supabase } from "@/lib/supabase";

export interface BlockedProvider {
  name: string;
  aliases?: string[] | null;
}

const MIN_TERM_LENGTH = 4;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds one case-insensitive regex from provider names + aliases. Word separators in a term
 * (space, hyphen, dot, underscore) match any of those or nothing, so "car vertical",
 * "car-vertical" and "carvertical" all match. Terms shorter than 4 chars are ignored to
 * avoid over-blocking.
 */
export function buildBlocklistRegex(providers: BlockedProvider[]): RegExp | null {
  const terms = new Set<string>();
  for (const p of providers) {
    for (const raw of [p.name, ...(p.aliases || [])]) {
      const term = (raw || "").trim().toLowerCase();
      if (term.replace(/[^a-z0-9]/g, "").length >= MIN_TERM_LENGTH) terms.add(term);
    }
  }
  if (terms.size === 0) return null;
  const patterns = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((term) => term.split(/[\s\-._]+/).filter(Boolean).map(escapeRegExp).join("[\\s\\-._]*"));
  return new RegExp(`(?<![a-z0-9])(?:${patterns.join("|")})(?![a-z0-9])`, "i");
}

export const SEED_PROVIDERS: BlockedProvider[] = seed.providers;

/** Seed list merged with providers discovered by the scraper (Supabase `blocked_providers`). */
export async function loadBlockedProviderTerms(): Promise<RegExp | null> {
  let discovered: BlockedProvider[] = [];
  try {
    const { data, error } = await supabase.from("blocked_providers").select("name, aliases");
    if (error) {
      console.warn("[blocklist] Could not load discovered providers, using seed only:", error.message);
    } else {
      discovered = (data || []) as BlockedProvider[];
    }
  } catch (err) {
    console.warn("[blocklist] Could not load discovered providers, using seed only:", err);
  }
  return buildBlocklistRegex([...SEED_PROVIDERS, ...discovered]);
}

interface FilterableReport {
  description?: string | null;
  description_pt?: string | null;
  description_en?: string | null;
  source_link?: string | null;
  vehicle_brand?: string | null;
  vehicle_model?: string | null;
}

/** Sources whose content is not published on the platform (Reddit: commercial reuse requires a Reddit licence). */
const EXCLUDED_SOURCE_HOSTS = ["reddit.com", "redd.it"];

export function isExcludedSource(link: string | null | undefined): boolean {
  if (!link) return false;
  try {
    const host = new URL(link).hostname.toLowerCase();
    return EXCLUDED_SOURCE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Removes publications from excluded sources and any whose text or source URL references a blocked provider. */
export function filterBlockedReports<T extends FilterableReport>(reports: T[], regex: RegExp | null): T[] {
  const allowed = reports.filter((r) => !isExcludedSource(r.source_link));
  if (!regex) return allowed;
  return allowed.filter((r) => {
    const haystack = [r.description, r.description_pt, r.description_en, r.source_link, r.vehicle_brand, r.vehicle_model]
      .filter(Boolean)
      .join(" \n ");
    return !regex.test(haystack);
  });
}
