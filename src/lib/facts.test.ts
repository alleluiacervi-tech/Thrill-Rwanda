import { describe, expect, it } from "vitest";
import { publishedFacts, publishFact } from "./facts";

const complete = {
  id: "sample",
  label: "Sample",
  value: 1,
  unit: "USD",
  quote: "The sample line says 1.",
  sourceUrl: "https://example.com/fees",
  verifiedAt: "2026-12-06",
};

describe("facts registry", () => {
  it("refuses a number without a source URL and a fetch date", () => {
    expect(publishFact({ ...complete, sourceUrl: undefined })).toBeNull();
    expect(publishFact({ ...complete, verifiedAt: undefined })).toBeNull();
    expect(publishFact({ ...complete, sourceUrl: "http://example.com/fees" })).toBeNull();
    expect(publishFact({ ...complete, verifiedAt: "6 December 2026" })).toBeNull();
  });

  it("keeps a number that has both", () => {
    expect(publishFact(complete)).toMatchObject({ value: 1, sourceUrl: "https://example.com/fees", verifiedAt: "2026-12-06" });
  });

  it("publishes nothing until an official figure is recorded", () => {
    expect(publishedFacts()).toEqual([]);
  });
});
