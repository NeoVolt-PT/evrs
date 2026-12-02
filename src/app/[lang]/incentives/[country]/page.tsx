import type { Metadata } from "next";
import { IncentivesPage, incentivesMetadata } from "../incentivesPage";

export const revalidate = 600;

// Rendered on first request, then cached and refreshed every 10 minutes (ISR).
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ lang: string; country: string }>;

export function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return incentivesMetadata(params);
}

export default function Page({ params }: { params: Params }) {
  return <IncentivesPage params={params} />;
}
