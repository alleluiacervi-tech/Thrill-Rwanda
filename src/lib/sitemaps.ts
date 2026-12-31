import "server-only";
import { ART_PATH, artPath } from "@/lib/art";
import { listArt } from "@/lib/art-store";
import { BLOG_PATH, blogPath } from "@/lib/blog";
import { listPosts } from "@/lib/blog-store";
import { listHotels, listTours, listVehicles } from "@/lib/catalogue";
import { publicBusinessVenueCatalogue } from "@/lib/business-venue-catalogue";
import { listEditions } from "@/lib/departures";
import { FACT_CHANGES } from "@/lib/facts";
import { allDestinations, routePath } from "@/lib/flight-destinations";
import { GUIDES, resolveGuide } from "@/lib/guides";
import { collections, TEMBERA } from "@/lib/journeys";
import { LIBRARY_PATH } from "@/lib/library";
import { fullLibrary } from "@/lib/library-store";
import { visiblePath } from "@/lib/launch-rules";
import { rwandaFilm } from "@/lib/media";
import { getPublications } from "@/lib/publication";
import { getRouteEngine } from "@/lib/route-engine";
import { DESTINATIONS_PATH, places } from "@/lib/places";
import { parkPath, parks, PARKS_PATH } from "@/lib/national-parks";
import { emptyPublicCataloguePaths } from "@/lib/search-visibility";
import { getSite, getSiteUpdatedAt } from "@/lib/settings";
import { site } from "@/lib/site";
import { newest, type SitemapEntry } from "@/lib/sitemap-xml";
import { tourGate } from "@/lib/tour-gate";
import { airfareIndexGate, dealsHubGate } from "@/lib/airfare-index";
import {
  comparisonRooms,
  comparisonVenueCount,
  venueComparisons,
  venueGate,
  venuePath,
  VENUES_PATH,
} from "@/lib/venue-page";

/**
 * The typed sitemaps listed from /sitemap.xml (brief §4.7, §13). Each URL
 * is one that passes its quality gate; lastmod is the date its data last
 * changed, and is left out where no such date is stored.
 */

export const SITEMAPS = ["pages", "flights", "venues", "guides", "catalogue", "media"] as const;
export type SitemapName = (typeof SITEMAPS)[number];

const url = (path: string) => new URL(path, site.url).toString();

