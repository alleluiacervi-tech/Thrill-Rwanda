/**
 * What our own fare checks say about one route from Kigali, and the words a
 * route page may use to say it (brief §6.2 Route, §9.1).
 *
 * Pure functions over stored observations. Each observation is the cheapest
 * offer the daily check found for one departure date. Nothing here fetches a
 * fare, and nothing is filled in: a figure the observations do not hold is
 * left out, and the sentence that needed it is dropped with it.
 */
import type { Destination } from "@/lib/flight-destinations";
import { arrivalAirports } from "@/lib/flight-destinations";
import { countryName } from "@/lib/flight-geography";
import { fareStopsLabel } from "@/lib/fare-stops";
import type { RouteObservation } from "@/lib/route-quality";

const DAY = 86_400_000;
/** Fares a travel month needs before it can be called the cheapest or dearest. */
export const MIN_MONTH_FARES = 3;

export type PricedObservation = RouteObservation & {
  /** What a traveller would pay in francs, as the fares board prices it; null when it cannot be stated in RWF. */
  rwf: number | null;
};

type Span = { min: number; max: number; median: number };

/** `direct` counts the checks on one flight number (stored stops of 0): see src/lib/fare-stops.ts. */
export type AirlineSummary = { name: string; checks: number; direct: number; lowestRwf: number | null };
export type MonthSummary = { month: string; checks: number; lowestRwf: number; medianRwf: number };

export type RouteStats = {
  checks: number;
  firstChecked: Date | null;
  lastChecked: Date | null;
  airlines: AirlineSummary[];
  /** Checks whose cheapest fare was on one flight number. Not a count of nonstop flights: the sources do not record landings. */
  directCount: number;
  /**
   * Of the cheapest fares we kept. yes: every one direct; no: none; mixed; null when nothing is stored.
   * "no" says nothing about the route: only the cheapest fare per date is kept.
   */
  direct: "yes" | "no" | "mixed" | null;
  directAirlines: string[];
  /** Departure to arrival on one flight number, any stop on the way included. */
  durationDirect: Span | null;
  durationConnecting: Span | null;
  /** The cheapest fare found in the last 30 days, in francs. */
  lowest30: PricedObservation | null;
  median30: number | null;
  /** Francs, over every priced observation in the window. */
  range: { min: number; max: number } | null;
  /** By month of departure, francs only. */
  byMonth: MonthSummary[];
  /** Median of the last 30 days against the 30 before, when both have 3 or more priced checks. */
  trend: { change: number; previousMedian: number; currentMedian: number } | null;
  /** The airline that was the cheapest option most often. */
  cheapestMost: { airline: string; times: number; of: number } | null;
  pricedChecks: number;
};

export function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

function span(values: number[]): Span | null {
  if (!values.length) return null;
  return { min: Math.min(...values), max: Math.max(...values), median: median(values)! };
}

const monthKey = (date: Date) => date.toISOString().slice(0, 7);

export function routeStats(observations: PricedObservation[], now: Date): RouteStats {
  const rows = [...observations].sort((a, b) => a.checkedAt.getTime() - b.checkedAt.getTime());
  const priced = rows.filter((row): row is PricedObservation & { rwf: number } => row.rwf !== null && row.rwf > 0);
  const recent = priced.filter((row) => now.getTime() - row.checkedAt.getTime() <= 30 * DAY);
  const before = priced.filter((row) => {
    const age = now.getTime() - row.checkedAt.getTime();
    return age > 30 * DAY && age <= 60 * DAY;
  });

  const airlineMap = new Map<string, AirlineSummary>();
  for (const row of rows) {
    const name = row.airline.trim();
    if (!name) continue;
    const entry = airlineMap.get(name) ?? { name, checks: 0, direct: 0, lowestRwf: null };
    entry.checks += 1;
    if (row.stops === 0) entry.direct += 1;
    if (row.rwf !== null && row.rwf > 0) entry.lowestRwf = entry.lowestRwf === null ? row.rwf : Math.min(entry.lowestRwf, row.rwf);
    airlineMap.set(name, entry);
  }
  const airlines = [...airlineMap.values()].sort((a, b) => b.checks - a.checks || a.name.localeCompare(b.name));

  const directCount = rows.filter((row) => row.stops === 0).length;
  const direct = rows.length === 0 ? null : directCount === rows.length ? "yes" : directCount === 0 ? "no" : "mixed";
  const minutes = (list: RouteObservation[]) => list.flatMap((row) => (row.durationMinutes && row.durationMinutes > 0 ? [row.durationMinutes] : []));

  const months = new Map<string, number[]>();
  for (const row of priced) {
    const key = monthKey(row.departureDate);
    months.set(key, [...(months.get(key) ?? []), row.rwf]);
  }
  const byMonth = [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, values]) => ({ month, checks: values.length, lowestRwf: Math.min(...values), medianRwf: median(values)! }));

  const lowest30 = recent.reduce<(typeof recent)[number] | null>((best, row) => (!best || row.rwf < best.rwf ? row : best), null);
  const currentMedian = median(recent.map((row) => row.rwf));
  const previousMedian = median(before.map((row) => row.rwf));
  const trend =
    recent.length >= 3 && before.length >= 3 && currentMedian !== null && previousMedian
      ? { change: (currentMedian - previousMedian) / previousMedian, previousMedian, currentMedian }
      : null;

  const counts = new Map<string, number>();
  for (const row of rows) if (row.airline.trim()) counts.set(row.airline.trim(), (counts.get(row.airline.trim()) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];

  return {
    checks: rows.length,
    firstChecked: rows[0]?.checkedAt ?? null,
    lastChecked: rows.at(-1)?.checkedAt ?? null,
    airlines,
    directCount,
    direct,
    directAirlines: airlines.filter((a) => a.direct > 0).map((a) => a.name),
    durationDirect: span(minutes(rows.filter((row) => row.stops === 0))),
    durationConnecting: span(minutes(rows.filter((row) => row.stops !== 0))),
    lowest30,
    median30: currentMedian,
    range: priced.length ? { min: Math.min(...priced.map((r) => r.rwf)), max: Math.max(...priced.map((r) => r.rwf)) } : null,
    byMonth,
    trend,
    cheapestMost: top ? { airline: top[0], times: top[1], of: rows.length } : null,
    pricedChecks: priced.length,
  };
}

