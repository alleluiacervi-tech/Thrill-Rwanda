/**
 * Venue pages (brief §6.3 Venues, §6.4 Venue, §9.4).
 *
 * A venue page may publish a capacity only when an https source is stored.
 * It is index,follow and in the sitemap only when it also has a street
 * address read from the operator, at least one room with a figure, and a
 * photograph we own or hold written permission for.
 */
import { layouts, meetingCapacity, type MeetingSpace, type MeetingVenue } from "@/lib/meeting-directory";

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

export const VENUES_PATH = "/venues";

export function venuePath(slug: string) {
  return `${VENUES_PATH}/${slug}`;
}

/** `/events-business?venue=` redirects to the venue page (next.config.ts); anything else stays on the directory. */
export function eventsCanonical(
  search: { venue?: string | string[] },
  venues: { slug: string; source?: string | null }[],
) {
  const slug = typeof search.venue === "string" ? search.venue : "";
  const venue = venues.find((item) => item.slug === slug);
  if (venue && venueSource(venue)) return venuePath(venue.slug);
  return "/events-business";
}

/** The largest figure a room publishes, in any layout. */
export const roomMaximum = (space: MeetingSpace) => meetingCapacity(space);

export const hasFigure = (space: MeetingSpace) => roomMaximum(space) > 0;

export type VenueGate = { index: boolean; reasons: string[] };

export function venueGate(venue: MeetingVenue, rooms: MeetingSpace[]): VenueGate {
  const reasons: string[] = [];
  if (!venue.address?.text) reasons.push("no street address read from the operator yet");
  if (!venueSource(venue)) reasons.push("no https source for the capacity figures");
  else if (!rooms.some(hasFigure)) reasons.push("no room with a sourced capacity figure");
  if (!venue.image) reasons.push("no photograph");
  else if (venue.imageRights !== "owned" && venue.imageRights !== "licensed") {
    reasons.push("photograph reuse not yet confirmed in writing (docs/PHOTO_SOURCES.md)");
  }
  return { index: reasons.length === 0, reasons };
}

/**
 * Comparison pages, built only from stored figures (brief §6.3:
 * "comparison pages only from real data"). A page exists while at least two
 * sourced venues qualify.
 */
export type VenueComparison = {
  slug: string;
  title: string;
  heading: string;
  lede: string;
  qualifies: (space: MeetingSpace) => boolean;
};

export const venueComparisons: VenueComparison[] = [
  {
    slug: "kigali-venues-500-plus",
    title: "Kigali venues for 500+ people",
    heading: "Kigali venues for 500 people or more",
    lede: "Every room in our directory whose operator publishes a figure of 500 or more, in any layout.",
    qualifies: (space) => roomMaximum(space) >= 500,
  },
  {
    slug: "kigali-venues-1000-plus",
    title: "Kigali venues for 1,000+ people",
    heading: "Kigali venues for 1,000 people or more",
    lede: "The rooms and halls whose operators publish a figure of 1,000 or more: summit and congress scale.",
    qualifies: (space) => roomMaximum(space) >= 1000,
  },
  {
    slug: "kigali-outdoor-event-spaces",
    title: "Outdoor event spaces in Kigali",
    heading: "Outdoor event spaces in Kigali",
    lede: "Gardens and terraces with a published guest figure, for receptions, launches and weddings.",
    qualifies: (space) => space.type === "Outdoor" && hasFigure(space),
  },
];

export const comparisonBySlug = (slug: string) => venueComparisons.find((c) => c.slug === slug);

/** The rooms a comparison lists, from sourced venues only, largest first. */
export function comparisonRooms(comparison: VenueComparison, venues: MeetingVenue[], spaces: MeetingSpace[]) {
  const sourced = new Map(venues.filter((v) => venueSource(v)).map((v) => [v.slug, v]));
  return spaces
    .filter((space) => sourced.has(space.venue) && comparison.qualifies(space))
    .map((space) => ({ space, venue: sourced.get(space.venue)! }))
    .sort((a, b) => roomMaximum(b.space) - roomMaximum(a.space));
}

export const comparisonVenueCount = (rows: { venue: MeetingVenue }[]) => new Set(rows.map((r) => r.venue.slug)).size;

/** Layouts that have at least one figure among these rooms, in the directory's order. */
export const layoutsWithFigures = (rooms: MeetingSpace[]) => layouts.filter((layout) => rooms.some((room) => room.capacities[layout]));
