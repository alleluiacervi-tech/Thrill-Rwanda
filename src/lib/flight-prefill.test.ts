import { describe, expect, it } from "vitest";
import { prefillFromSearch } from "./flight-prefill";
import { parseShopSearch } from "./flight-shop-rules";

const search = (query: Record<string, string>) => {
  const parsed = parseShopSearch(query, "2026-12-01");
  if (!parsed.ok) throw new Error(String(parsed.error));
  return parsed.search;
};

describe("prefillFromSearch", () => {
  it("fills a return trip with its travellers, ages and options", () => {
    const prefill = prefillFromSearch(search({ from: "KGL", to: "NBO", depart: "2026-12-20", return: "2026-12-27", adults: "2", children: "1", childAges: "6", nonstop: "1", flexible: "1", cabin: "BUSINESS" }));
    expect(prefill).toMatchObject({
      origin: "Kigali (KGL)", destination: "Nairobi (NBO)", departureDate: "2026-12-20", returnDate: "2026-12-27",
      adults: "2", children: "1", childAges: [6], cabin: "BUSINESS", tripType: "RETURN", nonstop: true, flexible: true,
    });
  });

  it("keeps multi-city flights, linked where one leaves from the last arrival", () => {
    const prefill = prefillFromSearch(search({ from: "KGL", to: "NBO", depart: "2026-12-20", legs: "NBO:DXB:2026-12-24,DOH:KGL:2026-12-30" }));
    expect(prefill.tripType).toBe("MULTI_CITY");
    expect(prefill.legs).toEqual([
      { origin: undefined, destination: expect.stringContaining("(DXB)"), departureDate: "2026-12-24" },
      { origin: expect.stringContaining("(DOH)"), destination: "Kigali (KGL)", departureDate: "2026-12-30" },
    ]);
  });
});
