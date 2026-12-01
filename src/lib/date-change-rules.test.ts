import { describe, expect, it } from "vitest";
import {
  dateChangeStage, dateWindow, describeRequest, isUrgent, journeyLabel, journeys, newDateProblems, priceChange, replaceJourney,
  replacementProblems, supplierRequestText, ticketValidUntil, toFrancs, trackPosition, type DateChangeQuote,
} from "./date-change-rules";

const seg = (origin: string, destination: string, departLocal: string, arriveLocal: string) =>
  ({ airline: "WB", flightNumber: "100", origin, destination, departLocal, arriveLocal, cabin: "ECONOMY" as const, bookingClass: "", terminal: "" });

// Kigali to Nairobi via Entebbe, back two weeks later on a direct flight.
const trip = [
  seg("KGL", "EBB", "2027-03-01T08:00", "2027-03-01T09:00"),
  seg("EBB", "NBO", "2027-03-01T11:30", "2027-03-01T13:00"),
  seg("NBO", "KGL", "2027-03-15T18:00", "2027-03-15T19:00"),
];

describe("journeys", () => {
  it("joins connections and splits at a stopover longer than a day", () => {
    const list = journeys(trip);
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({ from: "KGL", to: "NBO", start: 0, departDate: "2027-03-01", arriveDate: "2027-03-01" });
    expect(list[0].segments).toHaveLength(2);
    expect(list[1]).toMatchObject({ from: "NBO", to: "KGL", start: 2, departDate: "2027-03-15" });
  });

  it("keeps an overnight connection under 24 hours in one journey", () => {
    const list = journeys([seg("KGL", "ADD", "2027-03-01T22:00", "2027-03-02T01:00"), seg("ADD", "LHR", "2027-03-02T23:30", "2027-03-03T05:00")]);
    expect(list).toHaveLength(1);
  });

  it("names outbound and return on a round trip", () => {
    const list = journeys(trip);
    expect(journeyLabel(list, 0)).toMatch(/^Outbound · /);
    expect(journeyLabel(list, 1)).toMatch(/^Return · Nairobi/);
  });
});

describe("dates", () => {
  const list = journeys(trip);

  it("gives a year of validity from the first flight", () => {
    expect(ticketValidUntil("2027-03-01")).toBe("2028-02-29");
    expect(ticketValidUntil("2026-01-31")).toBe("2027-01-30");
  });

  it("lets a return move later within the ticket's validity", () => {
    expect(newDateProblems(list, 1, "2027-03-22", "2027-03-05")).toEqual([]);
    expect(dateWindow(list, 1, "2027-03-05")).toEqual({ min: "2027-03-05", max: "2028-02-29", validity: "2028-02-29" });
  });

  it("refuses the same date, the past, a date beyond validity and a return before the outbound lands", () => {
    expect(newDateProblems(list, 1, "2027-03-15", "2027-02-01")[0]).toMatch(/already have/);
    expect(newDateProblems(list, 1, "2027-02-02", "2027-02-10")[0]).toMatch(/today onwards/);
    expect(newDateProblems(list, 1, "2028-03-01", "2027-02-01")[0]).toMatch(/valid until/);
    expect(newDateProblems(list, 1, "2027-02-27", "2027-02-01").join(" ")).toMatch(/lands on/);
  });

  it("refuses an outbound later than the return and any flight that has left", () => {
    expect(newDateProblems(list, 0, "2027-03-20", "2027-02-01")[0]).toMatch(/both flights must change/);
    expect(newDateProblems(list, 0, "2027-03-05", "2027-03-02")[0]).toMatch(/already left/);
  });

  it("marks today and tomorrow as urgent", () => {
    expect(isUrgent(list[1], "2027-03-14")).toBe(true);
    expect(isUrgent(list[1], "2027-03-13")).toBe(false);
  });

  it("writes the request in plain words", () => {
    expect(describeRequest({ label: "Return · Nairobi to Kigali", originalDate: "2027-03-15", newDate: "2027-03-22", flexibility: "ONE_DAY", timeOfDay: "MORNING", note: "" }))
      .toBe("Return · Nairobi to Kigali: move from Mon 15 Mar 2027 to Mon 22 Mar 2027 (a day either side is fine, morning preferred).");
  });
});

