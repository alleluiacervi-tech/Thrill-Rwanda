import type { Cabin, ShopSearch } from "./flight-shop-rules";
import type { OptionInput } from "./ticketing-rules";

export type FlightMode = "sandbox" | "live";
export type FlightLeg = {
  flight: string; from: string; to: string; departLocal: string; arriveLocal: string;
  fromName?: string; toName?: string; fromZone?: string; toZone?: string; terminal?: string; arrivalTerminal?: string;
  operating?: string; aircraft?: string; cabin?: Cabin; connectionMinutes?: number;
};
export type FlightFare = {
  id: string;
  airline: { name: string; code: string; logo: string | null };
  totalMinor: number;
  currency: string;
  expiresAt: string;
  fareBrand: string;
  baggage: string;
  checkedBag?: boolean;
  /** Bags included for each traveller on every flight (the fewest when they differ); null when the airline does not say. */
  bags?: { checked: number | null; cabin: number | null };
  /** What the fare family includes on board, from the airline's branded-fare data. */
  onboard?: { legroom?: number; power?: boolean; wifi?: "free" | "paid"; entertainment?: boolean };
  /** The airline whose ticket and rules govern the fare, when it is not the airline shown. */
  issuedBy?: { code: string; name: string };
  refundable?: boolean;
  changeRule: string;
  refundRule: string;
  slices: { from: string; to: string; duration: string; minutes?: number; stops: number; segments: FlightLeg[] }[];
};
export type FareCard = Omit<FlightFare, "totalMinor" | "currency" | "expiresAt" | "changeRule" | "refundRule">;
export type VerifiedFare = FlightFare & {
  passengers: { id: string; type: string | null }[];
  holdable: boolean;
  option: OptionInput;
  requiresDocumentsReview?: boolean;
  travelerPrices?: { type: string; totalMinor: number }[];
  ancillaryBags?: { quantity?: number; weightKg?: number; totalMinor?: number }[];
};
export type AirportMatch = { code: string; name: string; city: string; country: string; countryCode: string; metro: boolean };
export type SupplierTraveller = {
  id: string; kind: string; gender: string; givenNames: string; surname: string;
  dateOfBirth: string | null; nationality: string | null; documentNumber: string | null; documentExpiry: string | null;
};
export type FlexibleFare = { departure: string; return?: string; currency: string; totalMinor: number };
export type SupplierBalance = { currency: string; availableMinor: number };
export type SupplierCancellationQuote = { id: string; currency: string; refundMinor: number; expiresAt: string };
export type SupplierBooking = { id: string; pnr: string; deadline: string | null; currency?: string; totalMinor?: number };
export type SupplierTickets = { status: string; tickets: { givenName: string; surname: string; number: string }[] };
export interface FlightProvider {
  mode: FlightMode;
  search(search: ShopSearch): Promise<FlightFare[]>;
  verify(id: string): Promise<VerifiedFare | null>;
  flexibleDates?(search: ShopSearch): Promise<FlexibleFare[]>;
  airports?(query: string): Promise<AirportMatch[]>;
  reserve?(input: ReservationInput, hold: boolean): Promise<SupplierBooking>;
  quoteHold?(id: string): Promise<{ currency: string; totalMinor: number }>;
  issueHold?(id: string): Promise<void>;
  booking?(id: string): Promise<SupplierBooking & { status: string }>;
  tickets?(id: string): Promise<SupplierTickets>;
  ticketDocument?(id: string): Promise<string | null>;
  cancelHold?(id: string): Promise<void>;
  quoteCancellation?(orderId: string): Promise<SupplierCancellationQuote>;
  confirmCancellation?(orderId: string, cancellationId: string): Promise<void>;
  balances?(): Promise<SupplierBalance[]>;
}
export type ReservationInput = {
  offerId: string; travellers: SupplierTraveller[]; email: string; phone: string; reference: string;
};
