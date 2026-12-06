import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { KIGALI } from "@/lib/flight-destinations";
import { ROUTE_OBSERVATION_DAYS, type RouteObservation } from "@/lib/route-quality";

export type RouteObservationRead =
  | { reachable: false }
  | { reachable: true; byDestination: Map<string, RouteObservation[]> };

/**
 * Fare snapshots already stored for Kigali, last 60 days.
 * A connection failure is `reachable: false`. Callers must leave indexing
 * unchanged in that case. An empty map is a real zero, not a guess.
 * duration_minutes is null when that source did not send one. A null is not a failed gate.
 */
export const readRouteObservations = cache(async (): Promise<RouteObservationRead> => {
  const since = new Date(Date.now() - ROUTE_OBSERVATION_DAYS * 86_400_000);
  try {
    const rows = await db.fareSnapshot.findMany({
      where: { origin: KIGALI.code, checkedAt: { gte: since } },
      select: {
        destination: true,
        airline: true,
        stops: true,
        checkedAt: true,
        departureDate: true,
        currency: true,
        totalMinor: true,
        source: true,
        durationMinutes: true,
      },
      orderBy: [{ destination: "asc" }, { checkedAt: "asc" }],
    });
    const byDestination = new Map<string, RouteObservation[]>();
    for (const row of rows) {
      const list = byDestination.get(row.destination) ?? [];
      list.push({
        airline: row.airline,
        stops: row.stops,
        checkedAt: row.checkedAt,
        departureDate: row.departureDate,
        currency: row.currency,
        totalMinor: row.totalMinor,
        source: row.source,
        durationMinutes: row.durationMinutes != null && row.durationMinutes > 0 ? row.durationMinutes : null,
      });
      byDestination.set(row.destination, list);
    }
    return { reachable: true, byDestination };
  } catch {
    return { reachable: false };
  }
});
