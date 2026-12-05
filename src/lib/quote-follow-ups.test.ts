import { describe, expect, it } from "vitest";
import { followUpStepFor } from "@/lib/quote-follow-ups";

describe("followUpStepFor", () => {
  const issued = new Date("2027-01-10T09:00:00Z");
  const at = (iso: string) => followUpStepFor(issued, new Date(iso));
  it("fires on days 2, 5 and 10 only", () => {
    expect(at("2027-01-11T09:00:00Z")).toBeNull();
    expect(at("2027-01-12T10:00:00Z")?.day).toBe(2);
    expect(at("2027-01-15T10:00:00Z")?.day).toBe(5);
    expect(at("2027-01-20T10:00:00Z")?.day).toBe(10);
    expect(at("2027-01-21T10:00:00Z")).toBeNull();
  });
});
