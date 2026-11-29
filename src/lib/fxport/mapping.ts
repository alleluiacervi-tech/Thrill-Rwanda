import { z } from "zod";
import { CABINS } from "@/lib/flight-shop-rules";
import type { VerifiedFare } from "@/lib/flight-provider";
import { durationText } from "@/lib/duffel/mapping";
import { fromZonedTime } from "./time";

const code = z.string().regex(/^[A-Z]{3}$/);
const timestamp = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
const endpoint = z.object({
  airportCode: code, airportName: z.string().nullish(), datetime: timestamp, timeZone: z.string().nullish(), terminal: z.string().nullish(),
});
const condition = z.object({ allowed: z.boolean(), penaltyAmount: z.coerce.number().optional(), penaltyCurrency: z.string().optional() });
const rules = z.object({ changeBeforeDeparture: condition.nullish(), refundBeforeDeparture: condition.nullish() });
const amenity = z.object({ description: z.string(), isChargeable: z.boolean().nullish(), amenityType: z.string().nullish() });
const bag = z.object({ quantity: z.number().int().nonnegative().nullish(), weight: z.number().nonnegative().nullish(), weightUnit: z.string().nullish() });
const fare = z.object({
  id: z.string(), lastTicketingDateTime: z.string().nullish(), supportHold: z.boolean().optional(), requiresACD: z.boolean().optional(),
  pricing: z.object({ agencyCurrency: code, b2bPrice: z.number().positive(), acd: z.object({ applied: z.boolean().optional() }).optional() }),
  itinerary: z.array(z.object({
    duration: z.string().nullish(), stops: z.number().int().nonnegative().optional(),
    segments: z.array(z.object({
      id: z.string(), departure: endpoint, arrival: endpoint,
      cabin: z.enum(CABINS), fareBasis: z.string().nullish(), bookingClass: z.string().nullish(),
      brandedFareLabel: z.string().nullish(), brandedFare: z.string().nullish(),
      flight: z.object({
        carrierCode: z.string().regex(/^[A-Z0-9]{2,3}$/), carrierName: z.string().nullish(), flightNumber: z.string(),
        carrierLogoUrl: z.string().nullish(), operatingCarrier: z.string().nullish(), operatingCarrierName: z.string().nullish(),
        aircraftName: z.string().nullish(), aircraftCode: z.string().nullish(),
      }),
    })).min(1),
  })).min(1),
  conditions: rules.nullish(),
  validatingAirline: z.array(z.object({ code: z.string(), name: z.string().nullish() })).nullish().catch(undefined),
  travelerPricing: z.array(z.object({
    travelerId: z.string(), travelerType: z.string(),
    price: z.object({ b2bPrice: z.number().nonnegative() }).optional(),
    fareDetailsBySegment: z.array(z.object({
      segmentId: z.string(), includedCheckedBags: bag.nullish().catch(undefined), includedCabinBags: bag.nullish().catch(undefined),
      amenities: z.array(amenity.nullable().catch(null)).nullish().catch(undefined),
    })).optional(),
  })).default([]),
  additionalServices: z.object({ baggage: z.array(z.object({
    quantity: z.number().optional(), maxWeightKg: z.number().optional(), convertedPriceAmount: z.number().nonnegative().optional(),
  })) }).optional().catch(undefined),
});

const refId = /^[A-Za-z0-9_-]{1,100}$/;
export function fxReference(search: string, id: string) {
  return refId.test(search) && refId.test(id) ? `fxport.${search}.${id}` : null;
}
export function fxReferenceParts(ref: string) {
  const [, search_id, offer_id, extra] = ref.split(".");
  return ref.startsWith("fxport.") && !extra && refId.test(search_id ?? "") && refId.test(offer_id ?? "") ? { search_id, offer_id } : null;
}
export const factorFor = (currency: string) => 10 ** (new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2);
export const currencyMinor = (amount: number, currency: string) => Math.round(amount * factorFor(currency));

