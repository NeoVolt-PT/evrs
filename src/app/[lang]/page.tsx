import Home from "./HomeClient";
import { loadHomeStats } from "@/lib/homeData";

// Statistics are rendered on the server and refreshed every 10 minutes (ISR).
export const revalidate = 600;

export default async function HomePage() {
  const stats = await loadHomeStats();
  return <Home stats={stats} />;
}
