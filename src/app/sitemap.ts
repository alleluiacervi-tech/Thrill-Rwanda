import { getPublications } from "@/lib/publication";
import { visiblePath } from "@/lib/launch-rules";
import type { MetadataRoute } from "next";
import { listHotels, listTours, listVehicles } from "@/lib/catalogue";
import { listEditions } from "@/lib/departures";
import { TEMBERA, collections } from "@/lib/journeys";
import { allDestinations } from "@/lib/flight-destinations";
import { readRouteObservations } from "@/lib/route-observations";
import { assessStoredRoute } from "@/lib/route-quality";
import { emptyPublicCataloguePaths } from "@/lib/search-visibility";
import { lastModifiedFrom } from "@/lib/sitemap-lastmod";
import { site } from "@/lib/site";
import { getSiteUpdatedAt } from "@/lib/settings";
import { meetingVenues } from "@/lib/meeting-directory";
import { readBusinessVenues } from "@/lib/business-venue-catalogue";
import { venuePath, venueSource } from "@/lib/venue-page";

// Step 19. Built from the live catalogue, refreshed hourly.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if(process.env.SOFT_LAUNCH_PRIVATE === "true")return [];
  const publications = await getPublications();
  // Only the homepage has a stored updatedAt (site settings). Catalogue rows
  // have no updatedAt, so their URLs omit lastmod rather than stamp "now".
  const homeUpdated = lastModifiedFrom(await getSiteUpdatedAt());
  const url = (path: string) => `${site.url}${path}`;

  // A database hiccup yields no catalogue rows, so those doors drop out rather
  // than advertising an empty list. Fixed pages above the catalogues still ship.
  const [tours, hotels, vehicles, editions] = await Promise.all([
    listTours().catch(() => []),
    listHotels().catch(() => []),
    listVehicles().catch(() => []),
    listEditions().catch(() => []),
  ]);
  const omitted = new Set(emptyPublicCataloguePaths({
    tours: tours.length,
    hotels: hotels.length,
    vehicles: vehicles.length,
    editions: editions.length,
  }));

  // Route pages stay listed when the fare table cannot be read. A successful
  // read drops a route that fails the stored-observation gate.
  const fares = await readRouteObservations();
  if (fares.reachable) {
    for (const place of allDestinations) {
      const gate = assessStoredRoute(place.city, place.code, fares.byDestination.get(place.code) ?? []);
      if (!gate.index) omitted.add(`/flights/to/${place.code.toLowerCase()}`);
    }
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    { path: "/", priority: 1, changeFrequency: "daily" as const },
    { path: "/how-it-works", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/support", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/enquire", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/flights", priority: 0.9, changeFrequency: "weekly" as const },
    // One page per popular route, for travellers searching "flights Kigali to Nairobi".
    ...allDestinations.map((d) => ({ path: `/flights/to/${d.code.toLowerCase()}`, priority: 0.7, changeFrequency: "weekly" as const })),
    { path: "/experiences", priority: 0.9, changeFrequency: "weekly" as const },
    ...collections.map((c) => ({ path: `/experiences/${c.slug}`, priority: 0.8, changeFrequency: "weekly" as const })),
    { path: TEMBERA.href, priority: 0.9, changeFrequency: "daily" as const },
    { path: "/weddings", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/events-business", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/groups", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/tours", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/hotels", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/cars", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/transfers", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/corporate", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" as const },
  ].filter(r => visiblePath(r.path, publications) && !omitted.has(r.path)).map((r) => ({
    url: url(r.path),
    ...(r.path === "/" && homeUpdated ? { lastModified: homeUpdated } : {}),
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  const tourRoutes: MetadataRoute.Sitemap = tours.map((t) => ({
    url: url(`/tours/${t.slug}`),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const hotelRoutes: MetadataRoute.Sitemap = hotels.map((h) => ({
    url: url(`/hotels/${h.slug}`),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const vehicleRoutes: MetadataRoute.Sitemap = vehicles.map((v) => ({
    url: url(`/cars/${v.slug}`),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const knownVenues = new Set(meetingVenues.map((venue) => venue.slug));
  const venueRoutes: MetadataRoute.Sitemap = meetingVenues.flatMap((venue) =>
    venueSource(venue) ? [{ url: url(venuePath(venue.slug)), changeFrequency: "monthly" as const, priority: 0.6 }] : [],
  );
  try {
    const rows = await readBusinessVenues(true);
    for (const row of rows ?? []) {
      if (knownVenues.has(row.slug) || !venueSource(row)) continue;
      const updated = lastModifiedFrom(row.updatedAt);
      venueRoutes.push({
        url: url(venuePath(row.slug)),
        ...(updated ? { lastModified: updated } : {}),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  } catch {
    // The static venue pages above still ship when the venue table cannot be read.
  }

  return [...staticRoutes, ...tourRoutes, ...hotelRoutes, ...vehicleRoutes, ...venueRoutes];
}
