import type { FareCard, FlightLeg } from "@/lib/flight-provider";
import { fromZonedTime } from "@/lib/fxport/time";

/* Reading an itinerary for display: times, durations, carriers. Safe in the browser. */

type Slice = FareCard["slices"][number];

/** "7h 05m" → 425; Infinity when there is nothing to read. */
export const durationMinutes = (text: string) =>
  text ? Number(/(\d+)h/.exec(text)?.[1] ?? 0) * 60 + Number(/(\d+)m/.exec(text)?.[1] ?? 0) : Infinity;
export const sliceMinutes = (slice: Slice) => slice.minutes ?? durationMinutes(slice.duration);
export const fareMinutes = (fare: Pick<FareCard, "slices">) => fare.slices.reduce((n, l) => n + sliceMinutes(l), 0);
export const mostStops = (fare: Pick<FareCard, "slices">) => Math.max(...fare.slices.map(l => l.stops));

/** 425 → "7h 5m"; 60 → "1h". */
export const hoursText = (m: number) =>
  !Number.isFinite(m) ? "" : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`;

export const timeOf = (local: string) => local.slice(11, 16);
/** Hour of the day, 0 to 23, at the airport. */
export const hourOf = (local: string) => Number(local.slice(11, 13));
export const dayShort = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export const dayLong = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Whole calendar days between two airport-local times: 1 for an overnight arrival. */
export const daysLater = (from: string, to: string) =>
  Math.round((Date.parse(`${to.slice(0, 10)}T00:00:00Z`) - Date.parse(`${from.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

/** Minutes in the air for one flight, when both airports' time zones are known. */
export function legMinutes(leg: FlightLeg) {
  const ms = fromZonedTime(leg.arriveLocal, leg.toZone) - fromZonedTime(leg.departLocal, leg.fromZone);
  return Number.isFinite(ms) && ms > 0 ? Math.round(ms / 60_000) : undefined;
}

/** "WB0464" → "WB". */
export const carrierOf = (flight: string) => flight.slice(0, 2).toUpperCase();

export const stopsText = (stops: number) => (stops === 0 ? "Nonstop" : `${stops} stop${stops > 1 ? "s" : ""}`);
/** "7h 5m, 1 stop", or just "1 stop" when the journey time is not known. */
export const journeyText = (slice: Slice) => {
  const time = hoursText(sliceMinutes(slice));
  return time ? `${time}, ${stopsText(slice.stops).toLowerCase()}` : stopsText(slice.stops);
};

/** The same flights at the same times: one card, its fares (Saver, Classic, Flex) as options. */
export const itineraryKey = (fare: Pick<FareCard, "slices">) =>
  fare.slices.map(l => l.segments.map(seg => `${seg.flight}@${seg.departLocal}`).join("+")).join("|");

/** What a traveller should know about a connection before choosing it. */
export function connectionWarnings(previous: FlightLeg, next: FlightLeg) {
  const notes: string[] = [];
  if (previous.to !== next.from) notes.push(`Change airports, from ${previous.to} to ${next.from}`);
  if (previous.arriveLocal.slice(0, 10) < next.departLocal.slice(0, 10)) notes.push("Overnight connection");
  if ((next.connectionMinutes ?? 0) >= 6 * 60) notes.push("Long wait");
  return notes;
}

/** Outbound and Return, or Flight 1, 2, 3 on a multi-city trip. */
export const directionName = (i: number, count: number, returning: boolean) =>
  returning && count === 2 ? (i === 0 ? "Outbound" : "Return") : count > 1 ? `Flight ${i + 1}` : "Outbound";
