import positions from "@/data/flight-airport-positions.json";
import { airportCity, airportCountry } from "@/lib/flight-geography";

/**
 * Airports near another, for a search that comes back empty: Ottawa has no
 * online fares, Toronto does. Positions are OurAirports' (public domain),
 * airports with scheduled service only; size 2 is a major airport.
 */
type Position = [code: string, lat: number, lon: number, size: number];
const byCode = new Map((positions as Position[]).map((p) => [p[0], p]));

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export type NearbyAirport = { code: string; city: string; km: number };

/**
 * The closest airports to `code` within `maxKm`: in the same country first (no
 * border, no other visa), major ones next (a small regional field rarely has
 * the long-haul fares a traveller is missing), then by distance. Never `code`
 * itself, nor `exclude`.
 */
export function nearbyAirports(code: string, { maxKm = 550, limit = 3, exclude = [] as string[], sameCountry = false, majorOnly = false } = {}): NearbyAirport[] {
  const home = byCode.get(code);
  if (!home) return [];
  const here = { lat: home[1], lon: home[2] };
  const country = airportCountry(code);
  return (positions as Position[])
    .filter((p) => p[0] !== code && !exclude.includes(p[0]))
    .map((p) => ({ p, km: distanceKm(here, { lat: p[1], lon: p[2] }) }))
    .filter(({ km }) => km <= maxKm)
    .map((x) => ({ ...x, same: Number(airportCountry(x.p[0]) === country) }))
    .filter((x) => (!sameCountry || x.same) && (!majorOnly || x.p[3] === 2))
    .sort((a, b) => b.same - a.same || b.p[3] - a.p[3] || a.km - b.km)
    .slice(0, limit)
    .map(({ p, km }) => ({ code: p[0], city: airportCity(p[0]) ?? p[0], km: Math.round(km / 10) * 10 }));
}
