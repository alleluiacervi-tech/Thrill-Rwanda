import "server-only";
import { cache } from "react";
import { currentPricing } from "@/lib/fare-board";
import { allDestinations } from "@/lib/flight-destinations";
import { fxportRetailPrice } from "@/lib/flight-shop";
import type { FlightPricing } from "@/lib/flight-shop-rules";
import { readRouteObservations } from "@/lib/route-observations";
import type { PricedObservation } from "@/lib/route-insights";
import { assessRoutes, type AssessedRoute, type RouteObservation } from "@/lib/route-quality";

/**
 * A fare in francs as the fares board would show it: the desk's own RWF
 * fares as entered, FX-Port fares at our retail price. Anything else cannot
 * be stated in francs and is left unpriced (it still counts as a check).
 */
export function priceInRwf(row: RouteObservation, pricing: FlightPricing | null): number | null {
  if (row.currency === "RWF") return row.totalMinor > 0 ? row.totalMinor : null;
  if (row.source === "fxport") return fxportRetailPrice(row, 1, pricing)?.totalRwf ?? null;
  return null;
}

export type RouteEngine =
  | { reachable: false }
  | { reachable: true; routes: Map<string, AssessedRoute>; now: Date };

/**
 * Every route from Kigali, assessed from the last 60 days of fare checks.
 * When the fare table cannot be read the answer is `reachable: false`, and
 * callers leave indexing as it was: a failed read is not zero observations.
 */
export const getRouteEngine = cache(async (): Promise<RouteEngine> => {
  const now = new Date();
  const read = await readRouteObservations();
  if (!read.reachable) return { reachable: false };
  const pricing = await currentPricing(now).catch(() => null);
  const priced = new Map<string, PricedObservation[]>();
  for (const [code, rows] of read.byDestination) {
    priced.set(code, rows.map((row) => ({ ...row, rwf: priceInRwf(row, pricing) })));
  }
  return { reachable: true, routes: assessRoutes(allDestinations, priced, now), now };
});
