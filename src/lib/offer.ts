import type { Publications } from "@/lib/launch-rules";

/**
 * What Thrill Rwanda sells, in order: trips first, air tickets second.
 * Every page that offers both puts them in this order, trips in gold.
 *
 * The wording follows what a visitor can actually do: a product bought online
 * is "booked", one bought through a written quote is "planned" or "quoted",
 * so a request is never called a booking. Trips follow Admin → Launch.
 * Flights are bought online either when Launch says Direct or while the live
 * flight shop is open to the public (Admin → Flight fares; `flightsSoldOnline`),
 * so the header, the homepage and /flights always make the same promise.
 */
export function offer(publications: Publications, live: { flightsOnline?: boolean } = {}) {
  const tripDirect = publications.TRIP === "DIRECT";
  const flightDirect = publications.FLIGHT === "DIRECT" || (publications.FLIGHT !== "HIDDEN" && !!live.flightsOnline);
  return {
    trips: publications.TRIP !== "HIDDEN",
    flight: publications.FLIGHT !== "HIDDEN",
    tripDirect,
    flightDirect,
    tripAction: tripDirect ? "Book a trip" : "Plan a trip",
    flightAction: flightDirect ? "Find flights" : "Get a flight quote",
    /** For tight spaces: the header and the phone bar. */
    tripShort: tripDirect ? "Book trip" : "Plan trip",
    flightShort: flightDirect ? "Find flights" : "Flight quote",
  };
}
