import { describe, expect, it, vi } from "vitest";
import { normalizeFxFare, onboardFrom } from "@/lib/fxport/mapping";
import { fxSearchBody } from "@/lib/fxport/client";

vi.mock("server-only", () => ({}));
import { bagFacts, onboardShort } from "./flight-baggage";
import { parseShopSearch, searchQuery } from "./flight-shop-rules";

const segment = (id: string, carrier: string, number: string, extra: object = {}) => ({
  id, cabin: "ECONOMY", flight: { carrierCode: carrier, carrierName: carrier === "WB" ? "RwandAir" : "Qatar Airways", flightNumber: number, operatingCarrier: carrier, operatingCarrierName: carrier === "WB" ? "RwandAir" : "Qatar Airways", ...extra },
  departure: { airportCode: "KGL", datetime: "2027-01-15T01:00:00", timeZone: "Africa/Kigali" },
  arrival: { airportCode: "NBO", datetime: "2027-01-15T03:40:00", timeZone: "Africa/Nairobi" },
});
const offer = (segments: object[], details: object[], more: object = {}) => ({
  id: "fx_offer_a1234567",
  pricing: { agencyCurrency: "RWF", b2bPrice: 550683.94 },
  itinerary: [{ duration: "PT1H40M", stops: 0, segments }],
  travelerPricing: [{ travelerId: "p1", travelerType: "ADULT", fareDetailsBySegment: details }],
  ...more,
});
const detail = (segmentId: string, checked: number, amenities: object[] = []) => ({ segmentId, includedCheckedBags: { quantity: checked }, includedCabinBags: { quantity: 1 }, amenities });

describe("bags, legroom and who flies the plane, from FX-Port", () => {
  it("reads live amenity wording", () => {
    expect(onboardFrom([
      { description: "30 INCH SEAT PITCH", isChargeable: false, amenityType: "SEAT" },
      { description: "POWER SUPPLY", isChargeable: false, amenityType: "ENTERTAINMENT" },
      { description: "WIFI", isChargeable: true, amenityType: "WIFI" },
    ])).toEqual({ legroom: 30, power: true, wifi: "paid" });
    expect(onboardFrom([{ description: "WIFI AVAILABLE", isChargeable: false, amenityType: "WIFI" }])).toEqual({ wifi: "free" });
    expect(onboardFrom([])).toBeUndefined();
  });

  it("says no checked bag instead of 0 pieces", () => {
    const fare = normalizeFxFare("fs_x", offer([segment("s1", "WB", "0464")], [detail("s1", 0)]))!;
    expect(fare.baggage).toBe("Checked baggage: none. Cabin baggage: 1 piece.");
    expect(fare.bags).toEqual({ checked: 0, cabin: 1 });
    expect(bagFacts(fare)?.short).toBe("No checked bag");
  });

  it("gives verified kilos for RwandAir's own flights only", () => {
    const own = normalizeFxFare("fs_x", offer([segment("s1", "WB", "0464")], [detail("s1", 2, [{ description: "31 INCH SEAT PITCH", isChargeable: false, amenityType: "SEAT" }])]))!;
    expect(own.slices[0].segments[0].operating).toBeUndefined();
    expect(bagFacts(own)).toMatchObject({ short: "2 × 23 kg", checked: "2 bags up to 23 kg each" });
    expect(onboardShort(own.onboard)).toEqual(["31 in legroom"]);

    const codeshare = normalizeFxFare("fs_x", offer([segment("s1", "WB", "5943", { operatingCarrier: "QR", operatingCarrierName: "Qatar Airways" })], [detail("s1", 2)]))!;
    expect(codeshare.slices[0].segments[0].operating).toBe("Qatar Airways");
    expect(bagFacts(codeshare)?.short).toBe("2 checked bags");

    const hahn = normalizeFxFare("fs_x", offer([segment("s1", "WB", "0464")], [detail("s1", 1)], { validatingAirline: [{ code: "HR", name: "Hahn Air" }] }))!;
    expect(hahn.issuedBy).toEqual({ code: "HR", name: "Hahn Air" });
    expect(bagFacts(hahn)?.short).toBe("1 checked bag");
  });

  it("counts the fewest bags when flights differ", () => {
    const fare = normalizeFxFare("fs_x", { ...offer([segment("s1", "QR", "1"), segment("s2", "QR", "2")], [detail("s1", 2), detail("s2", 1)]), itinerary: [{ duration: "PT9H", stops: 1, segments: [segment("s1", "QR", "1"), segment("s2", "QR", "2")] }] })!;
    expect(fare.bags?.checked).toBe(1);
    expect(fare.baggage).toContain("varies");
  });
});

describe("children's ages", () => {
  const query = { from: "KGL", to: "NBO", depart: "2027-01-15", adults: "2", children: "2", childAges: "4,9" };
  it("round-trips through the query and reaches FX-Port", () => {
    const parsed = parseShopSearch(query, "2026-11-29");
    expect(parsed.ok && parsed.search.childAges).toEqual([4, 9]);
    if (!parsed.ok) return;
    expect(searchQuery(parsed.search)).toContain("childAges=4%2C9");
    expect(fxSearchBody(parsed.search).passengers).toEqual({ adults: 2, children: 2, infants: 0, child_ages: [4, 9] });
  });
  it("rejects a count that does not match", () => {
    expect(parseShopSearch({ ...query, childAges: "4" }, "2026-11-29").ok).toBe(false);
    expect(parseShopSearch({ ...query, childAges: "1,9" }, "2026-11-29").ok).toBe(false);
  });
});
