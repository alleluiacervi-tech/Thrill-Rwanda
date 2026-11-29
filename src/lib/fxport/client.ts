import "server-only";
import { z } from "zod";
import type { FlightProvider, ReservationInput } from "@/lib/flight-provider";
import type { ShopSearch } from "@/lib/flight-shop-rules";
import { fxportConfig, productionBookingEnabled, type FxportConfig } from "./config";
import { currencyMinor, fxReferenceParts, normalizeFxFare } from "./mapping";

const root = "https://api.fx-port.com/api/v1";
export class FxportError extends Error {
  constructor(readonly status: number, readonly code = "") {
    super(status === 429 ? "Flight search is busy. Try again shortly." : "FX-Port could not confirm the request.");
  }
}

const list = z.object({ offers: z.array(z.unknown()) });
const searchResponse = z.object({ suppliers: z.array(z.object({
  success: z.boolean(), searchId: z.string().optional(), results: list.nullish(),
})) });
const priceResponse = z.object({ results: list });
const bookingResponse = z.object({
  booking: z.object({ reference: z.string().min(1), pnr: z.string().min(1) }),
  pricing: z.object({ agencyCurrency: z.string().regex(/^[A-Z]{3}$/), b2bPrice: z.number().positive() }),
  postProcessing: z.object({ bookingDbId: z.string().min(1).nullish() }).nullish(),
  payment: z.object({ paymentRequiredBy: z.string().nullish(), priceGuaranteeExpiresAt: z.string().nullish() }).nullish(),
});
const bookingLookup = z.object({ booking: z.object({
  status: z.string(), id: z.string(), pnr: z.string().nullish(), order_id: z.string().nullish(),
}) });
const ticketNumbers = z.object({ booking_response: z.object({ passengers: z.array(z.object({
  givenName: z.string(), familyName: z.string(), ticketNumber: z.string().nullish(),
})) }).nullish() });
const airportResponse = z.array(z.object({
  id: z.string().nullish(), loctype: z.string().nullish(), cc: z.string().nullish(), ap: z.string().nullish(), airportname: z.string().nullish(),
  cityonly: z.string().nullish(), cityname: z.string().nullish(), country: z.string().nullish(), isMetroOnly: z.boolean().optional(),
}).nullable().catch(null));

export function fxSearchBody(s: ShopSearch) {
  return {
    ...(s.legs?.length ? { segments: [{ origin: s.from, destination: s.to, departure_date: s.depart }, ...s.legs.map(l => ({ origin: l.from, destination: l.to, departure_date: l.depart }))] } :
      { origin: s.from, destination: s.to, departure_date: s.depart, return_date: s.return }),
    cabin_class: s.cabin.toLowerCase(),
    // Without ages FX-Port prices every child at 11.
    passengers: { adults: s.adults, children: s.children, infants: s.infants, ...(s.childAges?.length === s.children && s.children ? { child_ages: s.childAges } : {}) },
    nonstop: s.nonstop || undefined,
  };
}

export class FxportProvider implements FlightProvider {
  readonly mode;
  constructor(private readonly config: FxportConfig) {
    this.mode = config.mode;
  }

