import { site } from "@/lib/site";

/**
 * Drops pages from Cloudflare's edge cache after the data behind them changed,
 * so nobody sees an old price or a removed trip for the two minutes a cached
 * page may otherwise live (src/lib/edge-cache.ts).
 *
 *   CLOUDFLARE_ZONE_ID    the zone of the site's domain (Overview page, right column)
 *   CLOUDFLARE_API_TOKEN  a token with only Zone → Cache Purge → Purge for that zone
 *
 * Unset, nothing is sent and pages simply expire. Never throws.
 */
export async function purgeEdge(paths: string[]): Promise<"sent" | "not-configured" | "failed" | "nothing"> {
  const zone = process.env.CLOUDFLARE_ZONE_ID?.trim();
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!zone || !token) return "not-configured";
  const files = [...new Set(paths.filter((p) => p.startsWith("/")).map((p) => new URL(p, site.url).toString()))];
  if (!files.length) return "nothing";
  try {
    // Cloudflare takes up to 30 URLs per call on every plan.
    for (let i = 0; i < files.length; i += 30) {
      const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zone)}/purge_cache`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ files: files.slice(i, i + 30) }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) return "failed";
    }
    return "sent";
  } catch {
    return "failed";
  }
}
