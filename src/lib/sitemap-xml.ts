/**
 * Sitemap XML with Google's image and video extensions. Split sitemaps are
 * listed from a sitemap index at /sitemap.xml (src/app/sitemap.xml/route.ts).
 */

export type SitemapImage = { loc: string; title?: string; caption?: string };
export type SitemapVideo = {
  title: string;
  description: string;
  thumbnailLoc: string;
  contentLoc: string;
  /** Seconds. */
  duration?: number;
  /** ISO 8601. */
  publicationDate?: string;
};
export type SitemapEntry = {
  url: string;
  /** Only a stored date. Never the time the sitemap was built. */
  lastModified?: Date | string;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
  images?: SitemapImage[];
  videos?: SitemapVideo[];
  /**
   * What the page shows, for change tracking only (src/lib/search-sync.ts);
   * never written to the XML. Without it the entry itself is compared.
   */
  content?: unknown;
};

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const iso = (value: Date | string) => (value instanceof Date ? value.toISOString() : value);

export function sitemapXml(entries: SitemapEntry[]) {
  const rows = entries.map((entry) => {
    const parts = [`<loc>${escape(entry.url)}</loc>`];
    if (entry.lastModified) parts.push(`<lastmod>${escape(iso(entry.lastModified))}</lastmod>`);
    if (entry.changeFrequency) parts.push(`<changefreq>${entry.changeFrequency}</changefreq>`);
    if (entry.priority !== undefined) parts.push(`<priority>${entry.priority.toFixed(1)}</priority>`);
    for (const image of entry.images ?? []) {
      parts.push(
        `<image:image><image:loc>${escape(image.loc)}</image:loc>${image.title ? `<image:title>${escape(image.title)}</image:title>` : ""}${image.caption ? `<image:caption>${escape(image.caption)}</image:caption>` : ""}</image:image>`,
      );
    }
    for (const video of entry.videos ?? []) {
      parts.push(
        [
          "<video:video>",
          `<video:thumbnail_loc>${escape(video.thumbnailLoc)}</video:thumbnail_loc>`,
          `<video:title>${escape(video.title)}</video:title>`,
          `<video:description>${escape(video.description)}</video:description>`,
          `<video:content_loc>${escape(video.contentLoc)}</video:content_loc>`,
          video.duration ? `<video:duration>${Math.round(video.duration)}</video:duration>` : "",
          video.publicationDate ? `<video:publication_date>${escape(video.publicationDate)}</video:publication_date>` : "",
          "</video:video>",
        ].join(""),
      );
    }
    return `<url>${parts.join("")}</url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
    ...rows,
    "</urlset>",
  ].join("\n");
}

export function sitemapIndexXml(sitemaps: { url: string; lastModified?: Date | string }[]) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemaps.map(
      (s) => `<sitemap><loc>${escape(s.url)}</loc>${s.lastModified ? `<lastmod>${escape(iso(s.lastModified))}</lastmod>` : ""}</sitemap>`,
    ),
    "</sitemapindex>",
  ].join("\n");
}

/** The newest of these dates, or undefined. */
export function newest(dates: (Date | string | null | undefined)[]): Date | undefined {
  const times = dates
    .filter((d): d is Date | string => !!d)
    .map((d) => (d instanceof Date ? d.getTime() : Date.parse(d.length === 10 ? `${d}T12:00:00Z` : d)))
    .filter((t) => Number.isFinite(t));
  return times.length ? new Date(Math.max(...times)) : undefined;
}

export const xmlResponse = (body: string) =>
  new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
