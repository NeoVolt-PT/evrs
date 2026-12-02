/**
 * Report categories: translation key and colours, shared by the gauge, report badges and filters.
 * Class strings are written out in full so Tailwind can see them. Every colour family used here is
 * mirrored in the light theme (scripts/gen-light-theme.mjs), so the same classes work in both themes.
 */

export interface CategoryStyle {
  labelKey: string;
  /** Text colour (gauge label). */
  text: string;
  /** Solid fill (gauge dot and bar). */
  fill: string;
  /** Badge on a report card. */
  badge: string;
  /** Filter pill, not selected / selected. */
  filterIdle: string;
  filterSelected: string;
}

export const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  Positives: {
    labelKey: "type_positives",
    text: "text-emerald-400",
    fill: "bg-emerald-500",
    badge: "bg-emerald-900/30 text-emerald-400 border border-emerald-900/50",
    filterIdle: "bg-emerald-900/30 text-emerald-400 border-emerald-900/50 hover:bg-emerald-900/50",
    filterSelected: "bg-emerald-500/30 text-emerald-200 border-emerald-400 ring-2 ring-emerald-500/40",
  },
  "Real Range": {
    labelKey: "type_real_range",
    text: "text-blue-400",
    fill: "bg-blue-500",
    badge: "bg-blue-900/30 text-blue-400 border border-blue-900/50",
    filterIdle: "bg-blue-900/30 text-blue-400 border-blue-900/50 hover:bg-blue-900/50",
    filterSelected: "bg-blue-500/30 text-blue-200 border-blue-400 ring-2 ring-blue-500/40",
  },
  // Issues, from least to most severe: yellow -> orange -> red.
  Electronics: {
    labelKey: "type_electronics",
    text: "text-yellow-400",
    fill: "bg-yellow-500",
    badge: "bg-yellow-900/30 text-yellow-300 border border-yellow-700/50",
    filterIdle: "bg-yellow-900/30 text-yellow-300 border-yellow-700/50 hover:bg-yellow-900/50",
    filterSelected: "bg-yellow-500/30 text-yellow-100 border-yellow-400 ring-2 ring-yellow-500/40",
  },
  Mechanical: {
    labelKey: "type_mechanical",
    text: "text-orange-400",
    fill: "bg-orange-500",
    badge: "bg-orange-900/30 text-orange-400 border border-orange-900/50",
    filterIdle: "bg-orange-900/30 text-orange-400 border-orange-900/50 hover:bg-orange-900/50",
    filterSelected: "bg-orange-500/30 text-orange-200 border-orange-400 ring-2 ring-orange-500/40",
  },
  Battery: {
    labelKey: "type_battery",
    text: "text-red-400",
    fill: "bg-red-500",
    badge: "bg-red-900/30 text-red-400 border border-red-900/50",
    filterIdle: "bg-red-900/30 text-red-400 border-red-900/50 hover:bg-red-900/50",
    filterSelected: "bg-red-500/30 text-red-200 border-red-400 ring-2 ring-red-500/40",
  },
  Informational: {
    labelKey: "type_informational",
    text: "text-slate-300",
    fill: "bg-slate-500",
    badge: "bg-slate-800/40 text-slate-300 border border-slate-600/50",
    filterIdle: "bg-slate-800/40 text-slate-300 border-slate-600/50 hover:bg-slate-800/60",
    filterSelected: "bg-slate-500/30 text-slate-100 border-slate-400 ring-2 ring-slate-500/40",
  },
  Incentives: {
    labelKey: "type_incentives",
    text: "text-purple-300",
    fill: "bg-purple-500",
    badge: "bg-purple-900/30 text-purple-300 border border-purple-500/50",
    filterIdle: "bg-purple-900/30 text-purple-300 border-purple-500/50 hover:bg-purple-900/50",
    filterSelected: "bg-purple-500/30 text-purple-200 border-purple-400 ring-2 ring-purple-500/40",
  },
};

export function categoryStyle(type: string): CategoryStyle {
  return CATEGORY_STYLES[type] ?? CATEGORY_STYLES.Positives;
}
