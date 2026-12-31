import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

// Dashboards and auth screens carry no public value and should never appear in an index.
const PRIVATE = ["/account/", "/provider/", "/admin/", "/staff/", "/api/", "/sign-in", "/sign-up"];

/**
 * Search and answer engines named one by one (brief §11.1), so a later rule
 * for one bot can never shut the others out by accident. Google-Extended only
 * governs Gemini training; it does not affect AI Overviews or AI Mode.
 */
const CRAWLERS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Applebot",
  "DuckDuckBot",
];

export default function robots(): MetadataRoute.Robots {
  if (process.env.SOFT_LAUNCH_PRIVATE === "true") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [
      { userAgent: CRAWLERS, allow: "/", disallow: PRIVATE },
      { userAgent: "*", allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
