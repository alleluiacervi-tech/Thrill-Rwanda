import type { Metadata } from "next";
import { site } from "@/lib/site";
import { canonicalPath } from "@/lib/search-visibility";

/**
 * One place that builds a page's search and sharing tags, so the canonical,
 * og:url, og:title, og:description and the preview image always agree.
 *
 * A page that sets `openGraph` itself replaces the layout's (Next merges
 * metadata shallowly), which is how og:url went missing before. Pages call
 * this instead and get the whole set.
 */

/** Owned photographs the preview image may use (docs/PHOTO_SOURCES.md, "Thrill Rwanda's own"); read in src/app/og/route.tsx. */
export const OG_PHOTOS = ["film", "volcanoes", "summit", "kigali"] as const;
export type OgPhoto = (typeof OG_PHOTOS)[number];

/** The per-page preview image: the page's own title over one of our photographs. */
export function ogImagePath(title: string, photo: OgPhoto = "film", kicker?: string) {
  const query = new URLSearchParams({ title: title.slice(0, 110), photo });
  if (kicker) query.set("kicker", kicker.slice(0, 60));
  return `/og?${query}`;
}

type PageMeta = {
  /** Used as is ("{title} · {brand}" via the layout template) unless `absolute` is set. */
  title: string;
  /** A full title that skips the layout template, for the §9 title formulas. */
  absolute?: boolean;
  description: string;
  /** The page's own path. Any query is dropped: it is never a second URL. */
  path: string;
  photo?: OgPhoto;
  kicker?: string;
  /** Only "website" or "article" are used on this site. */
  type?: "website" | "article";
  /** false: noindex,follow (a page that fails its quality gate). */
  index?: boolean;
};

export function pageMetadata({ title, absolute, description, path, photo, kicker, type = "website", index = true }: PageMeta): Metadata {
  const canonical = canonicalPath(path);
  // The preview image carries the brand already; drop the " | Brand" tail from its headline.
  const image = ogImagePath(absolute ? title.replace(/\s+\|\s+[^|]+$/, "") : title, photo, kicker);
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical },
    openGraph: {
      type,
      url: canonical,
      siteName: site.name,
      locale: site.locale,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

/**
 * Sharing tags for a page that already sets its title, description and
 * canonical: og:url = canonical, its own og:title and description, and its
 * own preview image, without rewriting the page's metadata.
 */
export function withSharing(meta: Metadata, photo: OgPhoto = "film"): Metadata {
  const title =
    typeof meta.title === "string" ? meta.title : meta.title && "absolute" in meta.title ? meta.title.absolute : site.name;
  const canonical = typeof meta.alternates?.canonical === "string" ? meta.alternates.canonical : undefined;
  const description = meta.description ?? undefined;
  const image = ogImagePath(title, photo);
  return {
    ...meta,
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: site.locale,
      ...(canonical ? { url: canonical } : {}),
      title,
      ...(description ? { description } : {}),
      images: [{ url: image, width: 1200, height: 630, alt: title }],
      ...(meta.openGraph ?? {}),
    },
    twitter: { card: "summary_large_image", title, ...(description ? { description } : {}), images: [image] },
  };
}
