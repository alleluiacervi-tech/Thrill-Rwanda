import { describe, expect, it, vi } from "vitest";
vi.mock("@/data/flight-airports.json", () => ({ default: [] }));
import { DIRECT_NOTE, fareStopsCell, fareStopsLabel } from "./fare-stops";
import { allDestinations } from "./flight-destinations";
import { countWords, routeCopy, routeStats, similarity, type PricedObservation } from "./route-insights";
import { assessRoutes, MIN_ROUTE_WORDS } from "./route-quality";

const now = new Date("2026-12-06T09:00:00Z");
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);
const place = (code: string) => allDestinations.find((d) => d.code === code)!;

/** A route's checks: one per day, departures spread over the next months. */
function checks(
  count: number,
  make: (i: number) => Partial<PricedObservation>,
): PricedObservation[] {
  return Array.from({ length: count }, (_, i) => ({
    airline: "RwandAir",
    stops: 0,
    checkedAt: daysAgo(count - i),
    departureDate: new Date(Date.UTC(2026, 11 + (i % 3), 5 + (i % 20))),
    currency: "USD",
    totalMinor: 30000,
    source: "fxport",
    durationMinutes: 85,
    rwf: 246_100 + (i % 5) * 9_000,
    ...make(i),
  }));
}

const nairobi = checks(24, (i) => ({
  airline: i % 3 ? "RwandAir" : "Kenya Airways",
  durationMinutes: i % 3 ? 85 : 90,
  rwf: 230_000 + ((i * 7919) % 11) * 6_100,
}));
const dubai = checks(20, (i) => ({
  airline: i % 2 ? "Kenya Airways" : "Ethiopian Airlines",
  stops: 1,
  durationMinutes: 600 + (i % 4) * 75,
  rwf: 648_000 + ((i * 31) % 9) * 14_500,
}));
const london = checks(18, (i) => ({
  airline: i % 4 === 0 ? "RwandAir" : i % 4 === 1 ? "Qatar Airways" : "KLM",
  stops: i % 4 === 0 ? 0 : 1,
  durationMinutes: i % 4 === 0 ? 525 : 940 + (i % 3) * 60,
  rwf: 1_150_000 + ((i * 13) % 7) * 41_000,
}));

describe("route stats", () => {
  it("states only what the observations hold", () => {
    const stats = routeStats(nairobi, now);
    expect(stats.checks).toBe(24);
    expect(stats.direct).toBe("yes");
    expect(stats.airlines.map((a) => a.name)).toEqual(["RwandAir", "Kenya Airways"]);
    expect(stats.lowest30?.rwf).toBe(Math.min(...nairobi.filter((r) => r.checkedAt >= daysAgo(30)).map((r) => r.rwf!)));
    expect(stats.durationDirect?.median).toBe(85);
  });

  it("leaves an unpriced fare out of franc figures but counts the check", () => {
    const rows = checks(6, (i) => ({ rwf: i === 0 ? 200_000 : null }));
    const stats = routeStats(rows, now);
    expect(stats.checks).toBe(6);
    expect(stats.pricedChecks).toBe(1);
    expect(stats.range).toEqual({ min: 200_000, max: 200_000 });
  });

  it("says nothing about a duration that was never stored", () => {
    const stats = routeStats(checks(6, () => ({ durationMinutes: null })), now);
    const text = [routeCopy(place("NBO"), stats).summary, ...routeCopy(place("NBO"), stats).paragraphs].join(" ");
    expect(stats.durationDirect).toBeNull();
    expect(text).not.toMatch(/takes about|took/);
  });
});

describe("route copy", () => {
  it("opens with a dated, priced answer and stays route-specific", () => {
    const copy = routeCopy(place("NBO"), routeStats(nairobi, now));
    expect(copy.summary).toMatch(/^The lowest one-way economy fare our daily check found from Kigali to Nairobi in the last 30 days was RWF [\d,]+/);
    expect(countWords(copy.summary)).toBeGreaterThanOrEqual(30);
    expect(countWords(copy.summary)).toBeLessThanOrEqual(70);
    expect(copy.paragraphs.join(" ")).toContain("Jomo Kenyatta International Airport (NBO)");
    // The old page listed every raw check, with its source; that is not prose.
    expect(copy.paragraphs.join(" ")).not.toMatch(/source (fxport|duffel)/);
  });
});

/**
 * The sources store 0 stops for one flight number. Such a flight can still
 * land on the way, so the page may say "direct" and may never say "nonstop".
 * The fixtures are the three routes the live pages got wrong on 10 Dec 2026.
 */
