import type { Metadata } from "next";
import { VehiclePage, vehicleMetadata } from "../../vehiclePage";

export const revalidate = 600;

// Rendered on first request, then cached and refreshed every 10 minutes (ISR).
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ lang: string; brand: string; model: string }>;

export function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return vehicleMetadata(params);
}

export default function ModelPage({ params }: { params: Params }) {
  return <VehiclePage params={params} />;
}
