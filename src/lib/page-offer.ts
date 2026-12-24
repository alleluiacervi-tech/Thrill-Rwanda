import { offer } from "@/lib/offer";
import type { Publications, PublicService } from "@/lib/launch-rules";

/**
 * What each public page sells, in one place. The header button, the button in
 * the hero, the phone bar, the closing band and the WhatsApp message all read
 * it, so a visitor sees the same words for the same step on the whole page.
 *
 * The words follow Admin → Launch, as `offer()` does: a service that is
 * request-only is asked for, planned or quoted, and never "booked".
 * A label may name a list ("Find trips") in either mode, because opening a
 * list promises nothing.
 */
export type PageAction = {
  href: string;
  label: string;
  /** For the header on a phone, beside the logo: 12 letters or fewer. */
  short?: string;
  service?: PublicService;
};

export type PageOffer = PageAction & {
  /** null (not undefined, which does not survive the trip to the browser) says this page has no second choice. */
  second?: PageAction | null;
  /** One sentence in the closing band, above the button. */
  line: string;
  /** Finishes "I'd like to ask about …" on WhatsApp. Without one, the page's own title is used. */
  ask?: string;
};

type Context = { publications: Publications; flightsOnline?: boolean };

const DESK = "Questions? Our Kigali desk answers.";

/** "volcanoes" → "Volcanoes", "gishwati-mukura" → "Gishwati-Mukura". */
const parkName = (id: string) => id.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("-");

/** The request form, opened with what the visitor was looking at. Read by /enquire. */
export function requestHref(params: Partial<Record<"service" | "journey" | "about" | "place" | "piece" | "subject", string>>) {
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
  const text = query.toString();
  return text ? `/enquire?${text}` : "/enquire";
}

/** The trips of one park, or a private trip there while none is listed. */
export function parkOffer(short: string, name: string, trips: number): PageOffer {
  const own: PageAction = {
    href: requestHref({ service: "TRIP", place: name }),
    label: trips ? "Ask for a private trip" : `Plan a trip to ${short}`,
    short: trips ? "Private trip" : "Plan trip",
    service: "TRIP",
  };
  const ask = `a trip to ${name}`;
  if (!trips) return { ...own, second: null, line: `Tell us your dates and we plan ${short} around them.`, ask };
  return {
    href: "#trips",
    label: `See ${short} trips`,
    short: "See trips",
    service: "TRIP",
    second: own,
    line: `Choose a trip to ${short}, then your dates.`,
    ask,
  };
}

/** One city's flights: the search opens with the city filled in. */
export function routeOffer(city: string, code: string, flightDirect: boolean): PageOffer {
  return {
    href: `/flights?to=${code}#flight-request`,
    label: flightDirect ? `Find flights to ${city}` : "Get a flight quote",
    short: flightDirect ? "Find flights" : "Flight quote",
    service: "FLIGHT",
    line: `Tell us when you fly to ${city}.`,
    ask: `flights from Kigali to ${city}`,
  };
}