  private async request<T>(path: string, schema: z.ZodType<T>, body?: unknown, options: { public?: boolean; writes?: boolean; release?: boolean } = {}): Promise<T> {
    if (options.writes && !options.release && this.mode === "live" && !productionBookingEnabled()) throw new FxportError(403);
    let response: Response;
    let payload: unknown;
    try {
      response = await fetch(root + path, {
        method: body === undefined ? "GET" : "POST",
        headers: { Accept: "application/json", ...(options.public ? {} : { Authorization: `Bearer ${this.config.key}` }), ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(options.writes ? 135_000 : path === "/get_flights" ? 40_000 : 15_000),
      });
      payload = await response.json().catch(() => null);
    } catch {
      throw new FxportError(503);
    }
    const envelope = z.object({ environment: z.string().optional(), success: z.boolean().optional(), error: z.object({ code: z.string().optional() }).optional(), errors: z.array(z.object({ code: z.string().optional() })).optional() }).safeParse(payload);
    const headersEnv = response.headers.get("x-environment");
    if (!response.ok || (envelope.success && envelope.data.success === false)) {
      throw new FxportError(response.status, envelope.success ? envelope.data.errors?.[0]?.code ?? envelope.data.error?.code : undefined);
    }
    if (!options.public && (!envelope.success || envelope.data.environment !== this.mode || (headersEnv && headersEnv !== this.mode))) throw new FxportError(502);
    const validated = schema.safeParse(payload);
    if (!validated.success) throw new FxportError(502);
    return validated.data;
  }

  async search(search: ShopSearch) {
    const result = await this.request("/get_flights", searchResponse, fxSearchBody(search));
    if (result.suppliers.length && result.suppliers.every(s => !s.success)) throw new FxportError(503);
    return result.suppliers.flatMap(s => !s.success || !s.searchId ? [] : (s.results?.offers ?? []).flatMap(raw => {
      const fare = normalizeFxFare(s.searchId!, raw);
      return fare && (!fare.expiresAt || Date.parse(fare.expiresAt) > Date.now()) ? [fare] : [];
    }));
  }

  async verify(id: string) {
    const ref = fxReferenceParts(id);
    if (!ref) return null;
    try {
      const response = await this.request("/flights/price_flight", priceResponse, ref);
      const fare = normalizeFxFare(ref.search_id, response.results.offers[0]);
      return fare?.id === id && (!fare.expiresAt || Date.parse(fare.expiresAt) > Date.now()) ? fare : null;
    } catch (error) {
      if (error instanceof FxportError && (error.status === 404 || error.code === "offer_expired")) return null;
      throw error;
    }
  }

  async flexibleDates(search: ShopSearch) {
    if (search.legs?.length) return [];
    const entry = z.object({ departure: z.iso.date(), return: z.iso.date().optional(), status: z.string(),
      agencyCurrency: z.string().regex(/^[A-Z]{3}$/), b2bPrice: z.number().positive().nullable(),
    }).nullable().catch(null);
    const response = await this.request("/flights/flexible_search", z.object({ suppliers: z.array(z.object({
      success: z.boolean(), flexPrices: z.object({ matrix: z.array(entry) }).nullish(),
    })) }), fxSearchBody(search));
    return response.suppliers.flatMap(s => s.success ? s.flexPrices?.matrix ?? [] : []).flatMap(item =>
      item?.status === "available" && item.b2bPrice !== null
        ? [{ departure: item.departure, return: item.return, currency: item.agencyCurrency, totalMinor: currencyMinor(item.b2bPrice, item.agencyCurrency) }]
        : []);
  }

  async airports(query: string) {
    const response = await this.request(`/flights/airports?${new URLSearchParams({ query, locale: "en" })}`, airportResponse, undefined, { public: true });
    return response.flatMap(a => {
      const code = a?.ap || a?.id;
      if (!a || !code || !/^[A-Z]{3}$/.test(code)) return [];
      return [{ code, name: a.airportname ?? "", city: a.cityonly || a.cityname || code, country: a.country ?? "", countryCode: a.cc ?? "", metro: !!a.isMetroOnly || a.loctype === "ct" }];
    }).slice(0, 12);
  }

  async balances() {
    const response = await this.request("/balances", z.object({ success: z.literal(true), data: z.array(z.object({
      currency_code: z.string().regex(/^[A-Z]{3}$/), available_balance: z.number(),
    })) }));
    return response.data.map(b => ({ currency: b.currency_code, availableMinor: currencyMinor(b.available_balance, b.currency_code) }));
  }

  /** The agency's flight bookings at FX-Port, newest first (up to 100), for reconciliation. */
  async bookingHistory(): Promise<FxHistoryBooking[]> {
    const row = z.object({
      id: z.string(), bookingId: z.string().nullish(), status: z.string(), currency: z.string().regex(/^[A-Z]{3}$/),
      totalPrice: z.number().nullish(), netPrice: z.number().nullish(), createdAt: z.string(),
      departureAirport: z.string().nullish(), arrivalAirport: z.string().nullish(), departureDate: z.string().nullish(),
      ticketNumber: z.string().nullish(), providerName: z.string().nullish(), agentId: z.string().nullish(),
    }).nullable().catch(null);
    const response = await this.request("/history?product=flights&limit=100", z.object({ data: z.array(row) }));
    return response.data.flatMap(b => b ? [{
      id: b.id, pnr: b.bookingId ?? "", status: b.status, currency: b.currency, createdAt: b.createdAt,
      costMinor: b.netPrice == null ? null : currencyMinor(b.netPrice, b.currency),
      route: b.departureAirport && b.arrivalAirport ? `${b.departureAirport}–${b.arrivalAirport}` : "", departs: b.departureDate ?? "",
      ticket: b.ticketNumber ?? "", supplier: b.providerName ?? "", agentId: b.agentId ?? "",
    }] : []);
  }

  /** Money in and out of each balance: top-ups, booking debits and refunds (the authoritative "transactions" only). */
  async walletHistory(): Promise<FxWalletEntry[]> {
    const list = await this.request("/balances", z.object({ data: z.array(z.object({ id: z.string(), currency_code: z.string() })) }));
    const entry = z.object({
      source: z.string(), id: z.string(), type: z.string(), amount: z.number(), currency: z.string(),
      description: z.string().nullish(), createdAt: z.string(),
    }).nullable().catch(null);
    const pages = await Promise.all(list.data.map(b =>
      this.request(`/balances/${encodeURIComponent(b.id)}/history?limit=50`, z.object({ data: z.array(entry) }))));
    return pages.flatMap(p => p.data.flatMap(e => e && e.source === "transactions" ? [{
      id: e.id, type: e.type, currency: e.currency, amountMinor: currencyMinor(e.amount, e.currency), description: e.description ?? "", createdAt: e.createdAt,
    }] : [])).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async reserve(input: ReservationInput, hold: boolean) {
    const ref = fxReferenceParts(input.offerId);
    if (!ref) throw new FxportError(400);
    const response = await this.request("/flights/book_flight", bookingResponse, {
      ...ref, booking_type: hold ? "hold" : "issue", send_email: false, agent_id: input.reference,
      contact_details: { email: input.email, phone_number: input.phone },
      passengers: input.travellers.map(t => ({
        id: t.id, type: t.kind.toLowerCase(), gender: t.gender, first_name: t.givenNames, last_name: t.surname,
        date_of_birth: t.dateOfBirth,
        identity_documents: t.documentNumber ? [{ type: "passport", number: t.documentNumber, issuing_country: t.nationality, expiry_date: t.documentExpiry }] : undefined,
      })),
    }, { writes: true });
    const deadlines = [response.payment?.paymentRequiredBy, response.payment?.priceGuaranteeExpiresAt]
      .filter((d): d is string => !!d && Number.isFinite(Date.parse(d))).sort((a,b) => Date.parse(a) - Date.parse(b));
    const currency = response.pricing.agencyCurrency;
    return { id: hold ? response.booking.reference : response.postProcessing?.bookingDbId ?? response.booking.reference, pnr: response.booking.pnr, deadline: deadlines[0] ?? null, currency, totalMinor: currencyMinor(response.pricing.b2bPrice, currency) };
  }

  async quoteHold(id: string) {
    const data = await this.request("/flights/get_order_quote", z.object({ orderQuote: z.object({
      status: z.literal("awaiting_payment"), pricing: z.object({ agencyCurrency: z.string().regex(/^[A-Z]{3}$/), b2bPrice: z.number().positive() }),
    }) }), { order_id: id });
    const { agencyCurrency: currency, b2bPrice } = data.orderQuote.pricing;
    return { currency, totalMinor: currencyMinor(b2bPrice, currency) };
  }

  async issueHold(id: string) {
    await this.request("/flights/pay_order", z.object({ paymentSucceeded: z.literal(true) }), { order_id: id }, { writes: true });
  }

  async cancelHold(id: string) {
    await this.request("/flights/cancel_order", z.object({ success: z.literal(true) }), { order_id: id }, { writes: true, release: true });
  }

  async quoteCancellation(orderId: string) {
    const { cancellation } = await this.request("/flights/cancel_quote", z.object({ cancellation: z.object({
      cancellationId: z.string(), status: z.literal("pending"), expiresAt: z.string(),
      refund: z.object({ refundCurrency: z.string().regex(/^[A-Z]{3}$/), refundAmount: z.number().nonnegative() }),
    }) }), { order_id: orderId });
    const currency = cancellation.refund.refundCurrency;
    return { id: cancellation.cancellationId, expiresAt: cancellation.expiresAt, currency, refundMinor: currencyMinor(cancellation.refund.refundAmount, currency) };
  }

  async confirmCancellation(orderId: string, cancellationId: string) {
    await this.request("/flights/confirm_cancel", z.object({ confirmation: z.object({ status: z.literal("confirmed") }) }), {
      order_id: orderId, cancellation_id: cancellationId,
    }, { writes: true });
  }

  async booking(id: string) {
    const { booking } = await this.request("/flights/get_booking", bookingLookup, { booking_id: id });
    return { id: booking.id, pnr: booking.pnr ?? "", orderId: booking.order_id ?? null, deadline: null, status: booking.status };
  }

  async tickets(id: string) {
    const booking = await this.booking(id);
    if (booking.status !== "confirmed") return { status: booking.status, tickets: [] };
    const data = await this.request("/flights/get_ticket_number", ticketNumbers, { booking_id: id });
    return {
      status: booking.status,
      tickets: (data.booking_response?.passengers ?? []).flatMap(p => p.ticketNumber ? [{ givenName: p.givenName, surname: p.familyName, number: p.ticketNumber }] : []),
    };
  }

  async ticketDocument(id: string) {
    const data = await this.request("/flights/get_ticket", z.object({
      ticket_ready: z.boolean(), download_url_no_price: z.string().nullish(),
    }), { booking_id: id });
    return data.ticket_ready && data.download_url_no_price?.startsWith("https://") ? data.download_url_no_price : null;
  }
}

export type FxHistoryBooking = {
  id: string; pnr: string; status: string; currency: string; createdAt: string; costMinor: number | null;
  route: string; departs: string; ticket: string; supplier: string; agentId: string;
};
export type FxWalletEntry = { id: string; type: string; currency: string; amountMinor: number; description: string; createdAt: string };

export async function fxportStatus() {
  const config = fxportConfig();
  if (!config.ok) return { connected: false, message: config.message };
  try {
    await new FxportProvider(config).balances();
    return { connected: true, message: config.mode === "sandbox" ? "Sandbox connected" : "Production connected" };
  } catch (error) {
    return { connected: false, message: error instanceof FxportError && [401, 403].includes(error.status) ? "Authentication failed" : "Supplier unavailable" };
  }
}
