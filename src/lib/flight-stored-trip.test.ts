import { describe, expect, it } from "vitest";
import { storedTrip } from "./flight-stored-trip";

const seg = (airline: string, n: string, origin: string, destination: string, departLocal: string, arriveLocal: string) =>
  ({ airline, flightNumber: n, origin, destination, departLocal, arriveLocal, cabin: "ECONOMY" });

describe("storedTrip", () => {
  it("splits a return trip at the destination and measures the connection", () => {
    const { fare, returning } = storedTrip({
      label: "Kenya Airways Economy Light", baggage: "1 checked bag",
      segments: [
        seg("KQ", "411", "KGL", "NBO", "2026-12-10T08:00", "2026-12-10T10:30"),
        seg("KQ", "100", "NBO", "DXB", "2026-12-10T12:00", "2026-12-10T18:00"),
        seg("KQ", "101", "DXB", "NBO", "2026-12-20T09:00", "2026-12-20T13:00"),
        seg("KQ", "410", "NBO", "KGL", "2026-12-20T15:00", "2026-12-20T15:30"),
      ],
    }, { origin: "Kigali (KGL)", destination: "Dubai (DXB)", returnDate: "2026-12-20" });
    expect(returning).toBe(true);
    expect(fare.slices.map(s => `${s.from}-${s.to}:${s.stops}`)).toEqual(["KGL-DXB:1", "DXB-KGL:1"]);
    expect(fare.slices[0].segments[1].connectionMinutes).toBe(90);
    expect(fare.slices[0].segments[0].flight).toBe("KQ411");
  });

  it("keeps one direction when the legs do not line up", () => {
    const { fare, returning } = storedTrip({
      label: "", baggage: "",
      segments: [seg("WB", "464", "KGL", "EBB", "2026-12-10T08:00", "2026-12-10T09:00")],
    }, { origin: "Kigali (KGL)", destination: "Nairobi (NBO)" });
    expect(returning).toBe(false);
    expect(fare.slices).toHaveLength(1);
  });
});
