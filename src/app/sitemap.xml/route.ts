import { SITEMAPS } from "@/lib/sitemaps";
import { site } from "@/lib/site";
import { sitemapIndexXml, xmlResponse } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

/** The sitemap index: one sitemap per kind of page (src/lib/sitemaps.ts), images and videos in media.xml. */
export function GET() {
  if (process.env.SOFT_LAUNCH_PRIVATE === "true") return xmlResponse(sitemapIndexXml([]));
  return xmlResponse(sitemapIndexXml(SITEMAPS.map((name) => ({ url: new URL(`/sitemaps/${name}.xml`, site.url).toString() }))));
}
