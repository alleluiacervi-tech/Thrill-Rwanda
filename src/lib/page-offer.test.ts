import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/guides";
import { guideOffer, guideTopic } from "@/lib/guide-offer";
import { INTERACTION_PLACEMENTS, PUBLIC_SERVICES, type PublicMode, type Publications } from "@/lib/launch-rules";
import { parkOffer, pageOffer, requestHref, routeOffer } from "@/lib/page-offer";
import { pageGroup, pressesByPage } from "@/lib/page-groups";

const all = (mode: PublicMode) => Object.fromEntries(PUBLIC_SERVICES.map((s) => [s, mode])) as Publications;
const request = { publications: all("ENQUIRY"), flightsOnline: false };
const live = { publications: all("ENQUIRY"), flightsOnline: true };
const direct = { publications: all("DIRECT"), flightsOnline: true };

const PATHS = [
  "/", "/tours", "/tours/gorilla-trek", "/experiences", "/experiences/gallery", "/experiences/private-luxury", "/experiences/honeymoon",
  "/experiences/kigali-city-tour", "/national-parks", "/destinations", "/destinations/lake-kivu", "/national-parks/volcanoes", "/tembera-iwacu", "/flights", "/flights/kigali-to-dubai",
  "/flights/cheap-flights-from-kigali", "/data/kigali-airfare-index", "/weddings", "/events-business", "/venues", "/venues/onomo-kigali",
  "/venues/kigali-venues-500-plus", "/groups", "/corporate", "/hotels", "/hotels/x", "/cars", "/cars/x", "/transfers", "/art-gallery",
  "/art-gallery/x", "/guides", "/updates", "/about", "/how-it-works", "/reviews", "/contact", "/partner", "/enquire", "/legal/terms",
];

