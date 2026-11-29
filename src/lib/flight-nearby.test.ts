import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { nearbyAirports } from "./flight-nearby";
import { fxportRetailPrice } from "./flight-shop";

describe("nearby airports", () => {
  it("offers Montréal and Toronto for Ottawa, major airports first", () => {
    const near = nearbyAirports("YOW");
    expect(near.map((a) => a.code)).toEqual(expect.arrayContaining(["YUL", "YYZ"]));
    expect(near.find((a) => a.code === "YYZ")?.km).toBeGreaterThan(300);
    expect(near.find((a) => a.code === "YYZ")?.km).toBeLessThan(400);
    expect(near.every((a) => a.code !== "YOW")).toBe(true);
  });

  it("leaves out the other end of the trip and unknown codes", () => {
    expect(nearbyAirports("YOW", { exclude: ["YUL"] }).map((a) => a.code)).not.toContain("YUL");
    expect(nearbyAirports("ZZZ")).toEqual([]);
  });
});

describe("online flight price", () => {
  it("rounds the total up to 100 francs, the difference going to our fee", () => {
    vi.stubEnv("FLIGHT_COMMISSION_TYPE", "percentage");
    vi.stubEnv("FLIGHT_COMMISSION_PERCENT", "5");
    const price = fxportRetailPrice({ totalMinor: 550_685, currency: "RWF" }, 1, null)!;
    expect(price.totalRwf % 100).toBe(0);
    expect(price.totalRwf).toBe(578_300);
    expect(price.fareRwf + price.feeRwf).toBe(price.totalRwf);
    expect(price.feeRwf).toBeGreaterThanOrEqual(Math.ceil(550_685 * 0.05));
    vi.unstubAllEnvs();
  });
});

describe("departure alternatives", () => {
  it("never send a Kigali traveller across a border to fly", () => {
    expect(nearbyAirports("KGL", { sameCountry: true, majorOnly: true })).toEqual([]);
    expect(nearbyAirports("YOW", { limit: 2, sameCountry: true, majorOnly: true }).map((a) => a.code)).toEqual(["YUL", "YYZ"]);
  });
});
