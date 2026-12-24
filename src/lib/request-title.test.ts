import { describe, expect, it } from "vitest";
import { requestTitle } from "@/lib/request-title";

describe("requestTitle", () => {
  it("names a flight by its cities", () => {
    expect(requestTitle("FLIGHT", { origin: "KGL", destination: "BRU" })).toBe("Flights from Kigali to Brussels");
    expect(requestTitle("FLIGHT", { origin: "KGL", destination: "QQQ" })).toBe("Flights from Kigali to QQQ");
  });
  it("uses what the traveller asked about, then the place", () => {
    expect(requestTitle("TRIP", { subject: "Gorilla trek" })).toBe("Gorilla trek");
    expect(requestTitle("TRIP", { destination: "Lake Kivu" })).toBe("Trip to Lake Kivu");
  });
  it("never shows a service code", () => {
    for (const service of ["FLIGHT", "TRIP", "STAY", "TRANSPORT", "GROUP", "EVENT", "GENERAL", "SOMETHING_NEW"])
      for (const details of [null, {}, { destination: 4 }]) expect(requestTitle(service, details)).not.toMatch(/[A-Z]{3,}/);
  });
});
