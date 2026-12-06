import type { Metadata } from "next";

/**
 * The setup note people paste before Search Console or Bing issues a token.
 * Rendering it publishes a fake verification tag, so it is treated as unset.
 */
const VERIFICATION_PLACEHOLDER = "PASTE_CODE_HERE";

/** A real verification token, or nothing. Never returns the placeholder. */
export function verificationToken(value: string | undefined | null): string | undefined {
  const token = value?.trim();
  if (!token || token === VERIFICATION_PLACEHOLDER) return undefined;
  return token;
}

/** Canonical is the path. A query or hash on the same page is not a second URL. */
export function canonicalPath(path: string) {
  const bare = path.split("#")[0]?.split("?")[0] || "/";
  return bare.startsWith("/") ? bare : `/${bare}`;
}

/**
 * Catalogue doors with nothing to show. They stay followable and out of the
 * sitemap until a published listing or a scheduled edition exists.
 * Reviews are indexable only when a review is published; they are not in the sitemap.
 */
export function emptyPublicCataloguePaths(counts: {
  tours: number;
  hotels: number;
  vehicles: number;
  editions: number;
}): string[] {
  const paths: string[] = [];
  if (counts.tours <= 0) paths.push("/tours");
  if (counts.hotels <= 0) paths.push("/hotels");
  if (counts.vehicles <= 0) paths.push("/cars");
  if (counts.editions <= 0) paths.push("/tembera-iwacu");
  return paths;
}

/** noindex,follow while a public list is empty. Omit when it has rows, so the layout policy applies. */
export function robotsForCount(count: number): Metadata["robots"] | undefined {
  if (count > 0) return undefined;
  return { index: false, follow: true };
}
