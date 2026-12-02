import CompareClient from "./CompareClient";
import { loadComparableVehicles } from "@/lib/compareData";

// The vehicle list changes only when the daily scraper runs; refresh it every 10 minutes.
export const revalidate = 600;

export default async function ComparePage() {
  const vehicles = await loadComparableVehicles();
  return <CompareClient vehicles={vehicles} />;
}
