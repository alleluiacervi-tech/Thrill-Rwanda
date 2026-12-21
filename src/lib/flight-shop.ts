import "server-only";
import { cache as requestCache } from "react";
import { unstable_cache } from "next/cache";
import { createHash } from "node:crypto";
import { DuffelError, duffel, logDuffelFailure } from "@/lib/duffel/client";
import { duffelAvailability, type DuffelConfig, type DuffelMode } from "@/lib/duffel/config";
import { summariseOffer, toMinor } from "@/lib/duffel/mapping";
import type { DuffelOffer, DuffelOfferRequest } from "@/lib/duffel/types";
import type { FlexibleFare, FlightFare } from "@/lib/flight-provider";
import { isFxportProductionApproved } from "@/lib/fxport/approval";
import { FxportError, FxportProvider } from "@/lib/fxport/client";
import { fxportCommission, fxportConfig, productionBookingEnabled, selectedFlightProvider, type FxportConfig } from "@/lib/fxport/config";
import { factorFor } from "@/lib/fxport/mapping";
import { nearbyAirports, type NearbyAirport } from "@/lib/flight-nearby";
import { rwfPrice } from "@/lib/flight-shop-rules";
import { db } from "@/lib/db";
import {
  offerRequestBody, pricingProblem, RATE_MAX_AGE_HOURS, SearchLimiter, searchQuery, type FlightPricing, type ShopSearch,
} from "@/lib/flight-shop-rules";

/**
 * Online flight shopping with Duffel: live search and re-pricing for
 * travellers on the public site. Booking itself goes through the same
 * enquiry, quote, payment and ticketing records the desk uses.
 */

export type ShopConfig = { provider: "duffel"; value: DuffelConfig } | { provider: "fxport"; value: FxportConfig };

export type ShopAvailability =
  | {
      open: true;
      mode: DuffelMode;
      config: ShopConfig;
      /** Null while no current exchange rate is set: fares then show in dollars and cannot be bought. */
      pricing: FlightPricing | null;
      /** Staff looking before the public can: what still stops a traveller from buying. */
      missing: string[];
      /** The desk member who owns online bookings. */
      ownerId: string | null;
    }
  | { open: false };

/** Whether a traveller can book and pay for a ticket on the site now, rather than ask for a written quote. */
export function soldOnline(shop: ShopAvailability) {
  return shop.open && (shop.config.provider === "fxport" || (!!shop.pricing && !!shop.ownerId));
}

/** The public answer to soldOnline: what a visitor who is not signed in gets. Never throws. */
export const flightsSoldOnline = requestCache(
  // Read on every public page (the header's wording), so shared across requests for a minute.
  unstable_cache(
    async () => {
      try {
        return soldOnline(await shopAvailability(null));
      } catch {
        return false;
      }
    },
    ["flights-sold-online"],
    { revalidate: 60 },
  ),
);

/**
 * Who may shop, and on what terms. Travellers need a live Duffel token, the
 * Admin switch on, a current exchange rate and a desk owner. Staff can always
 * look (sandbox included) and are told what is still missing.
 */
