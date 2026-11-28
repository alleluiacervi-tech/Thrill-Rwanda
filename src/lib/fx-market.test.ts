import { describe, expect, it } from "vitest";
import { pickMarketRate } from "./fx-market";
import { customerQuote, ONLINE_FLIGHT_PREPARED_BY, type QuoteSnapshot } from "./quote-rules";
import { renderQuoteHtml } from "./quote-render";

const quote = (preparedBy: string): QuoteSnapshot => ({
  reference: "TR-1", version: 1, customerName: "A Traveller", preparedBy,
  company: { name: "Thrill Rwanda", email: "a@b.c", phone: "1", address: "Kigali" },
  issuedAt: "2026-11-28T10:00:00Z", expiresAt: "2026-11-29T10:00:00Z", paymentDeadline: "2026-11-29T10:00:00Z",
  currency: "RWF", serviceDescription: "", travelSummary: "", supplierConditions: "", taxTreatment: "", terms: "",
  items: [
    { kind: "SUPPLIER", description: "Air fare, Ethiopian Airlines: Kigali to Addis Ababa", quantity: 1, unitMinor: 1_480_000, totalMinor: 1_480_000 },
    { kind: "SERVICE_FEE", description: "Thrill Rwanda booking and ticketing service", quantity: 1, unitMinor: 74_020, totalMinor: 74_020 },
  ],
  totalMinor: 1_554_020,
});

describe("market dollar to franc rate", () => {
  it("takes the higher of two agreeing feeds, rounded up", () => {
    const pick = pickMarketRate([{ source: "a", rate: 1481.66, asOf: "" }, { source: "b", rate: 1478.63, asOf: "" }], 1450);
    expect(pick).toEqual({ ok: true, rate: 1482, sources: ["a", "b"] });
  });

  it("works with one feed when the other is down", () => {
    expect(pickMarketRate([{ source: "a", rate: 1479.2, asOf: "" }], null)).toMatchObject({ ok: true, rate: 1480 });
  });

  it("keeps the saved rate when the feeds disagree, jump or talk nonsense", () => {
    expect(pickMarketRate([{ source: "a", rate: 1480, asOf: "" }, { source: "b", rate: 1600, asOf: "" }], 1480).ok).toBe(false);
    expect(pickMarketRate([{ source: "a", rate: 1700, asOf: "" }], 1480).ok).toBe(false);
    expect(pickMarketRate([{ source: "a", rate: 1.48, asOf: "" }], null).ok).toBe(false);
    expect(pickMarketRate([], 1480).ok).toBe(false);
  });
});

describe("the customer's view of an online flight quote", () => {
  it("folds our service fee into the fare, keeping the total", () => {
    const seen = customerQuote(quote(ONLINE_FLIGHT_PREPARED_BY));
    expect(seen.items).toHaveLength(1);
    expect(seen.items[0]).toMatchObject({ kind: "SUPPLIER", totalMinor: 1_554_020, unitMinor: 1_554_020 });
    expect(seen.items[0].description).toContain("taxes and fees included");
    expect(seen.totalMinor).toBe(1_554_020);
    expect(renderQuoteHtml(seen)).not.toMatch(/ticketing service|service fee/i);
  });

  it("leaves desk quotes as written", () => {
    const desk = quote("Desk Agent");
    expect(customerQuote(desk)).toBe(desk);
  });
});