describe("direct is not nonstop", () => {
  const fullText = (code: string, rows: PricedObservation[]) => {
    const copy = routeCopy(place(code), routeStats(rows, now));
    return { copy, text: [copy.summary, ...copy.paragraphs].join(" ") };
  };
  // One flight number that lands in Entebbe: 9 h 40 min from departure to arrival.
  const istanbul = checks(12, (i) => ({
    airline: i % 3 === 0 ? "Turkish Airlines" : "Ethiopian Airlines",
    stops: i % 3 === 0 ? 0 : 1,
    durationMinutes: i % 3 === 0 ? 580 : 700 + (i % 4) * 45,
    rwf: 787_200 + ((i * 17) % 7) * 21_300,
  }));
  // One flight number that lands in Paris: 11 h 10 min.
  const brussels = checks(12, (i) => ({
    airline: i % 4 === 0 ? "RwandAir" : "Qatar Airways",
    stops: i % 4 === 0 ? 0 : 1,
    durationMinutes: i % 4 === 0 ? 670 : 900 + (i % 3) * 70,
    rwf: 586_300 + ((i * 11) % 5) * 48_100,
  }));
  // The cheapest fare on every date connected, though an airline flies the route on one flight number.
  const darEsSalaam = checks(12, (i) => ({
    airline: "Ethiopian Airlines",
    stops: 1,
    durationMinutes: 385 + (i % 3) * 40,
    rwf: 466_100 + ((i * 5) % 6) * 2_300,
  }));

  it("never writes nonstop from stored stops", () => {
    for (const [code, rows] of [["NBO", nairobi], ["IST", istanbul], ["BRU", brussels], ["DAR", darEsSalaam], ["LHR", london]] as const) {
      expect(fullText(code, rows).text, code).not.toMatch(/non-?stop/i);
    }
  });

  it("calls one flight number direct and gives its time as a journey, stops included", () => {
    const { copy, text } = fullText("IST", istanbul);
    expect(copy.summary).toContain("Turkish Airlines came up with a direct flight, on one flight number.");
    expect(copy.summary).toContain("Direct, the journey took about 9 h 40 min, any stop on the way included.");
    expect(copy.summary).not.toMatch(/the flight takes/);
    expect(text).toContain("A direct flight to Istanbul keeps one flight number but can still land on the way; our fare data does not record whether it does.");
    expect(fullText("BRU", brussels).copy.summary).toContain("Direct, the journey took about 11 h 10 min, any stop on the way included.");
  });

  it("does not turn connecting cheapest fares into a claim about the route", () => {
    const stats = routeStats(darEsSalaam, now);
    const { copy, text } = fullText("DAR", darEsSalaam);
    expect(stats.direct).toBe("no");
    expect(stats.directAirlines).toEqual([]);
    expect(copy.summary).toContain("The cheapest fare to Dar es Salaam on each date we checked had at least one stop.");
    expect(text).toContain("We keep only the cheapest fare for each date, so this does not show whether an airline flies direct to Dar es Salaam.");
    expect(text).not.toMatch(/connections only|plan for a connection|Every fare we found/);
    // No direct fare was kept, so nothing is said about direct journey times.
    expect(stats.durationDirect).toBeNull();
    expect(text).not.toMatch(/Direct, the journey|direct journeys we recorded/i);
  });

  it("labels stored stops the same way on every page", () => {
    expect([0, 1, 2, -1].map(fareStopsLabel)).toEqual(["direct", "1 stop", "2 stops", "connecting"]);
    expect(fareStopsCell(0)).toBe("Direct");
    expect(DIRECT_NOTE).toMatch(/can still land on the way/);
    expect(DIRECT_NOTE).not.toMatch(/non-?stop/i);
  });

  it("keeps the answer short enough to lead the page", () => {
    for (const [code, rows] of [["NBO", nairobi], ["IST", istanbul], ["DAR", darEsSalaam]] as const) {
      expect(countWords(fullText(code, rows).copy.summary), code).toBeLessThanOrEqual(70);
    }
  });
});

describe("route gate", () => {
  const data = new Map([
    ["NBO", nairobi],
    ["DXB", dubai],
    ["LHR", london],
    ["EBB", checks(3, () => ({}))],
    ["BRU", checks(8, () => ({ durationMinutes: null, airline: "Brussels Airlines", stops: 1 }))],
  ]);
  const routes = assessRoutes(allDestinations, data, now);

  it("indexes a route with enough of its own data", () => {
    for (const code of ["NBO", "DXB", "LHR"]) {
      const gate = routes.get(code)!.gate;
      expect(gate.reasons, code).toEqual([]);
      expect(gate.words).toBeGreaterThanOrEqual(MIN_ROUTE_WORDS);
      expect(gate.index).toBe(true);
    }
  });

  it("keeps sibling pages under 60% alike", () => {
    for (const code of ["NBO", "DXB", "LHR"]) expect(routes.get(code)!.gate.similarity, code).toBeLessThan(0.6);
  });

  it("noindexes a thin route and says why", () => {
    expect(routes.get("EBB")!.gate.index).toBe(false);
    expect(routes.get("EBB")!.gate.reasons[0]).toContain("fewer than 5 fare observations in the last 60 days (3)");
    expect(routes.get("BRU")!.gate.reasons).toContain("no flight duration is stored for this route yet");
    expect(routes.get("ZRH")!.gate.index).toBe(false);
  });

  it("measures similarity on shingles", () => {
    expect(similarity("one two three four five six", "one two three four five six")).toBe(1);
    expect(similarity("one two three four five six", "seven eight nine ten eleven twelve")).toBe(0);
  });
});
