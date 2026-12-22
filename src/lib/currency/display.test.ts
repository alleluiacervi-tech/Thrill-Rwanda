import { describe, expect, it } from "vitest";
import { convert, currencyForCountry, formatAmount, roundGuide, toMajor } from "@/lib/currency/display";
import { offer } from "@/lib/offer";
import { defaultPublications } from "@/lib/launch-rules";

const rates = { RWF: 1480, EUR: 0.936, KES: 130.4, GBP: 0.782 };

describe("display currency", () => {
  it("picks the visitor's currency from their country", () => {
    expect(currencyForCountry("RW")).toBe("RWF");
    expect(currencyForCountry("fr")).toBe("EUR");
    expect(currencyForCountry("KE")).toBe("KES");
    expect(currencyForCountry("SN")).toBe("XOF");
    expect(currencyForCountry(null)).toBe("USD");
    expect(currencyForCountry("XX")).toBe("USD");
  });

  it("converts through the dollar and refuses a missing rate", () => {
    expect(convert(2450, "USD", "EUR", rates)).toBeCloseTo(2293.2, 1);
    expect(convert(246300, "RWF", "USD", rates)).toBeCloseTo(166.42, 2);
    expect(convert(246300, "RWF", "KES", rates)).toBeCloseTo(21701, 0);
    expect(convert(100, "USD", "JPY", rates)).toBeNull();
    expect(convert(5, "RWF", "RWF", {})).toBe(5);
  });

  it("rounds converted figures to whole units, so totals still add up", () => {
    expect(roundGuide(2293.2)).toBe(2293);
    expect(roundGuide(319437.6)).toBe(319438);
    expect(roundGuide(166.42)).toBe(166);
  });

  it("formats with an unambiguous sign or the code", () => {
    expect(formatAmount(2450, "USD")).toBe("US$2,450");
    expect(formatAmount(246300, "RWF")).toMatch(/^RWF\s246,300$/u);
    expect(formatAmount(2290, "EUR")).toBe("€2,290");
  });

  it("reads stored minor units", () => {
    expect(toMajor(245000, "USD")).toBe(2450);
    expect(toMajor(246300, "RWF")).toBe(246300);
  });
});

describe("offer() with the live flight shop", () => {
  const publications = { ...defaultPublications(), FLIGHT: "ENQUIRY" as const };
  it("says quote while the shop is closed", () => {
    expect(offer(publications).flightAction).toBe("Get a flight quote");
  });
  it("says find flights while the public can buy online", () => {
    const o = offer(publications, { flightsOnline: true });
    expect(o.flightDirect).toBe(true);
    expect(o.flightAction).toBe("Find flights");
  });
  it("keeps a hidden service hidden", () => {
    expect(offer({ ...publications, FLIGHT: "HIDDEN" }, { flightsOnline: true }).flight).toBe(false);
  });
});
