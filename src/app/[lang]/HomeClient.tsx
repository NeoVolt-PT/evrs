"use client";

import SearchBar from "@/components/SearchBar";
import MonetizationCards from "@/components/MonetizationCards";
import { useTranslation } from "react-i18next";
import { trackEvent } from "@/lib/analytics";
import Link from "next/link";
import type { HomeStats } from "@/lib/homeData";
import { incentivesPath, vehiclePath } from "@/lib/i18nRoutes";
import { useLocale } from "@/lib/useLocale";

/** Homepage UI. Statistics are computed on the server (lib/homeData) so they are in the HTML. */
export default function Home({ stats }: { stats: HomeStats }) {
  const { t } = useTranslation();
  const lang = useLocale();
  const { brandCount, modelCount, reportCount, vehicles, topVehicles, latestVehicles } = stats;

  return (
    <main className="flex flex-col items-center justify-center px-6 py-10 bg-transparent text-foreground mt-6 mb-20">
      <div className="max-w-4xl w-full space-y-8 text-center">
        {/* Live Telemetry Pulse Badge */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-mono tracking-wider uppercase shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          {t("hero_live_badge")}
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight">
          {t("title_main")}{" "}
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-blue-400 bg-clip-text text-transparent">
            {t("title_sub")}
          </span>
        </h1>
        <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto">
          {t("description")}
        </p>

        {/* Stats Cards */}
        <div className="flex flex-wrap items-center justify-center gap-5 mt-2">
          <div className="glow-card flex flex-col items-center p-5 bg-card/80 backdrop-blur border border-border rounded-2xl min-w-[155px]">
            <span className="text-3xl md:text-4xl font-mono font-extrabold text-emerald-400">
              {brandCount !== null ? brandCount : "—"}
            </span>
            <span className="text-xs uppercase tracking-wider text-gray-400 mt-1.5 font-semibold">
              {t("brands")}
            </span>
          </div>
          <div className="glow-card flex flex-col items-center p-5 bg-card/80 backdrop-blur border border-border rounded-2xl min-w-[155px]">
            <span className="text-3xl md:text-4xl font-mono font-extrabold text-blue-400">
              {modelCount !== null ? modelCount : "—"}
            </span>
            <span className="text-xs uppercase tracking-wider text-gray-400 mt-1.5 font-semibold">
              {t("models")}
            </span>
          </div>
          {reportCount !== null && (
            <div className="glow-card flex flex-col items-center p-5 bg-card/80 backdrop-blur border border-border rounded-2xl min-w-[155px]">
              <span className="text-3xl md:text-4xl font-mono font-extrabold text-orange-400">
                {reportCount}
              </span>
              <span className="text-xs uppercase tracking-wider text-gray-400 mt-1.5 font-semibold">
                {t("reports_stat")}
              </span>
            </div>
          )}
        </div>
        
        <SearchBar vehicles={vehicles} />

        {/* Quick CTA to EV Incentives, Discounts & Political Measures by Country */}
        <div className="pt-2 flex justify-center">
          <Link
            href={incentivesPath(lang)}
            onClick={() =>
              trackEvent("search_vehicle", {
                brand: "Incentives",
                model: "All Countries",
                source: "home_incentives_cta",
              })
            }
            className="px-5 py-2.5 rounded-full bg-purple-900/30 hover:bg-purple-900/50 text-purple-300 border border-purple-500/40 text-xs sm:text-sm font-semibold transition shadow-sm"
          >
            🏛️ {t("incentives_hero_btn")}
          </Link>
        </div>

        {topVehicles.length > 0 && (
          <div className="pt-6 text-left space-y-6">
            <div>
              <h2 className="text-xs uppercase tracking-wider text-emerald-400 font-semibold mb-3 text-center">
                {t("browse_vehicles")}
              </h2>
              <div className="flex flex-wrap justify-center gap-2">
                {topVehicles.map((v) => {
                  const hasSpecificModel =
                    v.model && v.model !== "General" && v.model !== "Unknown" && v.model !== "Multiple";
                  const href = vehiclePath(lang, v.brand, hasSpecificModel ? v.model : null);
                  const displayModel = hasSpecificModel ? ` ${v.model}` : "";
                  return (
                    <Link
                      key={`top-${v.brand}-${v.model}`}
                      href={href}
                      onClick={() =>
                        trackEvent("search_vehicle", {
                          brand: v.brand,
                          model: v.model || "All",
                          source: "home_top_vehicles",
                        })
                      }
                      className="px-3 py-1.5 text-xs rounded-full bg-card border border-border hover:border-primary hover:text-primary transition-colors flex items-center gap-1.5"
                    >
                      <span>
                        <strong className="text-white">{v.brand}</strong>
                        {displayModel && <span className="text-gray-300">{displayModel}</span>}
                      </span>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-primary/15 text-primary border border-primary/30">
                        {v.count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {latestVehicles.length > 0 && (
              <div className="pt-4 border-t border-border/40">
                <h2 className="text-xs uppercase tracking-wider text-blue-400 font-semibold mb-3 text-center">
                  {t("latest_vehicles")}
                </h2>
                <div className="flex flex-wrap justify-center gap-2">
                  {latestVehicles.map((v) => {
                    const hasSpecificModel =
                      v.model && v.model !== "General" && v.model !== "Unknown" && v.model !== "Multiple";
                    const href = vehiclePath(lang, v.brand, hasSpecificModel ? v.model : null);
                    const displayModel = hasSpecificModel ? ` ${v.model}` : "";
                    return (
                      <Link
                        key={`latest-${v.brand}-${v.model}`}
                        href={href}
                        onClick={() =>
                          trackEvent("search_vehicle", {
                            brand: v.brand,
                            model: v.model || "All",
                            source: "home_latest_vehicles",
                          })
                        }
                        className="px-3 py-1.5 text-xs rounded-full bg-card/70 border border-border hover:border-blue-400 hover:text-blue-400 transition-colors flex items-center gap-1.5"
                      >
                        <span>
                          <strong className="text-gray-200">{v.brand}</strong>
                          {displayModel && <span className="text-gray-400">{displayModel}</span>}
                        </span>
                        {v.count > 0 && (
                          <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">
                            {v.count}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Contextual EV Monetization & Partner Cards right below vehicles */}
        <div className="pt-4 text-left">
          <MonetizationCards />
        </div>
      </div>
    </main>
  );
}
