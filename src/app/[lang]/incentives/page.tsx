import type { Metadata } from "next";
import { IncentivesPage, incentivesMetadata } from "./incentivesPage";

export const revalidate = 600;

type Params = Promise<{ lang: string }>;

export function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return incentivesMetadata(params);
}

export default function Page({ params }: { params: Params }) {
  return <IncentivesPage params={params} />;
}
