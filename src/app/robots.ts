import type { MetadataRoute } from "next";

/**
 * All crawlers (Googlebot, Bingbot, and AI search crawlers such as OAI-SearchBot / PerplexityBot)
 * may index public pages. Only API routes and personalised removal-request links are excluded.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/*/contact?ref=", "/contact?ref="],
      },
    ],
    sitemap: "https://www.neovolt.app/sitemap.xml",
  };
}
