/**
 * Quality gate for a flight route page (brief §6.4 Route).
 *
 * A route page is index,follow and in the sitemap only when its own stored
 * fare observations support the whole page:
 *  - at least 5 observations in the last 60 days
 *  - an airline name on them
 *  - a stored flight duration
 *  - direct (one flight number) yes/no stated from the stored stops. The
 *    stops the sources store cannot tell a direct flight from a nonstop one
 *    (src/lib/fare-stops.ts), so the page never says "nonstop".
 *  - at least 150 words written from this route's data alone
 *  - under 60% similar (5-word shingles) to every sibling route page
 * A failing page is noindex,follow, out of the sitemap, and listed with its
 * reasons in the gate report (scripts/search-gate-report.ts).
 */
import type { Destination } from "@/lib/flight-destinations";
import { countWords, routeCopy, routeStats, similarity, type PricedObservation, type RouteCopy, type RouteStats } from "@/lib/route-insights";

export const ROUTE_OBSERVATION_DAYS = 60;
export const MIN_ROUTE_OBSERVATIONS = 5;
export const MIN_ROUTE_WORDS = 150;
export const MAX_SIBLING_SIMILARITY = 0.6;

export type RouteObservation = {
  airline: string;
  /** 0 is one flight number (direct; it may still land on the way). Above 0 is that many stops. -1 is a connection whose stop count was not stored. */
  stops: number;
  checkedAt: Date;
  departureDate: Date;
  currency: string;
  totalMinor: number;
  source: string;
  /** Minutes, only when the snapshot stored one. */
  durationMinutes: number | null;
};

export type RouteGate = {
  index: boolean;
  reasons: string[];
  words: number;
  /** Highest similarity to any sibling route page, 0 to 1. */
  similarity: number;
  /** The sibling it is most like, when compared. */
  closest: string | null;
};

export type AssessedRoute = { place: Destination; stats: RouteStats; copy: RouteCopy; gate: RouteGate };

const copyText = (copy: RouteCopy) => [copy.summary, ...copy.paragraphs].join(" ");

/** The checks that need only this route's own data. */
function ownReasons(stats: RouteStats, words: number) {
  const reasons: string[] = [];
  if (stats.checks < MIN_ROUTE_OBSERVATIONS) {
    reasons.push(`fewer than ${MIN_ROUTE_OBSERVATIONS} fare observations in the last ${ROUTE_OBSERVATION_DAYS} days (${stats.checks})`);
  }
  if (!stats.airlines.length) reasons.push("no airline name is stored on those observations");
  if (!stats.durationDirect && !stats.durationConnecting) reasons.push("no flight duration is stored for this route yet");
  if (stats.direct === null) reasons.push("direct yes/no cannot be stated from the stored stops");
  if (words < MIN_ROUTE_WORDS) reasons.push(`route-specific copy is ${words} words, under ${MIN_ROUTE_WORDS}`);
  return reasons;
}

/**
 * Every route at once, so each page can be compared with its siblings.
 * `observations` holds the last 60 days per destination code, priced in francs where possible.
 */
export function assessRoutes(places: Destination[], observations: Map<string, PricedObservation[]>, now: Date): Map<string, AssessedRoute> {
  const built = places.map((place) => {
    const stats = routeStats(observations.get(place.code) ?? [], now);
    const copy = routeCopy(place, stats);
    return { place, stats, copy, text: copyText(copy) };
  });
  const result = new Map<string, AssessedRoute>();
  for (const route of built) {
    const words = countWords(route.text);
    let worst = 0;
    let closest: string | null = null;
    for (const other of built) {
      if (other.place.code === route.place.code || other.stats.checks === 0) continue;
      const score = similarity(route.text, other.text);
      if (score > worst) {
        worst = score;
        closest = other.place.code;
      }
    }
    const reasons = ownReasons(route.stats, words);
    if (worst >= MAX_SIBLING_SIMILARITY) {
      reasons.push(`route copy is ${Math.round(worst * 100)}% similar to ${closest}, at or over ${MAX_SIBLING_SIMILARITY * 100}%`);
    }
    result.set(route.place.code, {
      place: route.place,
      stats: route.stats,
      copy: route.copy,
      gate: { index: reasons.length === 0, reasons, words, similarity: worst, closest },
    });
  }
  return result;
}
