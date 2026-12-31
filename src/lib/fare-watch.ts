/**
 * The daily fare check behind the public fares board.
 *
 * Fares the desk types in (source "manual") are not fetched; they are shown
 * alongside whichever source is chosen (src/lib/fare-board.ts).
 *
 * Once a day it asks the source chosen in Admin → Fares for one-way economy
 * fares for one adult from Kigali to the destinations below, and stores the
 * cheapest found for each.
 *
 * - Duffel: a live search for one date per destination, rotating 2 to 9 weeks
 *   ahead, so a dozen searches a day build a picture of every route over a week.
 *   Only with a LIVE token: sandbox offers are invented and never shown.
 * - FX-Port: a live search for one date per destination, like Duffel, on the
 *   supplier we sell through, so a board fare opens a search the traveller can
 *   book. Stored at FX-Port's agency cost; the board adds our margin.
 * - Travelpayouts: Aviasales' cached prices from recent searches, for the
 *   month of that date; cheapest one found.
 * - Skyscanner: cached prices for the month of that same date; the cheapest
 *   quote Skyscanner found in the last 4 days, stored with the time it found it.
 */
import { db } from "@/lib/db";
import { duffel } from "@/lib/duffel/client";
import { durationText, toMinor } from "@/lib/duffel/mapping";
import { durationMinutes as minutesFromText } from "@/lib/flight-itinerary";
import type { DuffelOffer, DuffelOfferRequest } from "@/lib/duffel/types";
import { isFareSource, sourceReadiness, type FareSource } from "@/lib/fare-sources";
import { allDestinations, KIGALI, routePath } from "@/lib/flight-destinations";
import { indicativeCheapest, skyscannerConfig } from "@/lib/skyscanner";
import { cachedCheapest, popularDestinations, travelpayoutsConfig } from "@/lib/travelpayouts";

/** Where the daily popular-destinations list is kept (src/lib/fare-board.ts reads it). */
export const POPULAR_KEY = `popular:${KIGALI.code}`;

/** Every route with a page (brief §6.3: all 22 routes from Kigali), one search each per day. */
export const WATCHED: readonly string[] = allDestinations.map((place) => place.code);
const OFFSETS_DAYS = [14, 21, 30, 45, 63];
const KEEP_DAYS = 120;
const CONCURRENCY = 3;

/** The source the admin chose. Off if unset or unreadable. */
export async function getFareSource(): Promise<FareSource> {
  try {
    const row = await db.siteSettings.findUnique({ where: { id: 1 }, select: { fareSource: true } });
    return isFareSource(row?.fareSource) ? row.fareSource : "off";
  } catch {
    return "off";
  }
}

/** The date each destination is checked for today: spread over the offsets, moving on each day. */
export function plannedSearches(today: Date) {
  const day = Math.floor(today.getTime() / 86_400_000);
  return WATCHED.map((destination, i) => {
    const offset = OFFSETS_DAYS[(day + i) % OFFSETS_DAYS.length];
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offset));
    return { destination, departureDate: date.toISOString().slice(0, 10) };
  });
}

/** The cheapest real offer: never a sandbox one, nor Duffel's test airline (ZZ). One currency throughout. */
export function cheapestOffer(offers: DuffelOffer[]): DuffelOffer | null {
  let best: DuffelOffer | null = null;
  for (const offer of offers) {
    if (offer.live_mode === false || offer.owner?.iata_code === "ZZ") continue;
    if (offer.total_currency !== (best?.total_currency ?? offer.total_currency)) continue;
    if (!best || Number(offer.total_amount) < Number(best.total_amount)) best = offer;
  }
  return best;
}

type Found = {
  departureDate: string;
  currency: string;
  totalMinor: number;
  airline: string;
  stops: number;
  checkedAt: Date;
  /** Set only from a duration the source sent. Never guessed. */
  durationMinutes: number | null;
};

/** Minutes from an ISO 8601 slice duration (Duffel). Null when the source omitted it or it does not parse. */
export function sliceDurationMinutes(iso: string | null | undefined): number | null {
  const text = durationText(iso);
  if (!text) return null;
  const minutes = minutesFromText(text);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : null;
}
type Search = (destination: string, departureDate: string) => Promise<Found | null>;

function duffelSearch(now: Date): Search {
  return async (destination, departureDate) => {
    const request = await duffel<DuffelOfferRequest>("/air/offer_requests", {
      method: "POST",
      query: { return_offers: true, supplier_timeout: 20_000 },
      body: {
        slices: [{ origin: KIGALI.code, destination, departure_date: departureDate }],
        passengers: [{ type: "adult" }],
        cabin_class: "economy",
        max_connections: 1,
      },
      timeoutMs: 40_000,
    });
    const offer = cheapestOffer(request.offers ?? []);
    if (!offer) return null;
    return {
      departureDate,
      currency: offer.total_currency,
      totalMinor: toMinor(offer.total_amount, offer.total_currency),
      airline: offer.owner?.name ?? "",
      stops: Math.max(0, (offer.slices?.[0]?.segments?.length ?? 1) - 1),
      durationMinutes: sliceDurationMinutes(offer.slices?.[0]?.duration),
      checkedAt: now,
    };
  };
}