async function pages(): Promise<SitemapEntry[]> {
  const [publications, homeUpdated, tours, hotels, vehicles, editions] = await Promise.all([
    getPublications(),
    getSiteUpdatedAt(),
    listTours().catch(() => []),
    listHotels().catch(() => []),
    listVehicles().catch(() => []),
    listEditions().catch(() => []),
  ]);
  // An empty catalogue door is noindex until it has a listing; it stays out of the sitemap.
  const omitted = new Set(
    emptyPublicCataloguePaths({ tours: tours.length, hotels: hotels.length, vehicles: vehicles.length, editions: editions.length }),
  );
  const paths: { path: string; priority: number; changeFrequency: SitemapEntry["changeFrequency"] }[] = [
    { path: "/", priority: 1, changeFrequency: "daily" },
    { path: "/how-it-works", priority: 0.7, changeFrequency: "monthly" },
    { path: "/support", priority: 0.7, changeFrequency: "monthly" },
    { path: "/enquire", priority: 0.8, changeFrequency: "weekly" },
    { path: "/experiences", priority: 0.9, changeFrequency: "weekly" },
    { path: DESTINATIONS_PATH, priority: 0.8, changeFrequency: "monthly" },
    ...places.map((place) => ({ path: `${DESTINATIONS_PATH}/${place.id}`, priority: 0.7, changeFrequency: "monthly" as const })),
    { path: PARKS_PATH, priority: 0.8, changeFrequency: "monthly" },
    ...parks.map((park) => ({ path: parkPath(park), priority: 0.7, changeFrequency: "monthly" as const })),
    ...collections.map((c) => ({ path: `/experiences/${c.slug}`, priority: 0.8, changeFrequency: "weekly" as const })),
    { path: TEMBERA.href, priority: 0.9, changeFrequency: "daily" },
    { path: LIBRARY_PATH, priority: 0.6, changeFrequency: "monthly" },
    { path: "/weddings", priority: 0.8, changeFrequency: "weekly" },
    { path: "/events-business", priority: 0.8, changeFrequency: "weekly" },
    { path: "/groups", priority: 0.8, changeFrequency: "weekly" },
    { path: "/transfers", priority: 0.8, changeFrequency: "weekly" },
    { path: "/corporate", priority: 0.7, changeFrequency: "monthly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  ];
  return paths
    .filter((p) => visiblePath(p.path, publications) && !omitted.has(p.path))
    .map((p) => ({
      url: url(p.path),
      ...(p.path === "/" && homeUpdated ? { lastModified: homeUpdated } : {}),
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    }));
}

async function flights(): Promise<SitemapEntry[]> {
  const [publications, engine] = await Promise.all([getPublications(), getRouteEngine()]);
  if (!visiblePath("/flights", publications)) return [];
  const entries: SitemapEntry[] = [];
  if (!engine.reachable) {
    // The fare table could not be read: list the routes as before, without dates, rather than drop them on a guess.
    entries.push({ url: url("/flights"), changeFrequency: "daily", priority: 0.9 });
    for (const place of allDestinations) entries.push({ url: url(routePath(place)), changeFrequency: "daily", priority: 0.7 });
    return entries;
  }
  const routes = [...engine.routes.values()];
  const latest = newest(routes.map((r) => r.stats.lastChecked));
  entries.push({ url: url("/flights"), ...(latest ? { lastModified: latest } : {}), changeFrequency: "daily", priority: 0.9 });
  for (const route of routes) {
    if (!route.gate.index) continue;
    entries.push({
      url: url(routePath(route.place)),
      ...(route.stats.lastChecked ? { lastModified: route.stats.lastChecked } : {}),
      changeFrequency: "daily",
      priority: 0.7,
    });
  }
  if (dealsHubGate(engine.routes).index) {
    entries.push({ url: url("/flights/cheap-flights-from-kigali"), ...(latest ? { lastModified: latest } : {}), changeFrequency: "daily", priority: 0.8 });
  }
  if (airfareIndexGate(engine.routes).index) {
    entries.push({ url: url("/data/kigali-airfare-index"), ...(latest ? { lastModified: latest } : {}), changeFrequency: "monthly", priority: 0.6 });
  }
  return entries;
}

async function venues(): Promise<SitemapEntry[]> {
  const publications = await getPublications();
  if (!visiblePath("/events-business", publications)) return [];
  const catalogue = await publicBusinessVenueCatalogue().catch(() => null);
  if (!catalogue) return [];
  const entries: SitemapEntry[] = [];
  const dates: (string | undefined)[] = [];
  for (const venue of catalogue.venues) {
    const rooms = catalogue.spaces.filter((space) => space.venue === venue.slug);
    if (!venueGate(venue, rooms).index) continue;
    const checked = newest([venue.capacitiesCheckedAt, venue.address?.checkedAt]);
    dates.push(venue.capacitiesCheckedAt, venue.address?.checkedAt);
    entries.push({
      url: url(venuePath(venue.slug)),
      ...(checked ? { lastModified: checked } : {}),
      changeFrequency: "monthly",
      priority: 0.6,
      ...(venue.image ? { images: [{ loc: url(venue.image), title: venue.imageAlt ?? venue.name }] } : {}),
    });
  }
  for (const comparison of venueComparisons) {
    const rows = comparisonRooms(comparison, catalogue.venues, catalogue.spaces);
    if (comparisonVenueCount(rows) >= 2) entries.push({ url: url(venuePath(comparison.slug)), changeFrequency: "monthly", priority: 0.6 });
  }
  const directoryDate = newest(catalogue.venues.flatMap((v) => [v.capacitiesCheckedAt, v.address?.checkedAt]));
  entries.unshift({ url: url(VENUES_PATH), ...(directoryDate ? { lastModified: directoryDate } : {}), changeFrequency: "monthly", priority: 0.7 });
  return entries;
}

async function guides(): Promise<SitemapEntry[]> {
  const now = new Date();
  const resolved = GUIDES.map((guide) => resolveGuide(guide, now)).filter((g) => g.index);
  const entries: SitemapEntry[] = resolved.map((g) => ({
    url: url(`/guides/${g.guide.slug}`),
    ...(g.lastVerified ? { lastModified: `${g.lastVerified}T12:00:00+02:00` } : {}),
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  if (resolved.length) {
    const latest = newest(resolved.map((g) => g.lastVerified));
    entries.unshift({ url: url("/guides"), ...(latest ? { lastModified: latest } : {}), changeFrequency: "weekly", priority: 0.6 });
  }
  const changed = newest(FACT_CHANGES.map((c) => c.date));
  if (FACT_CHANGES.length) entries.push({ url: url("/updates"), ...(changed ? { lastModified: changed } : {}), changeFrequency: "weekly", priority: 0.5 });
  const posts = await listPosts().catch(() => []);
  if (posts.length) entries.push({ url: url(BLOG_PATH), lastModified: posts[0]!.publishedAt, changeFrequency: "weekly", priority: 0.6 });
  for (const post of posts) {
    entries.push({
      url: url(blogPath(post.slug)),
      lastModified: post.updatedAt,
      changeFrequency: "monthly",
      priority: 0.6,
      images: [{ loc: url(post.cover), title: post.title }],
      content: post,
    });
  }
  return entries;
}

async function catalogue(): Promise<SitemapEntry[]> {
  const [publications, info] = await Promise.all([getPublications(), getSite()]);
  const [art, tours, hotels, vehicles] = await Promise.all([
    listArt().catch(() => []),
    visiblePath("/tours", publications) ? listTours().catch(() => []) : Promise.resolve([]),
    visiblePath("/hotels", publications) ? listHotels().catch(() => []) : Promise.resolve([]),
    visiblePath("/cars", publications) ? listVehicles().catch(() => []) : Promise.resolve([]),
  ]);
  const entries: SitemapEntry[] = [];
  const indexedTours = tours.filter((tour) => tourGate(tour, info.trust.licence).index);
  if (tours.length) {
    // The list page changes whenever a trip is added, removed, renamed or repriced.
    const listed = tours.map((t) => [t.slug, t.name, t.priceMinor, t.currency, t.image]);
    entries.push({ url: url("/tours"), changeFrequency: "daily", priority: 0.9, content: listed });
  }
  for (const tour of indexedTours) {
    entries.push({
      url: url(`/tours/${tour.slug}`),
      changeFrequency: "weekly",
      priority: 0.8,
      images: tour.images.slice(0, 6).map((src) => ({ loc: url(src), title: tour.name })),
      content: tour,
    });
  }
  if (art.length) entries.push({ url: url(ART_PATH), changeFrequency: "weekly", priority: 0.7, content: art.map((p) => [p.slug, p.title, p.priceRwf, p.status, p.images[0]]) });
  for (const piece of art) {
    entries.push({
      url: url(artPath(piece.slug)),
      changeFrequency: "weekly",
      priority: 0.6,
      images: piece.images.map((src) => ({ loc: url(src), title: piece.title })),
      content: piece,
    });
  }
  if (hotels.length) entries.push({ url: url("/hotels"), changeFrequency: "daily", priority: 0.8 });
  for (const hotel of hotels) entries.push({ url: url(`/hotels/${hotel.slug}`), changeFrequency: "weekly", priority: 0.7, content: hotel });
  if (vehicles.length) entries.push({ url: url("/cars"), changeFrequency: "daily", priority: 0.8 });
  for (const vehicle of vehicles) entries.push({ url: url(`/cars/${vehicle.slug}`), changeFrequency: "weekly", priority: 0.6, content: vehicle });
  return entries;
}

async function media(): Promise<SitemapEntry[]> {
  const publications = await getPublications();
  // Our own photographs, on the page that shows them (docs/PHOTO_SOURCES.md).
  const entries: SitemapEntry[] = [
    {
      url: url("/"),
      images: [{ loc: url(rwandaFilm.poster.landscape), title: "Rwanda in under a minute", caption: rwandaFilm.alt }],
    },
    {
      url: url(LIBRARY_PATH),
      images: (await fullLibrary())
        .filter((item) => item.source === "own" && item.kind === "photo")
        .map((item) => ({ loc: url(item.src), title: item.title, caption: item.alt })),
    },
  ];
  return entries.filter((e) => e.url !== url(LIBRARY_PATH) || visiblePath(LIBRARY_PATH, publications));
}

/** One sitemap's entries, each dated by its own data or, failing that, by the last change search sync saw. */
export async function sitemapEntries(name: SitemapName): Promise<SitemapEntry[]> {
  const entries = await builtEntries(name);
  const { withTrackedDates } = await import("@/lib/search-sync");
  return withTrackedDates(entries);
}

/** Every URL in every sitemap, as built from the data (no tracked dates). */
export async function allSitemapEntries(): Promise<SitemapEntry[]> {
  return (await Promise.all(SITEMAPS.map((name) => builtEntries(name)))).flat();
}

async function builtEntries(name: SitemapName): Promise<SitemapEntry[]> {
  if (process.env.SOFT_LAUNCH_PRIVATE === "true") return [];
  switch (name) {
    case "pages":
      return pages();
    case "flights":
      return flights();
    case "venues":
      return venues();
    case "guides":
      return guides();
    case "catalogue":
      return catalogue();
    case "media":
      return media();
  }
}