/* ---------------------------------------------------------------- wording */

const rwfFormat = new Intl.NumberFormat("en-GB");
export const rwf = (value: number) => `RWF ${rwfFormat.format(value)}`;
export const dayLabel = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Kigali" });
export const monthLabel = (month: string) =>
  new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export function durationLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

const stopsLabel = (stops: number) => (stops < 0 ? "with a connection" : fareStopsLabel(stops));

function list(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const SMALL = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const count = (n: number) => SMALL[n] ?? String(n);
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export type RouteCopy = {
  /** 40–60 words, answer first, dated. */
  summary: string;
  paragraphs: string[];
};

/**
 * The route-specific words on a route page. Each sentence is built from
 * this route's own observations, so two routes only read alike when their
 * data does.
 */
export function routeCopy(place: Destination, stats: RouteStats): RouteCopy {
  const city = place.city;
  const summaryParts: string[] = [];
  if (stats.lowest30) {
    const low = stats.lowest30;
    summaryParts.push(
      `The lowest one-way economy fare our daily check found from Kigali to ${city} in the last 30 days was ${rwf(low.rwf!)}, on ${low.airline.trim() || "an airline we did not record"} (${stopsLabel(low.stops)}), checked ${dayLabel(low.checkedAt)}.`,
    );
  } else if (stats.lastChecked) {
    summaryParts.push(
      `Our daily fare check has looked at flights from Kigali to ${city} ${times(stats.checks)} in the last 60 days, most recently on ${dayLabel(stats.lastChecked)}.`,
    );
  }
  // A stored 0 stops is one flight number, which can still land on the way: "direct", never "nonstop".
  if (stats.directAirlines.length) {
    summaryParts.push(
      `${list(stats.directAirlines)} came up with ${stats.directAirlines.length === 1 ? "a direct flight" : "direct flights"}, on one flight number.`,
    );
  } else if (stats.checks) {
    // Only the cheapest fare per date is kept, so this is about those fares, not about the route.
    summaryParts.push(`The cheapest fare to ${city} on each date we checked had at least one stop.`);
  }
  if (stats.durationDirect) {
    summaryParts.push(`Direct, the journey took about ${durationLabel(stats.durationDirect.median)}, any stop on the way included.`);
  } else if (stats.durationConnecting) {
    summaryParts.push(`The quickest itinerary we saw took ${durationLabel(stats.durationConnecting.min)}.`);
  }
  summaryParts.push("Prices are in Rwandan francs and confirmed before you pay.");

  const paragraphs: string[] = [];

  // Fare pattern: the range, then the months, then the direction.
  const pattern: string[] = [];
  if (stats.range && stats.firstChecked && stats.lastChecked) {
    pattern.push(
      `Between ${dayLabel(stats.firstChecked)} and ${dayLabel(stats.lastChecked)} we ran ${stats.checks} checks on this route; the cheapest fare for each departure date we looked at ran from ${rwf(stats.range.min)} to ${rwf(stats.range.max)}.`,
    );
  }
  if (stats.byMonth.length >= 2) {
    // Cheapest and dearest only between months with enough fares to mean something.
    const solid = [...stats.byMonth].filter((m) => m.checks >= MIN_MONTH_FARES).sort((a, b) => a.medianRwf - b.medianRwf);
    if (solid.length >= 2 && solid[0]!.medianRwf !== solid.at(-1)!.medianRwf) {
      const cheap = solid[0]!;
      const dear = solid.at(-1)!;
      pattern.push(
        `Travelling in ${monthLabel(cheap.month)} came out cheapest, with a median of ${rwf(cheap.medianRwf)} over ${cheap.checks} fares; ${monthLabel(dear.month)} was dearest at ${rwf(dear.medianRwf)}.`,
      );
    }
    pattern.push(
      `Month by month: ${stats.byMonth.map((m) => `${monthLabel(m.month)} from ${rwf(m.lowestRwf)}`).join("; ")}.`,
    );
  } else if (stats.byMonth.length === 1) {
    const only = stats.byMonth[0]!;
    pattern.push(`All the fares we priced were for ${monthLabel(only.month)} departures, from ${rwf(only.lowestRwf)} with a median of ${rwf(only.medianRwf)}.`);
  }
  if (stats.trend && Math.abs(stats.trend.change) >= 0.02) {
    const pct = Math.round(Math.abs(stats.trend.change) * 100);
    pattern.push(
      `The median of the last 30 days, ${rwf(stats.trend.currentMedian)}, is ${pct}% ${stats.trend.change > 0 ? "higher" : "lower"} than the ${rwf(stats.trend.previousMedian)} of the 30 days before.`,
    );
  } else if (stats.trend) {
    pattern.push(`Prices have held steady: the 30-day median, ${rwf(stats.trend.currentMedian)}, is within 2% of the month before.`);
  }
  if (pattern.length) paragraphs.push(pattern.join(" "));

  // Airlines.
  if (stats.airlines.length) {
    const names = stats.airlines.map((a) => {
      const directNote = a.direct === a.checks ? ", always direct" : a.direct > 0 ? `, ${a.direct} of them direct` : "";
      const low = a.lowestRwf !== null ? `, from ${rwf(a.lowestRwf)}` : "";
      return `${a.name} (${times(a.checks)}${directNote}${low})`;
    });
    const lead = stats.cheapestMost && stats.airlines.length > 1
      ? ` ${stats.cheapestMost.airline} was the cheapest option on ${stats.cheapestMost.times} of ${stats.cheapestMost.of} checks.`
      : "";
    paragraphs.push(
      `${capital(count(stats.airlines.length))} ${stats.airlines.length === 1 ? "airline" : "airlines"} came up as the cheapest way to ${city}: ${list(names)}.${lead}`,
    );
  }

  // Stops and journey time, as far as the stored checks can say.
  const timing: string[] = [];
  if (stats.checks) {
    timing.push(
      stats.direct === "yes"
        ? `All ${stats.checks} of the cheapest fares we found were direct, on one flight number.`
        : stats.direct === "no"
          ? `None of the ${stats.checks} cheapest fares we found was direct: each had at least one stop. We keep only the cheapest fare for each date, so this does not show whether an airline flies direct to ${city}.`
          : `${stats.directCount} of the ${stats.checks} cheapest fares were direct, on one flight number; the rest connect on the way.`,
    );
  }
  if (stats.directCount) {
    timing.push(`A direct flight to ${city} keeps one flight number but can still land on the way; our fare data does not record whether it does.`);
  }
  if (stats.durationDirect) {
    timing.push(
      stats.durationDirect.min === stats.durationDirect.max
        ? `The direct journeys we recorded took ${durationLabel(stats.durationDirect.min)} from departure to arrival.`
        : `Direct journeys we recorded took ${durationLabel(stats.durationDirect.min)} to ${durationLabel(stats.durationDirect.max)} from departure to arrival.`,
    );
  }
  if (stats.durationConnecting) {
    timing.push(
      stats.durationConnecting.min === stats.durationConnecting.max
        ? `The connecting itinerary we recorded took ${durationLabel(stats.durationConnecting.min)} from departure to arrival.`
        : `Connecting itineraries took ${durationLabel(stats.durationConnecting.min)} to ${durationLabel(stats.durationConnecting.max)}, depending on the layover.`,
    );
  }
  if (timing.length) paragraphs.push(timing.join(" "));

  const airport = arrivalAirports[place.code];
  paragraphs.push(
    `Flights to ${city} land at ${airport ? `${airport} (${place.code})` : `${place.code}`}, ${countryName(place.country)}. From Kigali they leave Kigali International Airport (KGL) in Kanombe.`,
  );

  return { summary: summaryParts.join(" "), paragraphs };
}

export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Five-word shingles, lowercased, numbers kept: the unit the sibling-similarity check compares. */
export function shingles(text: string, size = 5) {
  const words = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  const set = new Set<string>();
  for (let i = 0; i + size <= words.length; i++) set.add(words.slice(i, i + size).join(" "));
  return set;
}

/** Jaccard similarity of two texts' shingles, 0 to 1. */
export function similarity(a: string, b: string) {
  const sa = shingles(a);
  const sb = shingles(b);
  if (!sa.size || !sb.size) return 0;
  let shared = 0;
  for (const s of sa) if (sb.has(s)) shared += 1;
  return shared / (sa.size + sb.size - shared);
}
