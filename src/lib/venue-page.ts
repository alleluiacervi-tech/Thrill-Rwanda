/** A venue page may publish a capacity only when the code already stores an https source. */

export function venueSource(venue: { source?: string | null }): string | null {
  const source = venue.source?.trim() ?? "";
  if (!source.startsWith("https://")) return null;
  try {
    const url = new URL(source);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function venuePath(slug: string) {
  return `/events-business/venues/${slug}`;
}

/** `?venue=` canonicalises to the venue page when that venue has a source. Other params stay on the directory. */
export function eventsCanonical(
  search: { venue?: string | string[] },
  venues: { slug: string; source?: string | null }[],
) {
  const slug = typeof search.venue === "string" ? search.venue : "";
  const venue = venues.find((item) => item.slug === slug);
  if (venue && venueSource(venue)) return venuePath(venue.slug);
  return "/events-business";
}
