import { describe, expect, it } from "vitest";
import { connectionWarnings, directionName, hoursText, legMinutes } from "./flight-itinerary";

const leg = (from: string, to: string, departLocal: string, arriveLocal: string, extra = {}) => ({ flight: "WB0464", from, to, departLocal, arriveLocal, ...extra });

describe("flight itinerary", () => {
  it("writes durations the way travellers read them", () => {
    expect(hoursText(40)).toBe("40m");
    expect(hoursText(60)).toBe("1h");
    expect(hoursText(425)).toBe("7h 5m");
    expect(hoursText(Infinity)).toBe("");
  });

  it("names each direction", () => {
    expect(directionName(0, 2, true)).toBe("Outbound");
    expect(directionName(1, 2, true)).toBe("Return");
    expect(directionName(2, 3, false)).toBe("Flight 3");
    expect(directionName(0, 1, false)).toBe("Outbound");
  });

  it("times a flight across time zones", () => {
    // 01:00 in Kigali (UTC+2) to 02:40 in Nairobi (UTC+3) is 40 minutes in the air.
    expect(legMinutes(leg("KGL", "NBO", "2026-12-20T01:00:00", "2026-12-20T02:40:00", { fromZone: "Africa/Kigali", toZone: "Africa/Nairobi" }))).toBe(40);
    expect(legMinutes(leg("KGL", "NBO", "2026-12-20T01:00:00", "2026-12-20T02:40:00"))).toBeUndefined();
  });

  it("warns about airport changes, overnight and long connections", () => {
    const first = leg("KGL", "LHR", "2026-12-20T20:00:00", "2026-12-21T06:00:00");
    expect(connectionWarnings(first, leg("LGW", "YYZ", "2026-12-21T13:30:00", "2026-12-21T16:00:00", { connectionMinutes: 450 })))
      .toEqual(["Change airports, from LHR to LGW", "Long wait"]);
    expect(connectionWarnings(leg("KGL", "ADD", "2026-12-20T20:00:00", "2026-12-20T23:00:00"), leg("ADD", "NBO", "2026-12-21T01:00:00", "2026-12-21T03:00:00", { connectionMinutes: 120 })))
      .toEqual(["Overnight connection"]);
  });
});