function describeRule(value: z.infer<typeof condition> | null | undefined) {
  if (!value) return "Ask the desk for the airline’s conditions.";
  if (!value.allowed) return "Not allowed before departure.";
  return value.penaltyAmount !== undefined && value.penaltyCurrency ? `Allowed before departure, fee ${value.penaltyAmount} ${value.penaltyCurrency}.` : "Allowed before departure. Confirm any fees with the desk.";
}
function baggageLabel(value: z.infer<typeof bag> | null | undefined) {
  if (value?.quantity === undefined || value.quantity === null) return value?.weight != null && value.weightUnit ? `${value.weight} ${value.weightUnit}` : "details unavailable";
  return value.quantity === 0 ? "none" : `${value.quantity} ${value.quantity === 1 ? "piece" : "pieces"}`;
}

type Amenity = z.infer<typeof amenity>;
/** Legroom, power, Wi-Fi and screens, as the airline's fare family describes them ("31 INCH SEAT PITCH"). */
export function onboardFrom(list: Amenity[]) {
  if (!list.length) return undefined;
  const pitches = list.flatMap(a => /(\d{2})\s*INCH SEAT PITCH/i.exec(a.description)?.[1] ?? []).map(Number);
  const wifi = list.filter(a => a.amenityType?.toUpperCase() === "WIFI" || /WI-?FI/i.test(a.description));
  const onboard = {
    ...(pitches.length ? { legroom: Math.min(...pitches) } : {}),
    ...(list.some(a => /POWER|USB/i.test(a.description)) ? { power: true } : {}),
    ...(wifi.length ? { wifi: wifi.every(a => a.isChargeable) ? "paid" as const : "free" as const } : {}),
    ...(list.some(a => /ENTERTAINMENT|SCREEN|VIDEO|IFE/i.test(a.description)) ? { entertainment: true } : {}),
  };
  return Object.keys(onboard).length ? onboard : undefined;
}