export function pageOffer(pathname: string, { publications, flightsOnline }: Context): PageOffer {
  const o = offer(publications, { flightsOnline });
  const [, first = "", slug = ""] = pathname.split("/");
  const direct = (service: PublicService) => publications[service] === "DIRECT";

  const flights: PageAction = { href: "/flights", label: o.flightAction, short: o.flightShort, service: "FLIGHT" };
  const trips: PageAction = { href: "/experiences", label: "Find trips", service: "TRIP" };
  const privateTrip: PageAction = { href: requestHref({ service: "TRIP" }), label: "Ask for a private trip", short: "Private trip", service: "TRIP" };
  const withFlights = o.flight ? { second: flights } : {};
  const withTrips = o.trips ? { second: trips } : {};

  /** Trips first, air tickets second, and a plain request when neither is on sale. */
  const lead: PageOffer = o.trips
    ? { ...trips, ...withFlights, line: DESK, ask: "a trip" }
    : o.flight
      ? { ...flights, line: DESK, ask: "a flight" }
      : { href: "/enquire", label: "Send a request", short: "Request", line: DESK, ask: "a trip" };

  switch (first) {
    case "tours":
      if (!o.trips) return lead;
      return slug
        ? {
            href: "#book",
            label: o.tripDirect ? "Book this trip" : "Get my price", short: o.tripDirect ? "Book trip" : "Get price",
            service: "TRIP",
            line: "Send your month and who is coming. We reply with the price in writing.",
          }
        : { ...privateTrip, ...withFlights, line: "Nothing quite right? We plan one around your dates.", ask: "a private trip" };

    case "experiences": {
      if (!o.trips) return lead;
      const request: Record<string, PageAction> = {
        "private-luxury": { href: "#request", label: "Plan a private trip", short: "Plan trip", service: "TRIP" },
        honeymoon: { href: "#request", label: "Plan our honeymoon", short: "Honeymoon", service: "TRIP" },
        "kigali-city-tour": { href: "#request", label: "Plan my day in Kigali", short: "Plan my day", service: "TRIP" },
      };
      const asks: Record<string, string> = { "private-luxury": "a private trip", honeymoon: "a honeymoon in Rwanda", "kigali-city-tour": "a day in Kigali" };
      if (request[slug])
        return { ...request[slug], second: { href: "/tours", label: "See the trips", short: "See trips", service: "TRIP" }, line: "Tell us your dates and what you like. We plan the rest.", ask: asks[slug] };
      return {
        href: "/tours",
        label: "See the trips", short: "See trips",
        service: "TRIP",
        second: slug ? privateTrip : { ...privateTrip, href: "#request" },
        line: "Pick a trip as it stands, or have one planned for you.",
        ask: "a trip",
      };
    }

    case "destinations":
      if (!o.trips) return lead;
      return { href: "/tours", label: "See the trips", short: "See trips", service: "TRIP", second: privateTrip, line: "One place or all of them. We plan the route between.", ask: slug ? `a trip to ${parkName(slug).replace("-", " ")}` : "where to go in Rwanda" };

    case "national-parks":
      if (!o.trips) return lead;
      if (slug) return parkOffer(parkName(slug), `${parkName(slug)} National Park`, 1);
      return { href: "/tours", label: "See the trips", short: "See trips", service: "TRIP", second: privateTrip, line: "One park or all four. We plan the route between them.", ask: "a national park trip" };

    case "tembera-iwacu":
      if (!o.trips) return lead;
      return {
        href: "#editions",
        label: "Join a trip",
        service: "TRIP",
        second: { href: "#request", label: "Tell me when the next one opens", short: "Tell me", service: "TRIP" },
        line: "Three trips, one fixed price each. Bring yourself.",
        ask: "Tembera i Wacu",
      };

    case "flights":
    case "data":
    case "fare-alerts":
      if (!o.flight) return lead;
      return {
        ...flights,
        href: first === "flights" && !slug ? "#flight-request" : "/flights#flight-request",
        line: "Not sure which fare to take? Ask the desk.",
        ask: "a flight",
        ...withTrips,
      };

    case "weddings":
      return {
        href: "#request",
        label: "Check my date", short: "Check date",
        service: "EVENT",
        ...(o.trips ? { second: { href: "/experiences/honeymoon", label: "Plan the honeymoon", service: "TRIP" as const } } : {}),
        line: "Send the date and we check which venues are free.",
        ask: "a wedding date",
      };

    case "events-business":
      if (slug) return lead;
      return {
        href: "#request",
        label: "Ask for a proposal",
        short: "Proposal",
        service: "EVENT",
        second: { href: "/venues", label: "Compare venues", service: "EVENT" },
        line: "Send the dates and the headcount. One written proposal comes back.",
        ask: "a business event",
      };

    case "venues":
      return {
        href: slug && !slug.endsWith("-plus") ? "#request" : "/events-business#request",
        label: "Ask for a proposal",
        short: "Proposal",
        service: "EVENT",
        second: { href: "/weddings", label: "Planning a wedding?", service: "EVENT" },
        line: "Send the dates and the headcount. We check the venue for you.",
        ask: slug ? undefined : "a venue in Kigali",
      };

    case "groups":
      return {
        href: "#request",
        label: "Plan a group trip",
        short: "Group trip",
        service: "GROUP",
        second: { href: "#schools", label: "School trips", service: "GROUP" },
        line: "One brief for the whole group, one written quote.",
        ask: "a group trip",
      };

    case "corporate":
      return {
        href: "#request",
        label: "Set up company travel",
        short: "For teams",
        service: "GROUP",
        ...withFlights,
        line: "One brief for the whole team, one written proposal.",
        ask: "travel for my company",
      };

    case "hotels":
      return slug
        ? { href: "#rooms", label: "Choose a room", short: "Rooms", service: "STAY", line: "Send your nights and we check the rooms." }
        : { href: requestHref({ service: "STAY" }), label: "Find me a stay", short: "Find a stay", service: "STAY", ...withTrips, line: "Tell us where and which nights. We find the room.", ask: "somewhere to stay" };

    case "cars":
      return slug
        ? { href: "#book", label: direct("TRANSPORT") ? "Book this car" : "Request this car", short: direct("TRANSPORT") ? "Book car" : "Get this car", service: "TRANSPORT", line: "Send your dates and route. We confirm the car and the price." }
        : { href: requestHref({ about: "car" }), label: "Request a car", short: "Get a car", service: "TRANSPORT", ...withTrips, line: "Send your dates and route. We confirm the car and the price.", ask: "hiring a car" };

    case "transfers":
      return {
        href: "#request",
        label: direct("TRANSPORT") ? "Book my pickup" : "Request my pickup",
        short: direct("TRANSPORT") ? "Book pickup" : "My pickup",
        service: "TRANSPORT",
        ...withTrips,
        line: "Send your flight number and we meet you at arrivals.",
        ask: "an airport pickup",
      };

    case "art-gallery":
      return slug
        ? { href: requestHref({ about: "art", piece: slug }), label: "Ask about this piece", short: "Ask", line: "Ask if it is available and how it reaches you." }
        : { href: requestHref({ about: "art" }), label: "Ask for a piece", short: "Ask for art", line: "Tell us what you are looking for.", ask: "a piece for my home" };

    // Pages about the company: the next step is a conversation, not a list.
    case "about":
    case "how-it-works":
    case "reviews":
    case "contact":
      if (!o.trips) return lead;
      return {
        href: o.tripDirect ? "/tours" : requestHref({ service: "TRIP" }),
        label: o.tripAction, short: o.tripShort,
        service: "TRIP",
        ...withFlights,
        line: DESK,
        ask: "a trip",
      };

    case "partner":
      return { href: "/contact?subject=Provider%20application", label: "Tell us about your business", short: "Work with us", line: "Tell us what you run and where.", ask: "working with you" };

    default:
      // Guides and updates pass their own (src/lib/guide-offer.ts); anything new starts with the two lead products.
      return lead;
  }
}
