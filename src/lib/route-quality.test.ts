import { describe, expect, it } from "vitest";
import { assessStoredRoute, countWords, MIN_ROUTE_WORDS, type RouteObservation } from "./route-quality";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

function observation(partial: Partial<RouteObservation> = {}): RouteObservation {
  return {
    airline: "RwandAir",
    stops: 0,
    checkedAt: day("2026-12-01"),
    departureDate: day("2026-12-20"),
    currency: "USD",
    totalMinor: 10000,
    source: "duffel",
    durationMinutes: null,
    ...partial,
  };
}

describe("route quality gate", () => {
  it("fails an empty read without treating a missing duration as a failure", () => {
    const gate = assessStoredRoute("Nairobi", "NBO", []);
    expect(gate.index).toBe(false);
    expect(gate.reasons).toEqual([
      "fewer than 5 observations in the last 60 days (0)",
      "no airline name is stored on those observations",
      "nonstop yes/no cannot be stated from the stored stops",
      `route-specific copy is ${gate.words} words, under 150`,
    ]);
    expect(gate.copy).toContain("Stored observations for Kigali (KGL) to Nairobi (NBO)");
    expect(gate.copy).not.toContain("Flight duration");
    expect(gate.words).toBe(countWords(gate.copy));
    expect(gate.words).toBeLessThan(MIN_ROUTE_WORDS);
  });

  it("does not fail five observations that have an airline and stops but no duration", () => {
    const rows = Array.from({ length: 5 }, (_, i) =>
      observation({
        checkedAt: day(`2026-11-${String(10 + i).padStart(2, "0")}`),
        stops: i === 0 ? 0 : 1,
        airline: i % 2 ? "Uganda Airlines" : "RwandAir",
      }),
    );
    const gate = assessStoredRoute("Nairobi", "NBO", rows);
    expect(gate.index).toBe(false);
    expect(gate.reasons).toEqual([`route-specific copy is ${gate.words} words, under 150`]);
    expect(gate.copy).not.toContain("Flight duration");
    expect(gate.copy).toContain("Airlines named on those observations: RwandAir, Uganda Airlines.");
    expect(gate.copy).toContain("Nonstop: mixed. 1 observation is stored as nonstop and 4 are not.");
    expect(gate.copy).not.toContain("10000");
  });

  it("indexes a long enough route with no stored duration", () => {
    const rows = Array.from({ length: 12 }, (_, i) =>
      observation({
        airline: i % 3 === 0 ? "RwandAir" : "Kenya Airways",
        stops: i % 4 === 0 ? 0 : 1,
        checkedAt: day(`2026-10-${String(10 + i).padStart(2, "0")}`),
        departureDate: day(`2026-12-${String(10 + (i % 9)).padStart(2, "0")}`),
      }),
    );
    const gate = assessStoredRoute("Nairobi", "NBO", rows);
    expect(gate.words).toBeGreaterThanOrEqual(MIN_ROUTE_WORDS);
    expect(gate.index).toBe(true);
    expect(gate.reasons).toEqual([]);
    expect(gate.copy).not.toContain("Flight duration");
  });

  it("states a duration only when one is stored, and still indexes", () => {
    const rows = Array.from({ length: 12 }, (_, i) =>
      observation({
        airline: i % 3 === 0 ? "RwandAir" : "Kenya Airways",
        stops: i % 4 === 0 ? 0 : 1,
        durationMinutes: 95,
        checkedAt: day(`2026-10-${String(10 + i).padStart(2, "0")}`),
        departureDate: day(`2026-12-${String(10 + (i % 9)).padStart(2, "0")}`),
        source: "duffel",
      }),
    );
    const gate = assessStoredRoute("Nairobi", "NBO", rows);
    expect(gate.words).toBeGreaterThanOrEqual(MIN_ROUTE_WORDS);
    expect(gate.index).toBe(true);
    expect(gate.reasons).toEqual([]);
    expect(gate.copy).toContain("Flight duration stored, in minutes, on these observations: 95.");
    expect(gate.copy).toContain("duration 95 minutes");
  });
});
