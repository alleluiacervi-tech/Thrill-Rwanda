import { SITEMAPS, sitemapEntries, type SitemapName } from "@/lib/sitemaps";
import { sitemapXml, xmlResponse } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const name = (await params).name.replace(/\.xml$/, "");
  if (!SITEMAPS.includes(name as SitemapName)) return new Response("Not found", { status: 404 });
  return xmlResponse(sitemapXml(await sitemapEntries(name as SitemapName)));
}
