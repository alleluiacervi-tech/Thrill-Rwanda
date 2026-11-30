import type { FareCard, FlightLeg } from "./flight-provider";
import { airlines, isAirlineCode } from "./flight-airlines";
import { airportCity } from "./flight-geography";

/* A booked flight read back from what was saved at checkout, in the shape the trip summary and panel draw. */

type StoredSegment = {
  airline: string; flightNumber: string; origin: string; destination: string;
  departLocal: string; arriveLocal: string; cabin: string; terminal?: string;
};
type StoredDetails = {
  origin?: string; destination?: string; returnDate?: string;
  additionalLegs?: { destination?: string }[];
};

const codeOf = (label?: string) => /\(([A-Z]{3})\)\s*$/.exec(label ?? "")?.[1];

/** Minutes between two wall-clock times at the same airport, so no time zone is needed. */
const gap = (arrive: string, depart: string) => {
  const ms = Date.parse(`${depart}:00Z`) - Date.parse(`${arrive}:00Z`);
  return Number.isFinite(ms) && ms >= 0 ? Math.round(ms / 60_000) : undefined;
};

/**
 * Splits the saved flights into the trip's directions using where each leg
 * of the search was going; if they do not line up, it is one direction.
 */
export function storedTrip(option: { label: string; baggage: string; segments: StoredSegment[] }, details: StoredDetails) {
  const segments = [...option.segments];
  const returning = !!details.returnDate;
  const targets = [codeOf(details.destination), returning ? codeOf(details.origin) : undefined, ...(details.additionalLegs ?? []).map(l => codeOf(l.destination))]
    .filter((c): c is string => !!c);

  const groups: StoredSegment[][] = [[]];
  segments.forEach((seg, i) => {
    groups.at(-1)!.push(seg);
    const target = targets[groups.length - 1];
    if (seg.destination === target && i < segments.length - 1) groups.push([]);
  });
  const slices = (groups.length === targets.length ? groups : [segments]).filter(g => g.length);

  const first = segments[0];
  const code = first?.airline ?? "";
  // The saved label is "Airline Fare brand".
  const known = isAirlineCode(code) ? airlines[code] : undefined;
  const name = known ?? (option.label || code);
  const fareBrand = known && option.label.startsWith(known) ? option.label.slice(known.length).trim() : "";
  const fare: FareCard = {
    id: "booked",
    airline: { code, name, logo: null },
    fareBrand,
    baggage: option.baggage,
    slices: slices.map(group => ({
      from: group[0].origin,
      to: group.at(-1)!.destination,
      duration: "",
      stops: group.length - 1,
      segments: group.map((seg, i): FlightLeg => ({
        flight: `${seg.airline}${seg.flightNumber}`,
        from: seg.origin, to: seg.destination,
        departLocal: seg.departLocal, arriveLocal: seg.arriveLocal,
        terminal: seg.terminal || undefined,
        cabin: seg.cabin as FlightLeg["cabin"],
        connectionMinutes: i ? gap(group[i - 1].arriveLocal, seg.departLocal) : undefined,
      })),
    })),
  };
  const places = Object.fromEntries(segments.flatMap(s => [s.origin, s.destination]).map(c => [c, airportCity(c) ?? c]));
  return { fare, returning: returning && fare.slices.length === 2, places };
}
