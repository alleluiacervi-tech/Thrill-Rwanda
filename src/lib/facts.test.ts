import { describe, expect, it } from "vitest";
import { expiredFacts, fact, FACT_CHANGES, FACTS, factValue, publishedFacts, validFact, type Fact } from "./facts";

const sample: Fact = {
  key: "sample",
  label: "Sample",
  value: 1,
  unit: "USD",
  audience: "all",
  quote: "The sample line says 1.",
  sourceName: "Example",
  sourceUrl: "https://example.com/fees",
  sourceKind: "official",
  verifiedAt: "2026-12-06",
  reviewBy: "2026-12-31",
  owner: "Desk",
  critical: true,
};

describe("facts registry", () => {
  it("refuses a number without an https source, a quote or real dates", () => {
    expect(validFact({ ...sample, sourceUrl: "http://example.com/fees" })).toBe(false);
    expect(validFact({ ...sample, quote: "" })).toBe(false);
    expect(validFact({ ...sample, verifiedAt: "6 December 2026" })).toBe(false);
    expect(validFact({ ...sample, reviewBy: "2026-12-01" })).toBe(false);
    expect(validFact(sample)).toBe(true);
  });

  it("withholds a critical fact once its review date has passed", () => {
    const list = [sample, { ...sample, key: "soft", critical: false }];
    expect(fact("sample", new Date("2026-12-20T10:00:00Z"), list)).not.toBeNull();
    expect(fact("sample", new Date("2027-01-02T10:00:00Z"), list)).toBeNull();
    expect(fact("soft", new Date("2027-01-02T10:00:00Z"), list)).not.toBeNull();
    expect(expiredFacts(new Date("2027-01-02T10:00:00Z"), list).map((f) => f.key)).toEqual(["sample", "soft"]);
  });

  it("formats official tariffs as published", () => {
    expect(factValue(sample)).toBe("US$1");
    expect(factValue({ ...sample, value: 0 })).toBe("Free");
    expect(factValue({ ...sample, value: 5_000_000, unit: "RWF" })).toBe("RWF 5,000,000");
  });

  it("holds only valid, sourced entries", () => {
    for (const item of FACTS) expect(validFact(item), item.key).toBe(true);
    expect(new Set(FACTS.map((f) => f.key)).size).toBe(FACTS.length);
    for (const change of FACT_CHANGES) for (const key of change.keys ?? []) expect(FACTS.some((f) => f.key === key), key).toBe(true);
  });

  // The publishing block (brief §6.1): a deploy fails while a critical fact is past its review date.
  // Re-read the source, then move verifiedAt and reviewBy on (and record the change in FACT_CHANGES).
  it("has no critical fact past its review date today", () => {
    const now = new Date();
    const due = expiredFacts(now).filter((f) => f.critical).map((f) => `${f.key} (review by ${f.reviewBy}, ${f.sourceUrl})`);
    expect(due).toEqual([]);
    expect(publishedFacts(now).length).toBeGreaterThan(0);
  });
});