describe("what each page sells", () => {
  it("never says book, or promises live fares, while a service is request-only", () => {
    for (const path of PATHS) {
      const o = pageOffer(path, request);
      const words = [o.label, o.short, o.line, o.second?.label, o.second?.short].join(" ");
      expect(words, path).not.toMatch(/\bbook|reserve\b/i);
      expect(words, path).not.toMatch(/find (a |your )?flights?/i);
    }
  });

  it("gives every page a button, a sentence and something to say on WhatsApp", () => {
    for (const path of PATHS)
      for (const context of [request, live, direct]) {
        const o = pageOffer(path, context);
        expect(o.label.length, path).toBeGreaterThan(5);
        expect((o.short ?? o.label).length, `${path}: ${o.short ?? o.label}`).toBeLessThanOrEqual(12);
        expect(o.href, path).toMatch(/^[/#]/);
        expect(o.line, path).toMatch(/[.?]$/);
        // A page about one named thing uses its own title.
        if (!/\/(x|gorilla-trek|onomo-kigali|kigali-venues-500-plus)$/.test(path)) expect(o.ask, path).toBeTruthy();
      }
  });

  it("sells its own product, not trips, on pages about something else", () => {
    expect(pageOffer("/weddings", live)).toMatchObject({ label: "Check my date", href: "#request", service: "EVENT" });
    expect(pageOffer("/venues/onomo-kigali", live)).toMatchObject({ label: "Ask for a proposal", href: "#request" });
    // A comparison list has no form of its own.
    expect(pageOffer("/venues/kigali-venues-500-plus", live).href).toBe("/events-business#request");
    expect(pageOffer("/groups", live).label).toBe("Plan a group trip");
    expect(pageOffer("/corporate", live).label).toBe("Set up company travel");
    expect(pageOffer("/transfers", live)).toMatchObject({ label: "Request my pickup", service: "TRANSPORT" });
    expect(pageOffer("/cars", live).href).toBe("/enquire?about=car");
    expect(pageOffer("/hotels", live).href).toBe("/enquire?service=STAY");
    expect(pageOffer("/art-gallery/agaseke-1", live).href).toBe("/enquire?about=art&piece=agaseke-1");
    expect(pageOffer("/flights", live)).toMatchObject({ label: "Find flights", href: "#flight-request" });
    expect(pageOffer("/data/kigali-airfare-index", live)).toMatchObject({ label: "Find flights", href: "/flights#flight-request" });
  });

  it("follows Admin → Launch", () => {
    expect(pageOffer("/tours/x", request).label).toBe("Get my price");
    expect(pageOffer("/tours/x", direct).label).toBe("Book this trip");
    expect(pageOffer("/flights", request).label).toBe("Get a flight quote");
    expect(pageOffer("/transfers", direct).label).toBe("Book my pickup");
    expect(pageOffer("/about", request).label).toBe("Plan a trip");
    expect(pageOffer("/about", direct)).toMatchObject({ label: "Book a trip", href: "/tours" });
    const noTrips = { publications: { ...all("ENQUIRY"), TRIP: "HIDDEN" as const }, flightsOnline: true };
    expect(pageOffer("/", noTrips)).toMatchObject({ href: "/flights", service: "FLIGHT" });
    expect(pageOffer("/weddings", noTrips).second).toBeUndefined();
    const nothing = { publications: all("HIDDEN"), flightsOnline: false };
    expect(pageOffer("/", nothing).href).toBe("/enquire");
  });

  it("carries the choice to the request form", () => {
    expect(requestHref({ service: "TRIP", place: "Akagera National Park" })).toBe("/enquire?service=TRIP&place=Akagera+National+Park");
    expect(requestHref({})).toBe("/enquire");
    expect(parkOffer("Akagera", "Akagera National Park", 3)).toMatchObject({ href: "#trips", label: "See Akagera trips" });
    // No trip listed: the button never leads to an empty list.
    expect(parkOffer("Nyungwe", "Nyungwe National Park", 0)).toMatchObject({ label: "Plan a trip to Nyungwe" });
    expect(parkOffer("Nyungwe", "Nyungwe National Park", 0).href).toContain("/enquire");
    expect(routeOffer("Dubai", "DXB", true)).toMatchObject({ label: "Find flights to Dubai", href: "/flights?to=DXB#flight-request" });
    expect(routeOffer("Dubai", "DXB", false).label).toBe("Get a flight quote");
  });
});

describe("guides", () => {
  it("each lead to the trip or flight they are about", () => {
    for (const guide of GUIDES) expect(guideOffer(guide.slug, live.publications, true)?.href, guide.slug).toBeTruthy();
    expect(guideTopic("rwanda-gorilla-permit-price")).toMatchObject({ sells: "park", park: "volcanoes" });
    expect(guideOffer("rwanda-visa-on-arrival", live.publications, true)).toMatchObject({ href: "/flights", label: "Find flights" });
    expect(guideOffer("rwanda-visa-on-arrival", request.publications, false)?.label).toBe("Get a flight quote");
    expect(guideOffer("rwanda-gorilla-permit-price", all("HIDDEN"), false)).toBeUndefined();
  });
});

describe("the click counter", () => {
  it("knows a page by its kind, never by its address", () => {
    expect(pageGroup("/")).toBe("HOME");
    expect(pageGroup("/tours")).toBe("TRIPS");
    expect(pageGroup("/tours/gorilla-trek")).toBe("TRIP");
    expect(pageGroup("/flights/kigali-to-dubai")).toBe("ROUTES");
    expect(pageGroup("/flights/book")).toBe("FLIGHTS");
    expect(pageGroup("/pay/secret-token")).toBe("OTHER");
    expect(pageGroup("/constructor")).toBe("OTHER");
  });

  it("adds a page's buttons and WhatsApp up, busiest first", () => {
    expect(
      pressesByPage([
        { page: "GUIDES", placement: "HEADER", clicks: 2 },
        { page: "WEDDINGS", placement: "PAGE_BAR", clicks: 5 },
        { page: "WEDDINGS", placement: "WHATSAPP", clicks: 3 },
      ]),
    ).toEqual([
      { page: "WEDDINGS", name: "Weddings", total: 8, whatsapp: 3, buttons: 5 },
      { page: "GUIDES", name: "Travel guides and blog", total: 2, whatsapp: 0, buttons: 2 },
    ]);
  });

  it("accepts every placement the site uses", () => {
    const used = new Set<string>();
    for (const file of readdirSync(join(process.cwd(), "src"), { recursive: true, encoding: "utf8" })) {
      if (!file.endsWith(".tsx")) continue;
      const text = readFileSync(join(process.cwd(), "src", file), "utf8");
      for (const m of text.matchAll(/data-placement="([^"]+)"/g)) used.add(m[1]!);
    }
    const known = new Set<string>(INTERACTION_PLACEMENTS);
    expect([...used].filter((name) => !known.has(name))).toEqual([]);
  });
});
