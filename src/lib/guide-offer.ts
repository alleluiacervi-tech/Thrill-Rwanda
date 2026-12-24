import { offer } from "@/lib/offer";
import type { Publications } from "@/lib/launch-rules";
import { PARK_NAMES, PARKS_PATH } from "@/lib/national-parks";
import type { PageAction, PageOffer } from "@/lib/page-offer";

/**
 * What each travel guide leads to. A guide answers one question; the trip or
 * the flight that question is about is the page's one button, and matching
 * trips sit right after the answer.
 */
type Topic =
  /** Trips of one park. */
  | { sells: "park"; park: string; label: string; heading: string }
  /** A few trips from the whole list. */
  | { sells: "trips" }
  | { sells: "flights" }
  | { sells: "pickup" }
  | { sells: "city" };

const TOPICS: Record<string, Topic> = {
  "akagera-national-park-entrance-fees": { sells: "park", park: "akagera", label: "See Akagera trips", heading: "Trips to Akagera, with a car and a guide" },
  "nyungwe-canopy-walk-and-chimpanzee-trekking-prices": { sells: "park", park: "nyungwe", label: "See Nyungwe trips", heading: "Trips to Nyungwe, with a car and a guide" },
  "rwanda-gorilla-permit-price": { sells: "park", park: "volcanoes", label: "See gorilla trips", heading: "Trips to the gorillas" },
  "how-to-book-a-gorilla-permit-in-rwanda": { sells: "park", park: "volcanoes", label: "See gorilla trips", heading: "Trips to the gorillas" },
  "rwanda-or-uganda-for-gorilla-trekking": { sells: "park", park: "volcanoes", label: "See gorilla trips", heading: "Trips to the gorillas" },
  "best-time-to-visit-rwanda": { sells: "trips" },
  "how-many-days-in-rwanda": { sells: "trips" },
  "is-rwanda-safe-to-visit": { sells: "trips" },
  "lake-kivu-rwanda": { sells: "trips" },
  "rwanda-trip-cost": { sells: "trips" },
  "what-to-wear-in-rwanda": { sells: "trips" },
  "things-to-do-in-kigali": { sells: "city" },
  "arriving-at-kigali-airport": { sells: "pickup" },
  "rwanda-visa-on-arrival": { sells: "flights" },
};

export const guideTopic = (slug: string): Topic => TOPICS[slug] ?? { sells: "trips" };

/** Undefined when the service it would sell is hidden: the page then falls back to the lead products. */
export function guideOffer(slug: string, publications: Publications, flightsOnline: boolean): Partial<PageOffer> | undefined {
  const topic = guideTopic(slug);
  const o = offer(publications, { flightsOnline });
  const flights: PageAction = { href: "/flights", label: o.flightAction, short: o.flightShort, service: "FLIGHT" };
  const trips: PageAction = { href: "/tours", label: "See the trips", short: "See trips", service: "TRIP" };
  const second = (action: PageAction, on: boolean) => ({ second: on ? action : undefined });

  if (topic.sells === "flights" && o.flight)
    return { ...flights, ...second(trips, o.trips), line: "Visa sorted? Find your flight.", ask: "a flight" };
  if (topic.sells === "pickup" && publications.TRANSPORT !== "HIDDEN")
    return {
      href: "/transfers",
      label: publications.TRANSPORT === "DIRECT" ? "Book my pickup" : "Request my pickup",
      short: publications.TRANSPORT === "DIRECT" ? "Book pickup" : "My pickup",
      service: "TRANSPORT",
      ...second(flights, o.flight),
      line: "Send your flight number and we meet you at arrivals.",
      ask: "an airport pickup",
    };
  if (!o.trips) return undefined;
  if (topic.sells === "city")
    return {
      href: "/experiences/kigali-city-tour",
      label: "Plan my day in Kigali",
      short: "Plan my day",
      service: "TRIP",
      ...second(flights, o.flight),
      line: "A guide, a car and the city at your pace.",
      ask: "a day in Kigali",
    };
  if (topic.sells === "park")
    return {
      href: `${PARKS_PATH}/${topic.park}#trips`,
      label: topic.label,
      short: "See trips",
      service: "TRIP",
      ...second(flights, o.flight),
      line: "Choose a trip, then your dates. We arrange the permit and the drive.",
      ask: `a trip to ${PARK_NAMES[topic.park]}`,
    };
  return { ...trips, ...second(flights, o.flight), line: "Pick a trip as it stands, or have one planned for you.", ask: "a trip" };
}
