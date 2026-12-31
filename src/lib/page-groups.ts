/**
 * The kinds of page a counted button can sit on. A fixed list, so the counter
 * never stores an address: a trip page counts as TRIP, whichever trip it is.
 */
export const PAGE_GROUPS = [
  "HOME",
  "TRIPS",
  "TRIP",
  "PARKS",
  "TEMBERA",
  "FLIGHTS",
  "ROUTES",
  "WEDDINGS",
  "EVENTS",
  "GROUPS",
  "COMPANIES",
  "STAYS",
  "CARS",
  "TRANSFERS",
  "ART",
  "GUIDES",
  "ABOUT",
  "REQUEST",
  "OTHER",
] as const;
export type PageGroup = (typeof PAGE_GROUPS)[number];

export const PAGE_GROUP_NAMES: Record<PageGroup, string> = {
  HOME: "Homepage",
  TRIPS: "Trip lists",
  TRIP: "One trip",
  PARKS: "Destinations and parks",
  TEMBERA: "Tembera i Wacu",
  FLIGHTS: "Flights",
  ROUTES: "Flight routes and fares",
  WEDDINGS: "Weddings",
  EVENTS: "Business events and venues",
  GROUPS: "Groups and schools",
  COMPANIES: "Company travel",
  STAYS: "Hotels",
  CARS: "Car hire",
  TRANSFERS: "Airport pickups",
  ART: "Art gallery",
  GUIDES: "Travel guides and blog",
  ABOUT: "About, reviews and contact",
  REQUEST: "Request form",
  OTHER: "Other pages",
};

const GROUP_OF: Record<string, PageGroup> = {
  "": "HOME",
  experiences: "TRIPS",
  "national-parks": "PARKS",
  destinations: "PARKS",
  "tembera-iwacu": "TEMBERA",
  data: "ROUTES",
  "fare-alerts": "ROUTES",
  weddings: "WEDDINGS",
  "events-business": "EVENTS",
  venues: "EVENTS",
  groups: "GROUPS",
  corporate: "COMPANIES",
  hotels: "STAYS",
  cars: "CARS",
  transfers: "TRANSFERS",
  "art-gallery": "ART",
  guides: "GUIDES",
  updates: "GUIDES",
  blog: "GUIDES",
  about: "ABOUT",
  "how-it-works": "ABOUT",
  reviews: "ABOUT",
  contact: "ABOUT",
  enquire: "REQUEST",
};

export function pageGroup(pathname: string): PageGroup {
  const [, first = "", slug = ""] = pathname.split("/");
  if (first === "tours") return slug ? "TRIP" : "TRIPS";
  if (first === "flights") return slug && slug !== "book" ? "ROUTES" : "FLIGHTS";
  return Object.hasOwn(GROUP_OF, first) ? GROUP_OF[first]! : "OTHER";
}

export type PagePresses = { page: string; name: string; total: number; whatsapp: number; buttons: number };

/** One line per kind of page, busiest first: presses on the page's own buttons, and on WhatsApp. */
export function pressesByPage(rows: { page: string; placement: string; clicks: number }[]): PagePresses[] {
  const pages = new Map<string, PagePresses>();
  for (const { page, placement, clicks } of rows) {
    const line = pages.get(page) ?? { page, name: PAGE_GROUP_NAMES[page as PageGroup] ?? page, total: 0, whatsapp: 0, buttons: 0 };
    line.total += clicks;
    if (placement === "WHATSAPP" || placement === "TRIP_WHATSAPP") line.whatsapp += clicks;
    else line.buttons += clicks;
    pages.set(page, line);
  }
  return [...pages.values()].sort((a, b) => b.total - a.total);
}