export async function shopAvailability(viewer: { role?: string | null; staffRole?: string | null } | null, now = new Date()): Promise<ShopAvailability> {
  const provider = selectedFlightProvider();
  const fx = provider === "fxport" ? fxportConfig() : null;
  const duffel = provider === "duffel" ? duffelAvailability() : null;
  const config: ShopConfig | null = fx?.ok ? { provider: "fxport", value: fx } : duffel?.ok ? { provider: "duffel", value: duffel.config } : null;
  if (!config) return { open: false };
  const staff = viewer?.role === "ADMIN" || !!viewer?.staffRole;
  const settings = await db.siteSettings.findUnique({
    where: { id: 1 },
    select: { flightOnline: true, flightUsdRwf: true, flightRateSetAt: true, flightFxBufferPercent: true, flightFeeRwf: true, flightOwnerId: true },
  });
  const problem = pricingProblem({ usdRwf: settings?.flightUsdRwf ?? null, rateSetAt: settings?.flightRateSetAt ?? null }, now);
  const pricing: FlightPricing | null =
    !problem && settings?.flightUsdRwf && settings.flightRateSetAt
      ? { usdRwf: settings.flightUsdRwf, rateSetAt: settings.flightRateSetAt, bufferPercent: settings.flightFxBufferPercent, feeRwf: settings.flightFeeRwf }
      : null;
  const fxApproved = config.provider === "fxport" && config.value.mode === "live" && productionBookingEnabled() && await isFxportProductionApproved();
  const missing = [
    config.value.mode === "sandbox" ? "Sandbox inventory is for staff testing." : "",
    config.provider === "fxport" && !fxApproved ? "Production booking disabled." : "",
    settings?.flightOnline ? "" : "Online booking is switched off in Admin → Flight fares.",
    problem === "no-rate" ? "No dollar to franc rate is set in Admin → Flight fares." : "",
    problem === "stale-rate" ? `The dollar to franc rate is older than ${RATE_MAX_AGE_HOURS} hours. Set today's in Admin → Flight fares.` : "",
    settings?.flightOwnerId ? "" : "No desk owner is chosen for online bookings in Admin → Flight fares.",
  ].filter(Boolean);
  if (missing.length && !staff) return { open: false };
  return { open: true, mode: config.value.mode, config, pricing, missing, ownerId: settings?.flightOwnerId ?? null };
}

export type ShopResults = {
  results: FlightFare[];
  /** How many fares Duffel returned before trimming. */
  total: number;
  searchedAt: string;
  nearby?: FlexibleFare[];
};

export class ShopError extends Error {}

const RESULTS_SHOWN = 30;
const CACHE_MS = 8 * 60_000;
const cache = new Map<string, { at: number; value: ShopResults }>();
/** 12 fresh searches per visitor in 10 minutes; repeats of a recent search are served from memory. */
const limiter = new SearchLimiter(12, 10 * 60_000);

export async function shopFlights(config: ShopConfig, search: ShopSearch, visitor: string): Promise<ShopResults> {
  const hit = cached(config, search);
  if (hit) return hit;
  if (!limiter.allow(visitor)) throw new ShopError("You have searched a lot in the last few minutes. Wait a little, then search again.");
  return supplierSearch(config, search);
}

const cacheKey = (config: ShopConfig, search: ShopSearch) => `${config.provider}:${config.value.mode}:${searchQuery(search)}`;
function cached(config: ShopConfig, search: ShopSearch) {
  const hit = cache.get(cacheKey(config, search));
  return hit && Date.now() - hit.at < CACHE_MS ? hit.value : null;
}

/** One search at the supplier, kept for a few minutes so a reload or a back button does not search again. */
async function supplierSearch(config: ShopConfig, search: ShopSearch): Promise<ShopResults> {
  let value: ShopResults;
  try {
    if (config.provider === "fxport") {
      // No flexible-date matrix: FX-Port offers it only on routes touching Algeria.
      // The results page's price strip searches the days around instead (dayPrices).
      const results = await new FxportProvider(config.value).search(search);
      value = { results: results.slice(0, 150), total: results.length, searchedAt: new Date().toISOString() };
    } else {
      const request = await duffel<DuffelOfferRequest>("/air/offer_requests", {
        method: "POST",
        body: offerRequestBody(search),
        query: { return_offers: true, supplier_timeout: 25_000 },
        timeoutMs: 40_000,
        config: config.value,
      });
      const offers = [...(request.offers ?? [])]
        // Only fares in a currency we can charge, and never sandbox fares on a live token or the reverse.
        .filter((o) => o.live_mode === undefined || o.live_mode === (config.value.mode === "live"))
        .sort((a, b) => toMinor(a.total_amount, a.total_currency) - toMinor(b.total_amount, b.total_currency));
      value = {
        results: offers.slice(0, RESULTS_SHOWN).map(summariseOffer),
        total: offers.length,
        searchedAt: new Date().toISOString(),
      };
    }
  } catch (error) {
    if (error instanceof FxportError) throw new ShopError(error.message);
    if (error instanceof DuffelError) {
      logDuffelFailure("public search", error);
      throw new ShopError(
        error.info.code === "rate_limit_exceeded"
          ? "Fare search is busy. Wait a minute and search again."
          : "We could not reach the airlines just now. Search again in a moment, or send the desk a request.",
      );
    }
    throw error;
  }
  cache.set(cacheKey(config, search), { at: Date.now(), value });
  if (cache.size > 300) {
    for (const [k, entry] of cache) if (Date.now() - entry.at >= CACHE_MS) cache.delete(k);
  }
  return value;
}

