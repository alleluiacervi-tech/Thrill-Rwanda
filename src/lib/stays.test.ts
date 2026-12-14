import { describe, expect, it } from "vitest";
import { STAY_REQUEST_HREF, STAY_REQUEST_LABEL, stayLink } from "@/lib/stays";

describe("stayLink", () => {
  const hotels = { href: "/hotels", label: "Hotels & stays" };

  it("sends the hotels link to the stay request while nothing is listed", () => {
    expect(stayLink(hotels, false)).toEqual({ href: STAY_REQUEST_HREF, label: STAY_REQUEST_LABEL });
  });

  it("keeps the hotels link once stays are listed", () => {
    expect(stayLink(hotels, true)).toBe(hotels);
  });

  it("leaves other links alone", () => {
    const cars = { href: "/cars", label: "Car hire" };
    expect(stayLink(cars, false)).toBe(cars);
  });
});
