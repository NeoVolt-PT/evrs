/**
 * EVRS Index (0–100): severity-weighted Bayesian average over the SCORED report categories.
 *
 * Each scored report is worth a value between 0 (worst) and 1 (best):
 *   Positives 1.00 · Real Range 0.75 · Electronics 0.35 · Mechanical 0.20 · Battery 0.00
 * Reports flagged as contradictory count with half weight (less certainty).
 * The average is pulled toward a neutral 50 by PRIOR_WEIGHT virtual reports, so a vehicle with very
 * few reports cannot reach an extreme score.
 * Informational and Incentives reports are listed on the site but never scored.
 */

export type ReportCategory =
  | "Positives"
  | "Real Range"
  | "Battery"
  | "Mechanical"
  | "Electronics"
  | "Informational"
  | "Incentives";

export const CATEGORY_VALUE: Partial<Record<ReportCategory, number>> = {
  Positives: 1.0,
  "Real Range": 0.75,
  Electronics: 0.35,
  Mechanical: 0.2,
  Battery: 0.0,
};

/** Categories that are problems (shown as issues in the gauge). */
export const ISSUE_CATEGORIES: ReportCategory[] = ["Electronics", "Mechanical", "Battery"];

/** Display order of the gauge bars. */
export const SCORED_CATEGORIES: ReportCategory[] = ["Positives", "Real Range", "Electronics", "Mechanical", "Battery"];

export const PRIOR_WEIGHT = 3;
export const PRIOR_SCORE = 50;
const CONTRADICTORY_WEIGHT = 0.5;

export interface ScoredInput {
  type: string;
  contradictory_info?: boolean;
}

export interface EvrsScore {
  score: number;
  /** Number of scored reports (excludes Informational / Incentives / unknown types). */
  total: number;
  counts: Record<string, number>;
  issueCount: number;
  /** Reports listed but not scored (Informational). */
  informationalCount: number;
}

export function isScored(type: string): boolean {
  return Object.prototype.hasOwnProperty.call(CATEGORY_VALUE, type);
}

export function computeEvrsScore(reports: ScoredInput[]): EvrsScore {
  const counts: Record<string, number> = {};
  let weightSum = 0;
  let valueSum = 0;
  let informationalCount = 0;

  for (const r of reports) {
    if (r.type === "Informational") informationalCount++;
    if (!isScored(r.type)) continue;
    counts[r.type] = (counts[r.type] || 0) + 1;
    const w = r.contradictory_info ? CONTRADICTORY_WEIGHT : 1;
    weightSum += w;
    valueSum += w * (CATEGORY_VALUE[r.type as ReportCategory] ?? 0);
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const issueCount = ISSUE_CATEGORIES.reduce((a, c) => a + (counts[c] || 0), 0);
  const raw = (PRIOR_SCORE * PRIOR_WEIGHT + 100 * valueSum) / (PRIOR_WEIGHT + weightSum);
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  return { score, total, counts, issueCount, informationalCount };
}
