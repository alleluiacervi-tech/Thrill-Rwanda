import { describe, expect, it } from "vitest";
import { defaultPublications } from "@/lib/launch-rules";
import { hotelVisibility, tourVisibility, vehicleVisibility } from "@/lib/listing-visibility";

const on = defaultPublications();
const managed = { id: "p", status: "VERIFIED", userId: null, userActive: null };
const tour = { isPublished: true, offerApproval: "ok", collection: null, fixedDepartures: false, durationDays: 3, upcomingDepartures: 0 };

describe("listing visibility", () => {
  it("treats a provider the desk manages as live", () => {
    expect(vehicleVisibility({ isPublished: true }, managed, on).live).toBe(true);
  });

  it("hides a listing whose provider login is deactivated", () => {
    const v = vehicleVisibility({ isPublished: true }, { ...managed, userId: "u", userActive: false }, on);
    expect(v.live).toBe(false);
    expect(v.checks.find((c) => !c.ok)?.label).toMatch(/deactivated/);
  });

  it("needs an approved offer before a trip shows", () => {
    const v = tourVisibility({ ...tour, offerApproval: null, isPublished: false }, managed, on);
    expect(v.live).toBe(false);
    expect(v.checks.filter((c) => !c.ok).map((c) => c.fix?.kind)).toEqual(["anchor", undefined]);
  });

  it("asks a Tembera edition for fixed dates and an upcoming departure", () => {
    const v = tourVisibility({ ...tour, collection: "TEMBERA" }, managed, on);
    expect(v.checks.filter((c) => !c.ok).map((c) => c.label)).toEqual([
      "A Tembera edition must run on fixed dates",
      "No upcoming date",
    ]);
    expect(tourVisibility({ ...tour, collection: "TEMBERA", fixedDepartures: true, upcomingDepartures: 2 }, managed, on).live).toBe(true);
  });

  it("keeps Tembera to the 3, 5 and 10 day trips", () => {
    const v = tourVisibility({ ...tour, collection: "TEMBERA", fixedDepartures: true, upcomingDepartures: 1, durationDays: 2 }, managed, on);
    expect(v.live).toBe(false);
    expect(v.checks.find((c) => !c.ok)?.label).toMatch(/3, 5 or 10 days/);
  });

  it("needs a published room for a hotel", () => {
    expect(hotelVisibility({ isPublished: true, rooms: 2, publishedRooms: 0 }, managed, on).live).toBe(false);
    expect(hotelVisibility({ isPublished: true, rooms: 2, publishedRooms: 1 }, managed, on).live).toBe(true);
  });

  it("follows the service switch in Launch controls", () => {
    expect(vehicleVisibility({ isPublished: true }, managed, { ...on, TRANSPORT: "HIDDEN" }).live).toBe(false);
  });
});