describe("price", () => {
  const rate = { usdRwf: 1400, bufferPercent: 2 };

  it("converts dollars with the buffer and rounds up to 100 francs", () => {
    // $75.00 × 1400 × 1.02 = 107 100 francs.
    expect(toFrancs(7500, "USD", rate)).toBe(107_100);
    expect(toFrancs(7501, "USD", rate)).toBe(107_200);
    expect(toFrancs(50_000, "RWF", null)).toBe(50_000);
    expect(toFrancs(0, "USD", null)).toBe(0);
  });

  it("needs a rate for dollars", () => {
    expect(() => toFrancs(100, "USD", null)).toThrow(/rate/);
  });

  it("totals the airline fee, fare difference and service fee", () => {
    const price = priceChange({ supplierCurrency: "USD", changeFeeMinor: 7500, fareDifferenceMinor: 12_000, serviceFeeRwf: 15_000, rate });
    expect(price.lines.map((l) => l.amountMinor)).toEqual([107_100, 171_400, 15_000]);
    expect(price.totalMinor).toBe(293_500);
  });
});

describe("new flights", () => {
  const list = journeys(trip);
  const later = [seg("NBO", "KGL", "2027-03-22T18:00", "2027-03-22T19:00")];

  it("must fly the same route", () => {
    expect(replacementProblems(list[1], later)).toEqual([]);
    expect(replacementProblems(list[1], [seg("NBO", "EBB", "2027-03-22T18:00", "2027-03-22T19:00")])[0]).toMatch(/arrive at KGL/);
  });

  it("swaps only the journey being changed", () => {
    const next = replaceJourney(trip, 1, later);
    expect(next.map((s) => s.departLocal)).toEqual(["2027-03-01T08:00", "2027-03-01T11:30", "2027-03-22T18:00"]);
  });

  it("refuses a swap that breaks the order of the trip", () => {
    expect(() => replaceJourney(trip, 0, [seg("KGL", "NBO", "2027-03-20T08:00", "2027-03-20T10:00")])).toThrow(/leaves before/);
  });
});

describe("stage", () => {
  const quote = { validUntil: "2027-03-10T12:00:00.000Z" } as DateChangeQuote;
  const before = new Date("2027-03-10T10:00:00Z");
  const after = new Date("2027-03-10T13:00:00Z");

  it("follows the request from checking to done", () => {
    expect(dateChangeStage({ status: "REQUESTED", quote: null }, false, before)).toBe("CHECKING");
    expect(dateChangeStage({ status: "QUOTED", quote }, false, before)).toBe("PRICE_READY");
    expect(dateChangeStage({ status: "QUOTED", quote: { ...quote, acceptedAt: "x" } }, false, before)).toBe("AWAITING_PAYMENT");
    expect(dateChangeStage({ status: "QUOTED", quote }, false, after)).toBe("PRICE_EXPIRED");
    expect(dateChangeStage({ status: "QUOTED", quote: { ...quote, acceptedAt: "x" } }, true, after)).toBe("PAID");
    expect(dateChangeStage({ status: "COMPLETED", quote }, true, after)).toBe("DONE");
    expect(trackPosition("PRICE_READY")).toBe(2);
  });
});

describe("supplier request", () => {
  it("names the booking, travellers, flight and new date and asks for a quote only", () => {
    const { subject, body } = supplierRequestText({
      partner: "FX-Port", orderId: "ord_123", pnr: "ABC123",
      details: { journey: 1, label: "Return · Nairobi to Kigali", from: "NBO", to: "KGL", originalDate: "2027-03-15", newDate: "2027-03-22", flexibility: "EXACT", timeOfDay: "ANY", note: "", urgent: false },
      travellers: [{ name: "MS ALICE UWASE", ticketNumber: "1762345678901" }],
      segments: [trip[2]],
    });
    expect(subject).toBe("Exchange request · order ord_123 · PNR ABC123");
    expect(body).toContain("MS ALICE UWASE, ticket 1762345678901");
    expect(body).toContain("WB100 NBO-KGL 2027-03-15 18:00");
    expect(body).toContain("New date requested: 2027-03-22");
    expect(body).toContain("Do not process the exchange until we confirm.");
  });
});