function fxportSearch(now: Date): Search {
  return async (destination, departureDate) => {
    // Loaded here: the client is server-only, and the tests import this file.
    const [{ FxportProvider }, { fxportConfig }] = await Promise.all([import("@/lib/fxport/client"), import("@/lib/fxport/config")]);
    const config = fxportConfig();
    if (!config.ok || config.mode !== "live") throw new Error("FX-Port is not live");
    const fares = await new FxportProvider(config).search({
      from: KIGALI.code, to: destination, depart: departureDate, adults: 1, children: 0, infants: 0, cabin: "ECONOMY",
    });
    let best: (typeof fares)[number] | null = null;
    for (const fare of fares) {
      if (fare.currency !== (best?.currency ?? fare.currency)) continue;
      if (!best || fare.totalMinor < best.totalMinor) best = fare;
    }
    if (!best) return null;
    const minutes = best.slices[0]?.minutes;
    return {
      departureDate,
      currency: best.currency,
      totalMinor: best.totalMinor,
      airline: best.airline.name,
      stops: best.slices[0]?.stops ?? 0,
      durationMinutes: typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : null,
      checkedAt: now,
    };
  };
}

function skyscannerSearch(now: Date): Search {
  const config = skyscannerConfig();
  if (!config) throw new Error("Skyscanner is not configured");
  return async (destination, departureDate) => {
    const [year, month] = departureDate.split("-").map(Number);
    const fare = await indicativeCheapest(config, KIGALI.code, destination, { year, month }, now);
    if (!fare) return null;
    return {
      departureDate: fare.departureDate,
      currency: config.currency,
      totalMinor: toMinor(fare.amount.toFixed(2), config.currency),
      airline: fare.airline,
      stops: fare.stops,
      // Skyscanner indicative quotes say direct or not. They do not include a duration.
      durationMinutes: null,
      checkedAt: fare.foundAt,
    };
  };
}

function travelpayoutsSearch(now: Date): Search {
  const config = travelpayoutsConfig();
  if (!config) throw new Error("Travelpayouts is not configured");
  return async (destination, departureDate) => {
    // The cache only holds what travellers searched, so a quiet month can be
    // empty: try the next month before giving up on the route for today.
    const [year, month] = departureDate.split("-").map(Number);
    const next = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
    const fare =
      (await cachedCheapest(config, KIGALI.code, destination, departureDate.slice(0, 7), now)) ??
      (await cachedCheapest(config, KIGALI.code, destination, next, now));
    if (!fare) return null;
    return {
      departureDate: fare.departureDate,
      currency: config.currency,
      totalMinor: toMinor(fare.amount.toFixed(2), config.currency),
      airline: fare.airline,
      stops: fare.stops,
      // prices_for_dates has price, airline, date and transfers. It does not include a duration.
      durationMinutes: null,
      // The cache gives no time of its own; this is when we read it.
      checkedAt: now,
    };
  };
}

export type FareWatchResult = { source: FareSource; saved: number; searched: number; failed: number; skipped?: string };

/** Runs today's checks against the chosen source. Never throws for one route failing. */
export async function runFareWatch(now = new Date(), chosen?: FareSource): Promise<FareWatchResult> {
  const source = chosen ?? (await getFareSource());
  const ready = sourceReadiness(source);
  if (source === "off") return { source, saved: 0, searched: 0, failed: 0, skipped: "Fares are switched off in Admin → Fares." };
  if (source === "manual") return { source, saved: 0, searched: 0, failed: 0, skipped: "Fares come from the desk: add them in Admin → Flight fares." };
  if (!ready.ok) return { source, saved: 0, searched: 0, failed: 0, skipped: ready.reason };

  const search =
    source === "fxport" ? fxportSearch(now)
      : source === "duffel" ? duffelSearch(now)
        : source === "skyscanner" ? skyscannerSearch(now)
          : travelpayoutsSearch(now);
  const queue = plannedSearches(now);
  const result: FareWatchResult = { source, saved: 0, searched: queue.length, failed: 0 };
  const changed = new Set<string>();

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        const found = await search(next.destination, next.departureDate);
        if (!found) continue;
        const departureDate = new Date(`${found.departureDate}T00:00:00Z`);
        // Skyscanner can return the same cached quote on several days; store it once.
        const seen = await db.fareSnapshot.findFirst({
          where: { source, destination: next.destination, departureDate, totalMinor: found.totalMinor, checkedAt: found.checkedAt },
          select: { id: true },
        });
        if (seen) continue;
        await db.fareSnapshot.create({
          data: {
            origin: KIGALI.code,
            destination: next.destination,
            departureDate,
            currency: found.currency,
            totalMinor: found.totalMinor,
            airline: found.airline,
            stops: found.stops,
            durationMinutes: found.durationMinutes,
            source,
            checkedAt: found.checkedAt,
          },
        });
        result.saved++;
        changed.add(next.destination);
      } catch {
        // One route failing (no offers, a timeout) must not stop the others.
        result.failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (source === "travelpayouts") {
    // Where travellers search to fly from Kigali: the Trending tab's fallback.
    try {
      const config = travelpayoutsConfig();
      const codes = config ? await popularDestinations(config, KIGALI.code) : [];
      if (codes.length) {
        const data = { codes, fetchedAt: now.toISOString() };
        await db.fareInsight.upsert({ where: { key: POPULAR_KEY }, update: { data }, create: { key: POPULAR_KEY, data } });
      }
    } catch {
      // The fares above still count; yesterday's list stays.
    }
  }
  await db.fareSnapshot.deleteMany({ where: { checkedAt: { lt: new Date(now.getTime() - KEEP_DAYS * 86_400_000) } } });
  if (result.saved > 0) {
    // The pages whose figures just changed: each route checked, and the pages built from all of them.
    const { notifyIndexNow } = await import("@/lib/indexnow");
    const routes = allDestinations.filter((place) => changed.has(place.code)).map(routePath);
    await notifyIndexNow(["/flights", "/flights/cheap-flights-from-kigali", "/data/kigali-airfare-index", ...routes]);
  }
  return result;
}
