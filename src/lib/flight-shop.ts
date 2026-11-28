import "server-only";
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
  const key = `${config.provider}:${config.value.mode}:${searchQuery(search)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  if (!limiter.allow(visitor)) throw new ShopError("You have searched a lot in the last few minutes. Wait a little, then search again.");

  try {
    if (config.provider === "fxport") {
      const fx = new FxportProvider(config.value);
      const [results, nearby] = await Promise.all([
        fx.search(search),
        search.flexible ? fx.flexibleDates(search).catch(error => {
          if (error instanceof FxportError) return [];
          throw error;
        }) : undefined,
      ]);
      return { results: results.slice(0, 150), total: results.length, searchedAt: new Date().toISOString(), nearby };
    }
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
    const value: ShopResults = {
      results: offers.slice(0, RESULTS_SHOWN).map(summariseOffer),
      total: offers.length,
      searchedAt: new Date().toISOString(),
    };
    cache.set(key, { at: Date.now(), value });
    if (cache.size > 300) {
      for (const [k, entry] of cache) if (Date.now() - entry.at >= CACHE_MS) cache.delete(k);
    }
    return value;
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
  const feeRwf = fxportCommission("RWF", fareRwf, factorFor("RWF"));
  return feeRwf === null || !Number.isSafeInteger(fareRwf + feeRwf) || fareRwf + feeRwf > 2_147_483_647 ? null : { fareRwf, feeRwf, totalRwf: fareRwf + feeRwf };
}
