/**
 * Quality gate for /flights/to/{iata}.
 *
 * A route is indexable only from fare observations already stored. This file
 * does not fetch fares and does not fill in an airline, a duration, or a price.
 * A missing duration is not a failure. Duration is stated, and required, only
 * when an observation for that route already has one stored.
 */

export const ROUTE_OBSERVATION_DAYS = 60;
export const MIN_ROUTE_OBSERVATIONS = 5;
export const MIN_ROUTE_WORDS = 150;

export type RouteObservation = {
  airline: string;
  /** 0 is nonstop. Above 0 is that many stops. -1 is a connection whose stop count was not stored. */
  stops: number;
  checkedAt: Date;
  departureDate: Date;
  currency: string;
  totalMinor: number;
  source: string;
  /** Minutes, only when the snapshot stored one. Null when the column has no value. */
  durationMinutes: number | null;
};

export type RouteGate = {
  index: boolean;
  reasons: string[];
  /** Prose built only from the observations passed in. */
  copy: string;
  words: number;
  observations: number;
};

const isoDay = (value: Date) => value.toISOString().slice(0, 10);

function stopsText(stops: number) {
  if (stops === 0) return "nonstop";
  if (stops < 0) return "a connection, stop count not stored";
  if (stops === 1) return "1 stop";
  return `${stops} stops`;
}

function airlineNames(observations: RouteObservation[]) {
  return [...new Set(observations.map((row) => row.airline.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

/** Words in the route-specific prose. Shared page chrome is not included. */
export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Sentences a route page may show. Every count, date, airline and stop figure
 * is taken from `observations`. An empty list states that the read found nothing.
 */
export function routeSpecificCopy(city: string, code: string, observations: RouteObservation[]) {
  const names = airlineNames(observations);
  const nonstop = observations.filter((row) => row.stops === 0).length;
  const durations = [...new Set(observations.flatMap((row) => (row.durationMinutes != null && row.durationMinutes > 0 ? [row.durationMinutes] : [])))];
  const lines = [
    `Stored observations for Kigali (KGL) to ${city} (${code}) in the last ${ROUTE_OBSERVATION_DAYS} days: ${observations.length}.`,
    names.length
      ? `Airlines named on those observations: ${names.join(", ")}.`
      : "Airlines named on those observations: none.",
    observations.length === 0
      ? "Nonstop: cannot be stated, because there is no observation."
      : nonstop === observations.length
        ? `Nonstop: yes. All ${observations.length} ${observations.length === 1 ? "observation is" : "observations are"} stored as nonstop.`
        : nonstop === 0
          ? `Nonstop: no. None of the ${observations.length} ${observations.length === 1 ? "observation is" : "observations are"} stored as nonstop.`
          : `Nonstop: mixed. ${nonstop} ${nonstop === 1 ? "observation is" : "observations are"} stored as nonstop and ${observations.length - nonstop} ${observations.length - nonstop === 1 ? "is" : "are"} not.`,
  ];
  if (durations.length) {
    lines.push(`Flight duration stored, in minutes, on these observations: ${durations.join(", ")}.`);
  }
  const checked = observations.map((row) => row.checkedAt.getTime()).sort((a, b) => a - b);
  if (checked.length) {
    lines.push(
      `Earliest check date among them: ${isoDay(new Date(checked[0]!))} UTC. Latest check date: ${isoDay(new Date(checked.at(-1)!))} UTC.`,
    );
  }
  for (const row of observations) {
    const airline = row.airline.trim() || "no airline name stored";
    const duration = row.durationMinutes != null && row.durationMinutes > 0 ? `, duration ${row.durationMinutes} minutes` : "";
    lines.push(
      `Checked ${isoDay(row.checkedAt)} UTC, departing ${isoDay(row.departureDate)}, ${airline}, ${stopsText(row.stops)}${duration}, source ${row.source}.`,
    );
  }
  return lines.join(" ");
}

/** Index only when every stored-fact requirement is met. Reasons are the failures, in a fixed order. */
export function assessStoredRoute(city: string, code: string, observations: RouteObservation[]): RouteGate {
  const copy = routeSpecificCopy(city, code, observations);
  const words = countWords(copy);
  const reasons: string[] = [];
  if (observations.length < MIN_ROUTE_OBSERVATIONS) {
    reasons.push(`fewer than ${MIN_ROUTE_OBSERVATIONS} observations in the last ${ROUTE_OBSERVATION_DAYS} days (${observations.length})`);
  }
  if (airlineNames(observations).length === 0) {
    reasons.push("no airline name is stored on those observations");
  }
  // Missing duration is not a failure. A duration that was stored has to appear in the copy.
  const storedDurations = observations.flatMap((row) => (row.durationMinutes != null && row.durationMinutes > 0 ? [row.durationMinutes] : []));
  if (storedDurations.some((minutes) => !copy.includes(`${minutes} minutes`))) {
    reasons.push("a stored flight duration is missing from the route copy");
  }
  if (observations.length === 0 || observations.some((row) => typeof row.stops !== "number" || !Number.isFinite(row.stops))) {
    reasons.push("nonstop yes/no cannot be stated from the stored stops");
  }
  if (words < MIN_ROUTE_WORDS) {
    reasons.push(`route-specific copy is ${words} words, under ${MIN_ROUTE_WORDS}`);
  }
  return { index: reasons.length === 0, reasons, copy, words, observations: observations.length };
}