export function normalizeFxFare(searchId: string, raw: unknown): VerifiedFare | null {
  const parsed = fare.safeParse(raw);
  if (!parsed.success) return null;
  const data = parsed.data;
  const id = fxReference(searchId, data.id);
  if (!id) return null;
  const currency = data.pricing.agencyCurrency;
  const totalMinor = currencyMinor(data.pricing.b2bPrice, currency);
  if (!Number.isSafeInteger(totalMinor) || totalMinor <= 0) return null;
  const first = data.itinerary[0].segments[0];
  const rule = data.conditions;
  const travelers = data.travelerPricing;
  const allDetails = travelers.flatMap(t => t.fareDetailsBySegment ?? []);
  const allowance = (key: "includedCheckedBags" | "includedCabinBags") => {
    const labels = [...new Set(allDetails.map(d => baggageLabel(d[key])))];
    return labels.length === 1 ? labels[0] : labels.length ? "varies by segment or traveller" : "details unavailable";
  };
  const baggage = `Checked baggage: ${allowance("includedCheckedBags")}. Cabin baggage: ${allowance("includedCabinBags")}.`;
  const fewest = (key: "includedCheckedBags" | "includedCabinBags") => {
    const counts = allDetails.map(d => d[key]?.quantity);
    return counts.length && counts.every((n): n is number => typeof n === "number") ? Math.min(...counts) : null;
  };
  const bags = allDetails.length ? { checked: fewest("includedCheckedBags"), cabin: fewest("includedCabinBags") } : undefined;
  // The first traveller's fare family on every flight: the same for everyone on one offer.
  const onboard = onboardFrom((travelers[0]?.fareDetailsBySegment ?? []).flatMap(d => (d.amenities ?? []).filter((a): a is Amenity => !!a)));
  const validating = data.validatingAirline?.[0];
  const deadline = data.lastTicketingDateTime;
  const expiresAt = deadline && Number.isFinite(Date.parse(deadline)) ? deadline : "";
  const fareBrand = first.brandedFareLabel || first.brandedFare || "";
  const slices = data.itinerary.map(leg => {
    const duration = durationText(leg.duration);
    const minutes = duration ? Number(/(\d+)h/.exec(duration)?.[1] ?? 0) * 60 + Number(/(\d+)m/.exec(duration)?.[1] ?? 0) : undefined;
    return {
      from: leg.segments[0].departure.airportCode,
      to: leg.segments.at(-1)!.arrival.airportCode,
      duration, minutes, stops: leg.stops ?? leg.segments.length - 1,
      segments: leg.segments.map((s, i) => {
        const previous = leg.segments[i - 1]?.arrival;
        const layover = previous && (fromZonedTime(s.departure.datetime, s.departure.timeZone) - fromZonedTime(previous.datetime, previous.timeZone)) / 60_000;
        return {
          flight: s.flight.carrierCode + s.flight.flightNumber.replace(new RegExp(`^${s.flight.carrierCode}`), ""),
          from: s.departure.airportCode, to: s.arrival.airportCode,
          departLocal: s.departure.datetime.slice(0, 16), arriveLocal: s.arrival.datetime.slice(0, 16),
          fromName: s.departure.airportName ?? undefined, toName: s.arrival.airportName ?? undefined,
          fromZone: s.departure.timeZone ?? undefined, toZone: s.arrival.timeZone ?? undefined,
          terminal: s.departure.terminal ?? undefined, arrivalTerminal: s.arrival.terminal ?? undefined,
          // Only a codeshare names the operating airline: "WB5943, operated by Qatar Airways".
          operating: s.flight.operatingCarrier && s.flight.operatingCarrier !== s.flight.carrierCode ? s.flight.operatingCarrierName || s.flight.operatingCarrier : undefined,
          aircraft: s.flight.aircraftName || s.flight.aircraftCode || undefined, cabin: s.cabin,
          connectionMinutes: typeof layover === "number" && Number.isFinite(layover) && layover >= 0 ? Math.round(layover) : undefined,
        };
      }),
    };
  });
  const airline = {
    code: first.flight.carrierCode, name: first.flight.carrierName || first.flight.carrierCode,
    logo: first.flight.carrierLogoUrl?.startsWith("https://") ? first.flight.carrierLogoUrl : null,
  };
  const changeRule = describeRule(rule?.changeBeforeDeparture);
  const refundRule = describeRule(rule?.refundBeforeDeparture);
  return {
    id, airline, totalMinor, currency, expiresAt, fareBrand, baggage, changeRule, refundRule, slices,
    checkedBag: allDetails.length ? allDetails.every(d => (d.includedCheckedBags?.quantity ?? d.includedCheckedBags?.weight ?? 0) > 0) : undefined,
    bags, onboard,
    issuedBy: validating && validating.code !== airline.code ? { code: validating.code, name: validating.name || validating.code } : undefined,
    refundable: rule?.refundBeforeDeparture?.allowed,
    passengers: travelers.map(t => ({ id: t.travelerId, type: ({ ADULT: "adult", CHILD: "child", INFANT: "infant_without_seat", INFANT_WITHOUT_SEAT: "infant_without_seat", HELD_INFANT: "infant_without_seat" } as Record<string, string>)[t.travelerType.toUpperCase()] ?? null })),
    holdable: data.supportHold === true,
    requiresDocumentsReview: data.requiresACD === true || data.pricing.acd?.applied === true,
    travelerPrices: travelers.flatMap(t => t.price ? [{ type: t.travelerType, totalMinor: currencyMinor(t.price.b2bPrice, currency) }] : []),
    ancillaryBags: data.additionalServices?.baggage.map(b => ({ quantity: b.quantity, weightKg: b.maxWeightKg, totalMinor: b.convertedPriceAmount === undefined ? undefined : currencyMinor(b.convertedPriceAmount, currency) })),
    option: {
      label: `${airline.name} ${fareBrand}`.trim().slice(0, 80), currency, totalMinor, fareBasis: first.fareBasis?.slice(0, 40) ?? "",
      baggage, changeRule, refundRule, validUntil: expiresAt ? new Date(expiresAt) : new Date(0),
      source: "FXPORT", externalId: id,
      segments: data.itinerary.flatMap(leg => leg.segments.map(s => ({
        airline: s.flight.carrierCode, flightNumber: s.flight.flightNumber.replace(new RegExp(`^${s.flight.carrierCode}`), ""),
        origin: s.departure.airportCode, destination: s.arrival.airportCode, departLocal: s.departure.datetime.slice(0, 16),
        arriveLocal: s.arrival.datetime.slice(0, 16), cabin: s.cabin, bookingClass: s.bookingClass ?? "", terminal: s.departure.terminal ?? "",
      }))),
    },
  };
}
