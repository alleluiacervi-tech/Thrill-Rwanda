import type { Publications } from "@/lib/launch-rules";

/**
 * What Thrill Rwanda sells, in order: trips first, air tickets second.
 * Every page that offers both puts them in this order, trips in gold.
 *
 * The wording follows Admin → Launch: a product bought online is "booked",
 * one bought through a written quote is "planned" or "quoted", so a request
 * is never called a booking.
 */
export function offer(publications: Publications) {
  const tripDirect = publications.TRIP === "DIRECT";
  const flightDirect = publications.FLIGHT === "DIRECT";
  return {
    trips: publications.TRIP !== "HIDDEN",
    flight: publications.FLIGHT !== "HIDDEN",
    tripDirect,
    flightDirect,
    tripAction: tripDirect ? "Book a trip" : "Plan a trip",
    flightAction: flightDirect ? "Book a flight" : "Get a flight quote",
    /** For tight spaces: the header and the phone bar. */
    tripShort: tripDirect ? "Book trip" : "Plan trip",
    flightShort: flightDirect ? "Book flight" : "Flight quote",
  };
}
