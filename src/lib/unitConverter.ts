function parseNum(raw: string): number {
  const cleaned = raw.trim();
  // Handle thousands comma vs decimal comma (e.g. "2,716" vs "2,5")
  if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) {
    return parseFloat(cleaned.replace(/,/g, ""));
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    return parseFloat(cleaned.replace(/\./g, ""));
  }
  return parseFloat(cleaned.replace(",", "."));
}

const LITRE_LABEL: Record<string, string> = { pt: "litros", es: "litros", fr: "litres", de: "Liter", en: "liters" };

/**
 * The site shows every figure in metric units (km), in all languages. Imperial values written in
 * report text are converted: miles -> km, mph -> km/h, gallons -> litres, MPG -> L/100km.
 */
export function convertUnitsInText(text: string, lang: string): string {
  if (!text) return "";
  const shortLang = (lang || "en").slice(0, 2).toLowerCase();
  let result = text;

  // 1. mph -> km/h
  result = result.replace(/\b(\d+(?:[.,]\d+)?)\s*(?:mph|mi\/h|miles per hour)\b/gi, (match, numStr) => {
    const val = parseNum(numStr);
    if (Number.isNaN(val)) return match;
    return `${Math.round(val * 1.60934)} km/h`;
  });

  // 2. miles / milhas / Meilen / milles -> km
  result = result.replace(
    /\b(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?:-|\s)?(?:miles|mile|milhas|milha|Meilen|Meile|milles|mi)\b/gi,
    (match, numStr) => {
      const val = parseNum(numStr);
      if (Number.isNaN(val) || val <= 0) return match;
      return `${Math.round(val * 1.60934)} km`;
    }
  );

  // 3. gallons -> litres
  result = result.replace(
    /\b(\d+(?:[.,]\d+)?)\s*(?:gallons|gallon|galões|galão|galones|galón|Gallonen|Gallone|gal)\b/gi,
    (match, numStr) => {
      const val = parseNum(numStr);
      if (Number.isNaN(val) || val <= 0) return match;
      const liters = (val * 3.78541).toFixed(1).replace(/\.0$/, "");
      return `${liters} ${LITRE_LABEL[shortLang] ?? LITRE_LABEL.en}`;
    }
  );

  // 4. MPG -> L/100km
  result = result.replace(/\b(\d+(?:[.,]\d+)?)\s*mpg\b/gi, (match, numStr) => {
    const val = parseNum(numStr);
    if (Number.isNaN(val) || val <= 0) return match;
    return `${(235.215 / val).toFixed(1)} L/100km`;
  });

  return result;
}

/** Range figures are always shown in kilometres. */
export function formatRangeKm(rangeKm: number): string {
  return `${Math.round(rangeKm)} km`;
}
