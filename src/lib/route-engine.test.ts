import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The engine reads the database; these tests cover only how one stored fare is priced.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/data/flight-airports.json", () => ({ default: [] }));
import { fxportRetailPrice, retailFlightPrice, type ShopConfig } from "./flight-shop";
import type { FlightPricing } from "./flight-shop-rules";
import { priceInRwf } from "./route-engine";
import { routeStats } from "./route-insights";
import type { RouteObservation } from "./route-quality";

const now = new Date("2026-12-10T06:00:00Z");
const row = (extra: Partial<RouteObservation>): RouteObservation => ({
  airline: "RwandAir",
  stops: 0,
  checkedAt: new Date("2026-12-09T04:15:00Z"),
  departureDate: new Date("2027-01-08T00:00:00Z"),
  currency: "RWF",
  totalMinor: 234_041,
  source: "fxport",
  durationMinutes: 65,
  ...extra,
});
const pricing: FlightPricing = { usdRwf: 1_460, rateSetAt: new Date("2026-12-10T05:00:00Z"), bufferPercent: 2, feeRwf: 10_000 };
// What the checkout prices with when FX-Port is the supplier (src/lib/flight-checkout.ts calls retailFlightPrice).
const fxportShop = { provider: "fxport", value: { ok: true, key: "fxp_live_x", mode: "live" } } as ShopConfig;

describe("the franc price of a stored fare", () => {
  beforeEach(() => {
    vi.stubEnv("FLIGHT_COMMISSION_TYPE", "percentage");
    vi.stubEnv("FLIGHT_COMMISSION_PERCENT", "5");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("adds our fee to an FX-Port fare stored in francs, as the fares board and the checkout do", () => {
    // Kigali to Entebbe on 10 Dec 2026: the route page said RWF 234,041 while the board said RWF 245,800.
    const stored = row({});
    expect(priceInRwf(stored, null)).toBe(245_800);
    expect(priceInRwf(stored, null)).toBe(fxportRetailPrice(stored, 1, null)!.totalRwf);
    expect(priceInRwf(stored, null)).toBe(retailFlightPrice(fxportShop, stored, 1, null)!.totalRwf);
    // Kigali to Bujumbura: RWF 421,909 on the route page, RWF 443,100 on the board.
    expect(priceInRwf(row({ totalMinor: 421_909 }), pricing)).toBe(443_100);
  });

  it("never shows an FX-Port fare at our cost", () => {
    for (const totalMinor of [234_041, 356_333, 517_759, 854_227]) {
      const price = priceInRwf(row({ totalMinor }), null)!;
      expect(price).toBeGreaterThan(totalMinor);
      expect(price % 100).toBe(0);
    }
  });

  it("follows the fee the checkout is set to charge", () => {
    vi.stubEnv("FLIGHT_COMMISSION_TYPE", "fixed");
    vi.stubEnv("FLIGHT_COMMISSION_FIXED_AMOUNT", "12000");
    const stored = row({});
    expect(priceInRwf(stored, null)).toBe(246_100);
    expect(priceInRwf(stored, null)).toBe(retailFlightPrice(fxportShop, stored, 1, null)!.totalRwf);
  });

  it("prices an FX-Port fare in dollars the way the checkout does, and leaves it out while no rate is set", () => {
    const usd = row({ currency: "USD", totalMinor: 21_500 });
    expect(priceInRwf(usd, pricing)).toBe(retailFlightPrice(fxportShop, usd, 1, pricing)!.totalRwf);
    expect(priceInRwf(usd, null)).toBeNull();
  });

  it("shows a fare the desk typed in as entered", () => {
    expect(priceInRwf(row({ source: "manual", totalMinor: 250_000 }), pricing)).toBe(250_000);
    expect(priceInRwf(row({ source: "manual", currency: "USD", totalMinor: 21_500 }), pricing)).toBeNull();
  });

  it("gives no franc price to a fare from a source we do not sell through", () => {
    for (const source of ["travelpayouts", "skyscanner", "duffel"]) {
      expect(priceInRwf(row({ source }), pricing), source).toBeNull();
    }
  });

  it("carries the charged price into the route's lowest fare and monthly figures", () => {
    const rows = [234_041, 234_263, 234_364].map((totalMinor, i) => {
      const stored = row({ totalMinor, checkedAt: new Date(now.getTime() - (i + 1) * 86_400_000) });
      return { ...stored, rwf: priceInRwf(stored, null) };
    });
    const stats = routeStats(rows, now);
    expect(stats.lowest30?.rwf).toBe(245_800);
    expect(stats.byMonth).toEqual([{ month: "2027-01", checks: 3, lowestRwf: 245_800, medianRwf: 246_000 }]);
  });
});
