/**
 * The Kigali Airfare Index and the cheap-flights hub (brief §6.3, §11.4):
 * monthly lows and medians per route, from our own daily fare checks only.
 * Pure functions over the assessed routes (src/lib/route-engine.ts).
 */
import type { AssessedRoute } from "@/lib/route-quality";
import { routePath } from "@/lib/flight-destinations";

/** Routes needed before either page is worth indexing. */
export const MIN_INDEX_ROUTES = 5;
/** Priced checks a route needs to appear in the index. */
export const MIN_ROUTE_PRICED_CHECKS = 5;

export type DealRow = {
  route: AssessedRoute;
  lowest: number;
  airline: string;
  stops: number;
  checkedAt: Date;
  median: number | null;
};

/** The lowest fare per route in the last 30 days, cheapest first. Routes without a franc price are left out. */
export function dealRows(routes: Map<string, AssessedRoute>): DealRow[] {
  return [...routes.values()]
    .flatMap((route) => {
      const low = route.stats.lowest30;
      if (!low?.rwf) return [];
      return [{ route, lowest: low.rwf, airline: low.airline, stops: low.stops, checkedAt: low.checkedAt, median: route.stats.median30 }];
    })
    .sort((a, b) => a.lowest - b.lowest);
}

export function dealsHubGate(routes: Map<string, AssessedRoute>) {
  const rows = dealRows(routes);
  const reasons = rows.length >= MIN_INDEX_ROUTES ? [] : [`${rows.length} routes have a franc fare from the last 30 days, under ${MIN_INDEX_ROUTES}`];
  return { index: reasons.length === 0, reasons };
}

/** Routes with enough priced checks to publish monthly figures for. */
export const indexRoutes = (routes: Map<string, AssessedRoute>) =>
  [...routes.values()].filter((route) => route.stats.pricedChecks >= MIN_ROUTE_PRICED_CHECKS && route.stats.byMonth.length > 0);

export function airfareIndexGate(routes: Map<string, AssessedRoute>) {
  const count = indexRoutes(routes).length;
  const reasons = count >= MIN_INDEX_ROUTES ? [] : [`${count} routes have ${MIN_ROUTE_PRICED_CHECKS} or more franc-priced checks, under ${MIN_INDEX_ROUTES}`];
  return { index: reasons.length === 0, reasons };
}

const csvCell = (value: string | number) => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** The index as CSV: one row per route and month of travel. */
export function airfareIndexCsv(routes: Map<string, AssessedRoute>, siteUrl: string) {
  const header = ["origin", "destination", "city", "travel_month", "lowest_rwf", "median_rwf", "fares_checked", "last_checked", "page"];
  const rows = indexRoutes(routes).flatMap((route) =>
    route.stats.byMonth.map((month) => [
      "KGL",
      route.place.code,
      route.place.city,
      month.month,
      month.lowestRwf,
      month.medianRwf,
      month.checks,
      route.stats.lastChecked?.toISOString().slice(0, 10) ?? "",
      new URL(routePath(route.place), siteUrl).toString(),
    ]),
  );
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

/** The months the index covers, earliest and latest, YYYY-MM. */
export function indexCoverage(routes: Map<string, AssessedRoute>) {
  const months = indexRoutes(routes).flatMap((route) => route.stats.byMonth.map((m) => m.month)).sort();
  return months.length ? { from: months[0]!, to: months.at(-1)! } : null;
}