/** All price-strip searches together: well inside FX-Port's 300 flight searches a minute per key. */
const stripLimiter = new SearchLimiter(90, 60_000);
const STRIP_DAYS = [-3, -2, -1, 1, 2, 3];

export type DayPrice = { depart: string; return?: string; totalMinor: number | null; currency: string | null };

/**
 * The lowest fare for the same trip on the days around the chosen one, for the
 * results page's price strip. Three searches at a time, each cached like any
 * search; a day the strip's allowance cannot cover comes back without a price.
 */
export async function dayPrices(config: ShopConfig, search: ShopSearch, today: string, retailable: (fare: FlightFare) => boolean): Promise<DayPrice[]> {
  if (search.legs?.length) return [];
  const shift = (iso: string, days: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  const latest = shift(today, 360);
  const days = STRIP_DAYS.map((d) => ({ ...search, depart: shift(search.depart, d), return: search.return ? shift(search.return, d) : undefined, flexible: false }))
    .filter((d) => d.depart > today && (d.return ?? d.depart) <= latest);
  const out: DayPrice[] = days.map((d) => ({ depart: d.depart, return: d.return, totalMinor: null, currency: null }));
  let next = 0;
  async function worker() {
    for (let i = next++; i < days.length; i = next++) {
      try {
        const hit = cached(config, days[i]);
        if (!hit && !stripLimiter.allow("strip")) continue;
        const fares = (hit ?? (await supplierSearch(config, days[i]))).results.filter(retailable);
        const best = fares.reduce<FlightFare | null>((a, b) => (!a || b.totalMinor < a.totalMinor ? b : a), null);
        if (best) out[i] = { ...out[i], totalMinor: best.totalMinor, currency: best.currency };
      } catch {
        // That day stays without a price.
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return out;
}

export type Alternative = NearbyAirport & { side: "to" | "from"; search: ShopSearch; cheapest: FlightFare; count: number };

/**
 * When a route has no online fares: the same trip to (or from) the closest
 * major airports that do. Ottawa has none; Toronto, 350 km away, has many.
 * Searched side by side and cached, outside the visitor's search allowance:
 * the visitor asked for one search, not these.
 */
export async function nearbyAlternatives(config: ShopConfig, search: ShopSearch, retailable: (fare: FlightFare) => boolean): Promise<Alternative[]> {
  if (search.legs?.length) return [];
  const options: (NearbyAirport & { side: "to" | "from"; search: ShopSearch })[] = [
    ...nearbyAirports(search.to, { exclude: [search.from] }).map((place) => ({ ...place, side: "to" as const, search: { ...search, to: place.code, flexible: false } })),
    ...nearbyAirports(search.from, { limit: 2, exclude: [search.to], sameCountry: true, majorOnly: true }).map((place) => ({ ...place, side: "from" as const, search: { ...search, from: place.code, flexible: false } })),
  ];
  const found = await Promise.all(options.map(async (option): Promise<Alternative | null> => {
    try {
      const results = (cached(config, option.search) ?? (await supplierSearch(config, option.search))).results.filter(retailable);
      if (!results.length) return null;
      const cheapest = results.reduce((a, b) => (b.totalMinor < a.totalMinor ? b : a));
      return { ...option, cheapest, count: results.length };
    } catch {
      return null;
    }
  }));
  return found.filter((a): a is Alternative => a !== null).sort((a, b) => a.cheapest.totalMinor - b.cheapest.totalMinor);
}

export type PricedFare = FlightFare & Partial<Pick<import("@/lib/flight-provider").VerifiedFare, "requiresDocumentsReview" | "travelerPrices" | "ancillaryBags">> & {
  /** What the airline needs from each traveller. */
  documentsRequired: boolean;
  passengers: { id: string; type: string | null; age?: number | null }[];
  /** Whether Duffel can hold this fare while the traveller pays. */
  holdable: boolean;
  priceGuaranteedUntil: string | null;
  mode: DuffelMode;
};

/** The airline's current offer, or null when it has gone or expired. */
export async function fetchLiveOffer(config: DuffelConfig, offerId: string): Promise<DuffelOffer | null> {
  if (!/^off_[A-Za-z0-9]{10,40}$/.test(offerId)) return null;
  try {
    const offer = await duffel<DuffelOffer>(`/air/offers/${encodeURIComponent(offerId)}`, { query: { return_available_services: false }, config });
    if (new Date(offer.expires_at) <= new Date()) return null;
    if (offer.live_mode !== undefined && offer.live_mode !== (config.mode === "live")) return null;
    return offer;
  } catch (error) {
    if (error instanceof DuffelError) {
      if (error.info.status === 404 || error.info.code === "offer_no_longer_available" || error.info.code === "not_found") return null;
      logDuffelFailure("public price check", error);
      throw new ShopError("We could not confirm this fare with the airline just now. Try again in a moment.");
    }
    throw error;
  }
}

export function pricedFare(offer: DuffelOffer, mode: DuffelMode): PricedFare {
  return {
    ...summariseOffer(offer),
    documentsRequired: !!offer.passenger_identity_documents_required,
    passengers: offer.passengers.map((p) => ({ id: p.id, type: p.type ?? null, age: p.age ?? null })),
    holdable: offer.payment_requirements?.requires_instant_payment === false,
    priceGuaranteedUntil: offer.payment_requirements?.price_guarantee_expires_at ?? null,
    mode,
  };
}

/** The airline's current price for one fare: search prices are not guaranteed. Null when it has gone. */
export async function priceFare(config: ShopConfig, offerId: string): Promise<PricedFare | null> {
  if (config.provider === "fxport") {
    try {
      const fare = await new FxportProvider(config.value).verify(offerId);
      return fare ? { ...fare, documentsRequired: true, priceGuaranteedUntil: null, mode: config.value.mode } : null;
    } catch (error) {
      if (error instanceof FxportError) throw new ShopError(error.message);
      throw error;
    }
  }
  const offer = await fetchLiveOffer(config.value, offerId);
  return offer ? pricedFare(offer, config.value.mode) : null;
}

export function fareFingerprint(fare: FlightFare) {
  const legs = fare.slices.map(l => l.segments.map(s => [s.flight, s.from, s.to, s.departLocal, s.arriveLocal, s.cabin, s.operating]));
  return createHash("sha256").update(JSON.stringify([fare.id, fare.fareBrand, legs, fare.changeRule, fare.refundRule, fare.baggage])).digest("hex");
}

export function retailFlightPrice(config: ShopConfig, fare: Pick<FlightFare, "totalMinor" | "currency">, count: number, pricing: FlightPricing | null) {
  if (config.provider === "duffel") return pricing ? rwfPrice(fare, count, pricing) : null;
  return fxportRetailPrice(fare, count, pricing);
}

/** What a traveller pays in francs for an FX-Port fare: the converted agency cost plus our margin. Null when it cannot be charged. */
export function fxportRetailPrice(fare: Pick<FlightFare, "totalMinor" | "currency">, count: number, pricing: FlightPricing | null) {
  const fareRwf = fare.currency === "RWF" ? fare.totalMinor : pricing ? rwfPrice(fare, count, pricing)?.fareRwf : undefined;
  if (fareRwf === undefined) return null;
  const margin = fxportCommission("RWF", fareRwf, factorFor("RWF"));
  if (margin === null) return null;
  // A clean price: the total rounds up to the next 100 francs, the difference to our fee.
  const totalRwf = Math.ceil((fareRwf + margin) / 100) * 100;
  const feeRwf = totalRwf - fareRwf;
  return !Number.isSafeInteger(totalRwf) || totalRwf > 2_147_483_647 ? null : { fareRwf, feeRwf, totalRwf };
}
