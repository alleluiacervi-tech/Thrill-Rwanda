import { airportCity } from "@/lib/flight-geography";
import { JOURNEY_LABELS, isJourneyKey } from "@/lib/journey-requests";

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const place = (value: string) => (/^[A-Z]{3}$/.test(value) ? airportCity(value) ?? value : value);

/** What a request is about, in the traveller's words, so nobody has to recognise it by its reference. */
export function requestTitle(service: string, details: unknown): string {
  const d = (details && typeof details === "object" ? details : {}) as Record<string, unknown>;
  const from = place(text(d.origin));
  const to = place(text(d.destination));
  if (service === "FLIGHT") return from && to ? `Flights from ${from} to ${to}` : "Flights";
  const subject = text(d.subject);
  if (subject) return subject;
  if (isJourneyKey(d.journey)) return to ? `${JOURNEY_LABELS[d.journey]}, ${to}` : JOURNEY_LABELS[d.journey];
  if (service === "TRIP") return to ? `Trip to ${to}` : "Trip in Rwanda";
  if (service === "STAY") return to ? `Stay in ${to}` : "Place to stay";
  if (service === "TRANSPORT") return "Transfer or car";
  if (service === "GROUP") return "Group trip";
  if (service === "EVENT") return "Event";
  return "Travel request";
}
