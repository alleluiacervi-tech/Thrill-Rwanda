import { describe, expect, it } from "vitest";
import { fxReferenceParts, normalizeFxFare } from "./mapping";
import { fromZonedTime } from "./time";

const raw = {
  id: "fx_offer_a1234567", lastTicketingDateTime: "2027-01-08T09:00:00Z", supportHold: true,
  pricing: { supplierCurrency: "USD", agencyCurrency: "DZD", b2bPrice: 21611.2, finalPrice: 21632.82 },
  itinerary: [{ duration: "PT2H30M", stops: 0, segments: [{
    id: "s1", cabin: "ECONOMY", flight: { carrierCode: "AH", carrierName: "Air Algérie", flightNumber: "1002" },
    departure: { airportCode: "ALG", datetime: "2027-01-15T07:15:00", timeZone: "Africa/Algiers" },
    arrival: { airportCode: "CDG", datetime: "2027-01-15T09:45:00", timeZone: "Europe/Paris" },
  }] }],
  travelerPricing: [{ travelerId: "1", travelerType: "ADULT", fareDetailsBySegment: [{ segmentId: "s1", includedCheckedBags: { quantity: 1 } }] }],
  conditions: { refundBeforeDeparture: { allowed: false }, changeBeforeDeparture: { allowed: true } },
};

describe("FX-Port offer normalization", () => {
  it("retains supplier-scoped search IDs and agency cost without reapplying FX", () => {
    const fare = normalizeFxFare("fs_e1853430-16e2-4bcb-8f11-4f7bfbc33602", raw)!;
    expect(fxReferenceParts(fare.id)).toEqual({ search_id: "fs_e1853430-16e2-4bcb-8f11-4f7bfbc33602", offer_id: raw.id });
    expect(fare.totalMinor).toBe(2161120);
    expect(fare.currency).toBe("DZD");
    expect(fare.option.source).toBe("FXPORT");
    expect(fare.refundable).toBe(false);
    expect(fare.baggage).toContain("Cabin baggage: details unavailable");
    expect(fare.checkedBag).toBe(true);
    expect(fare.slices[0].segments[0].flight).toBe("AH1002");
  });

  it("leaves unreported data unknown and rejects unusable offers", () => {
    const fare = normalizeFxFare("fs_test", { ...raw, conditions: undefined, travelerPricing: undefined, lastTicketingDateTime: null });
    expect(fare?.expiresAt).toBe("");
    expect(fare?.checkedBag).toBeUndefined();
    expect(fare?.refundable).toBeUndefined();
    expect(normalizeFxFare("fs_test", { ...raw, pricing: { agencyCurrency: "USD", finalPrice: 100 } })).toBeNull();
    expect(normalizeFxFare("fs_test", { ...raw, itinerary: [] })).toBeNull();
    expect(fxReferenceParts("fxport.fs_test.fx_offer_x.slash")).toBeNull();
  });

  it("measures connections across time zones with DST", () => {
    const arrival = fromZonedTime("2027-07-10T18:00:00", "Europe/Paris");
    const departure = fromZonedTime("2027-07-10T18:30:00", "Europe/London");
    expect((departure - arrival) / 60_000).toBe(90);
    expect(Number.isNaN(fromZonedTime("2027-07-10T18:00:00"))).toBe(true);
  });
});
