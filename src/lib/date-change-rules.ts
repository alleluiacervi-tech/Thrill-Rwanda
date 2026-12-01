import { z } from "zod";
import { enquiryDateSchema } from "@/lib/flight-enquiry-schema";
import { airportCity } from "@/lib/flight-geography";
import { segmentSchema, TicketingError, validateSegmentOrder, type SegmentInput } from "@/lib/ticketing-rules";

/**
 * Pure rules for changing the date of a ticketed flight (an airline
 * "exchange"). The supplier quotes and reissues by hand; these rules decide
 * what a traveller may ask for, how the price is built and where a request
 * stands. See docs/FLIGHT_DATE_CHANGES.md.
 */

export const DATE_CHANGE = "DATE_CHANGE";
/** Airline tickets are normally valid for one year from the first flight. */
export const TICKET_VALIDITY_MONTHS = 12;
/** A flight leaving within this many calendar days is handled as urgent. */
export const URGENT_DAYS = 1;

/* ------------------------------------------------------------------ journeys */

type Seg = Pick<SegmentInput, "origin" | "destination" | "departLocal" | "arriveLocal">;
export type Journey<S extends Seg = Seg> = {
  index: number;
  segments: S[];
  /** Position of the journey's first flight in the fare's flight list. */
  start: number;
  from: string;
  to: string;
  departDate: string;
  arriveDate: string;
};

const minutesBetween = (arrive: string, depart: string) => (Date.parse(`${depart}:00Z`) - Date.parse(`${arrive}:00Z`)) / 60_000;

/**
 * Splits a fare's flights into journeys. A connection longer than 24 hours is
 * a stopover, so a new journey starts there (the airline definition).
 */
export function journeys<S extends Seg>(segments: S[]): Journey<S>[] {
  const groups: { start: number; segments: S[] }[] = [];
  segments.forEach((segment, i) => {
    const previous = segments[i - 1];
    if (!previous || minutesBetween(previous.arriveLocal, segment.departLocal) > 24 * 60) groups.push({ start: i, segments: [] });
    groups.at(-1)!.segments.push(segment);
  });
  return groups.map((group, index) => ({
    index,
    start: group.start,
    segments: group.segments,
    from: group.segments[0].origin,
    to: group.segments.at(-1)!.destination,
    departDate: group.segments[0].departLocal.slice(0, 10),
    arriveDate: group.segments.at(-1)!.arriveLocal.slice(0, 10),
  }));
}

const place = (code: string) => airportCity(code) ?? code;

/** "Return · Nairobi to Kigali", "Outbound · …", or "Flight 2 · …" for longer trips. */
export function journeyLabel(list: Journey[], index: number) {
  const journey = list[index];
  if (!journey) return "Flight";
  const route = `${place(journey.from)} to ${place(journey.to)}`;
  const isReturn = list.length === 2 && list[0].from === list[1].to && list[0].to === list[1].from;
  const name = list.length === 1 ? "Flight" : isReturn ? (index === 0 ? "Outbound" : "Return") : `Flight ${index + 1}`;
  return `${name} · ${route}`;
}

/** Whole calendar days from one ISO date to another. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function addMonths(date: string, months: number) {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

/** The last day a ticket can normally be used: one day short of a year after the first flight. */
export function ticketValidUntil(firstFlight: string) {
  const end = new Date(`${addMonths(firstFlight, TICKET_VALIDITY_MONTHS)}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10);
}

/** A journey can be changed until its first flight has left. */
export const isChangeable = (journey: Pick<Journey, "departDate">, today: string) => journey.departDate >= today;
export const isUrgent = (journey: Pick<Journey, "departDate">, today: string) => daysBetween(today, journey.departDate) <= URGENT_DAYS;

/** Each flight on the ticket as the change form offers it: whether it can still move, and the dates allowed. */
export function journeyChoices(segments: (Seg & { airline: string; flightNumber: string })[], openJourneys: Set<number | undefined>, today: string) {
  const list = journeys(segments);
  return list.map((j) => ({
    index: j.index,
    label: journeyLabel(list, j.index).split(" · ")[0]!,
    route: `${place(j.from)} to ${place(j.to)}`,
    departDate: j.departDate,
    flights: j.segments.map((s) => `${s.airline}${s.flightNumber} at ${s.departLocal.slice(11, 16)}`).join(", "),
    changeable: isChangeable(j, today),
    urgent: isUrgent(j, today),
    openRequest: openJourneys.has(j.index),
    ...dateWindow(list, j.index, today),
  }));
}
export type JourneyChoice = ReturnType<typeof journeyChoices>[number];

/** The earliest and latest date a traveller may choose for a journey. */
export function dateWindow(list: Journey[], index: number, today: string) {
  const previous = list[index - 1];
  const next = list[index + 1];
  const min = previous && previous.arriveDate > today ? previous.arriveDate : today;
  const validity = ticketValidUntil(list[0].departDate);
  const max = next && next.departDate < validity ? next.departDate : validity;
  return { min, max, validity };
}

/** Everything wrong with a requested date, in words a traveller understands. */
export function newDateProblems(list: Journey[], index: number, newDate: string, today: string) {
  const journey = list[index];
  if (!journey) return ["Choose one of the flights on your ticket."];
  if (!isChangeable(journey, today)) return ["This flight has already left, so its date can no longer be changed. Call us and we will look at a new ticket."];
  const problems: string[] = [];
  const previous = list[index - 1];
  const next = list[index + 1];
  const { validity } = dateWindow(list, index, today);
  if (newDate < today) problems.push("Choose a date from today onwards.");
  else if (newDate === journey.departDate) problems.push("That is the date you already have. Choose another date.");
  if (previous && newDate < previous.arriveDate) problems.push(`Your earlier flight lands on ${longDate(previous.arriveDate)}, so this one cannot leave before then.`);
  if (next && newDate > next.departDate) problems.push(`Your next flight leaves on ${longDate(next.departDate)}. To travel later than that, both flights must change. Say so in the note or call us.`);
  if (newDate > validity) problems.push(`Tickets are normally valid until ${longDate(validity)}, a year after the first flight. For a later date call us about a new ticket.`);
  return problems;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Mon 15 Mar 2027", the same on the server, in the browser and in emails. */
export function longDate(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/* ------------------------------------------------------------------ the request */

export const FLEXIBILITY = ["EXACT", "ONE_DAY", "THREE_DAYS"] as const;
export const FLEXIBILITY_LABEL: Record<(typeof FLEXIBILITY)[number], string> = {
  EXACT: "Only this date",
  ONE_DAY: "A day either side is fine",
  THREE_DAYS: "Up to three days either side",
};
export const TIMES_OF_DAY = ["ANY", "MORNING", "AFTERNOON", "EVENING"] as const;
export const TIME_OF_DAY_LABEL: Record<(typeof TIMES_OF_DAY)[number], string> = {
  ANY: "Any time",
  MORNING: "Morning",
  AFTERNOON: "Afternoon",
  EVENING: "Evening or night",
};

export const dateChangeRequestSchema = z.object({
  reference: z.string().min(1).max(80),
  journey: z.coerce.number().int().min(0).max(11),
  newDate: enquiryDateSchema,
  flexibility: z.enum(FLEXIBILITY).default("EXACT"),
  timeOfDay: z.enum(TIMES_OF_DAY).default("ANY"),
  passengerIds: z.array(z.string().uuid()).max(20).default([]),
  note: z.string().trim().max(1000).default(""),
});
export type DateChangeRequestInput = z.infer<typeof dateChangeRequestSchema>;

/** What the traveller asked for, kept on the request. */
export type DateChangeDetails = {
  journey: number;
  label: string;
  from: string;
  to: string;
  originalDate: string;
  newDate: string;
  flexibility: (typeof FLEXIBILITY)[number];
  timeOfDay: (typeof TIMES_OF_DAY)[number];
  note: string;
  urgent: boolean;
  /** When the desk sent the request to the supplier, and the supplier's case number if any. */
  askedSupplierAt?: string;
  supplierCase?: string;
};

export function describeRequest(d: Pick<DateChangeDetails, "label" | "originalDate" | "newDate" | "flexibility" | "timeOfDay" | "note">) {
  const extras = [d.flexibility !== "EXACT" ? FLEXIBILITY_LABEL[d.flexibility].toLowerCase() : "", d.timeOfDay !== "ANY" ? `${TIME_OF_DAY_LABEL[d.timeOfDay].toLowerCase()} preferred` : ""].filter(Boolean);
  return `${d.label}: move from ${longDate(d.originalDate)} to ${longDate(d.newDate)}${extras.length ? ` (${extras.join(", ")})` : ""}.${d.note ? ` Note: ${d.note}` : ""}`.slice(0, 1500);
}

/* ------------------------------------------------------------------ the price */

export const SUPPLIER_CURRENCIES = ["USD", "RWF"] as const;
export type SupplierCurrency = (typeof SUPPLIER_CURRENCIES)[number];
export type ChangeRate = { usdRwf: number; bufferPercent: number };
export type QuoteLine = { kind: "CHANGE_FEE" | "FARE_DIFFERENCE" | "SERVICE_FEE"; label: string; amountMinor: number };

/** Converts a supplier amount to whole francs at the day's rate and buffer, rounded up to 100. */
export function toFrancs(minor: number, currency: SupplierCurrency, rate: ChangeRate | null) {
  if (minor === 0) return 0;
  if (currency === "RWF") return minor;
  if (!rate) throw new TicketingError("Set today's dollar to franc rate in Admin → Flight fares before pricing in dollars.");
  const raw = Math.ceil((minor * rate.usdRwf * (100 + rate.bufferPercent)) / 10_000);
  return Math.ceil(raw / 100) * 100;
}

export function priceChange(input: {
  supplierCurrency: SupplierCurrency; changeFeeMinor: number; fareDifferenceMinor: number; serviceFeeRwf: number; rate: ChangeRate | null;
}) {
  const lines: QuoteLine[] = [
    { kind: "CHANGE_FEE", label: "Airline change fee", amountMinor: toFrancs(input.changeFeeMinor, input.supplierCurrency, input.rate) },
    { kind: "FARE_DIFFERENCE", label: "Fare difference", amountMinor: toFrancs(input.fareDifferenceMinor, input.supplierCurrency, input.rate) },
    { kind: "SERVICE_FEE", label: "Thrill Rwanda change service", amountMinor: input.serviceFeeRwf },
  ];
  const totalMinor = lines.reduce((sum, line) => sum + line.amountMinor, 0);
  if (!Number.isSafeInteger(totalMinor) || totalMinor > 2_000_000_000) throw new TicketingError("The total is too large.");
  return { lines, totalMinor };
}

/** The desk's priced answer, kept on the request. Amounts are francs unless named supplier. */
export type DateChangeQuote = {
  round: number;
  currency: "RWF";
  lines: QuoteLine[];
  totalMinor: number;
  validUntil: string;
  note: string;
  segments: SegmentInput[];
  supplierCurrency: SupplierCurrency;
  supplierChangeFeeMinor: number;
  supplierFareDifferenceMinor: number;
  rate: ChangeRate | null;
  quotedAt: string;
  quotedById: string;
  acceptedAt?: string;
  acceptedById?: string;
  acceptedName?: string;
  paidAt?: string;
};

export const dateChangeQuoteSchema = z.object({
  reference: z.string().min(1).max(80),
  version: z.coerce.number().int().min(0),
  requestId: z.string().uuid(),
  supplierCurrency: z.enum(SUPPLIER_CURRENCIES),
  changeFeeMinor: z.number().int().min(0).max(1_000_000_000),
  fareDifferenceMinor: z.number().int().min(0).max(1_000_000_000),
  serviceFeeRwf: z.number().int().min(0).max(100_000_000),
  validUntil: z.coerce.date(),
  note: z.string().trim().max(1000).default(""),
  segments: z.array(segmentSchema).min(1, "Add the new flights").max(8),
});
export type DateChangeQuoteInput = z.infer<typeof dateChangeQuoteSchema>;

/** The new flights must fly the same route as the journey they replace. */
export function replacementProblems(journey: Pick<Journey, "from" | "to">, segments: Pick<SegmentInput, "origin" | "destination" | "departLocal" | "arriveLocal">[]) {
  const problems: string[] = [];
  if (!segments.length) return ["Add the new flights."];
  if (segments[0].origin !== journey.from) problems.push(`The new flights must leave from ${journey.from}, like the flight they replace.`);
  if (segments.at(-1)!.destination !== journey.to) problems.push(`The new flights must arrive at ${journey.to}, like the flight they replace.`);
  for (let i = 1; i < segments.length; i++)
    if (segments[i].origin !== segments[i - 1].destination) problems.push(`Flight ${i + 1} must leave from where flight ${i} lands.`);
  try { validateSegmentOrder(segments); } catch (error) { problems.push((error as Error).message); }
  return problems;
}

/** The fare's flights with one journey swapped for its new flights, checked for order. */
export function replaceJourney<S extends Seg>(segments: S[], index: number, replacement: S[]) {
  const list = journeys(segments);
  const journey = list[index];
  if (!journey) throw new TicketingError("That flight is no longer on the ticket.");
  const next = [...segments.slice(0, journey.start), ...replacement, ...segments.slice(journey.start + journey.segments.length)];
  validateSegmentOrder(next);
  return next;
}

/* ------------------------------------------------------------------ where it stands */

export type DateChangeStage =
  | "CHECKING" | "PRICE_READY" | "PRICE_EXPIRED" | "AWAITING_PAYMENT" | "PAID" | "DONE" | "DECLINED" | "WITHDRAWN";

/** One stage per request, from its status, its quote, payment and the clock. */
export function dateChangeStage(request: { status: string; quote: DateChangeQuote | null }, paid: boolean, now = new Date()): DateChangeStage {
  switch (request.status) {
    case "COMPLETED": return "DONE";
    case "REJECTED": return "DECLINED";
    case "WITHDRAWN": return "WITHDRAWN";
    case "APPROVED": return "PAID";
  }
  const quote = request.quote;
  if (!quote) return "CHECKING";
  if (paid) return "PAID";
  if (new Date(quote.validUntil) <= now) return "PRICE_EXPIRED";
  return quote.acceptedAt ? "AWAITING_PAYMENT" : "PRICE_READY";
}

/** The traveller's progress line: asked, priced, approved, paid, new ticket. */
export const TRACK = [
  { key: "asked", label: "Request sent" },
  { key: "checking", label: "Checking with the airline" },
  { key: "price", label: "Price to approve" },
  { key: "paid", label: "Paid" },
  { key: "done", label: "New ticket issued" },
] as const;
export function trackPosition(stage: DateChangeStage) {
  return { CHECKING: 1, PRICE_READY: 2, PRICE_EXPIRED: 2, AWAITING_PAYMENT: 2, PAID: 3, DONE: 5, DECLINED: -1, WITHDRAWN: -1 }[stage];
}

/* ------------------------------------------------------------------ to the supplier */

/** The request the desk sends to FX-Port (or another ticketing partner), ready to copy. */
export function supplierRequestText(input: {
  partner: string; orderId: string | null; pnr: string | null; details: DateChangeDetails;
  travellers: { name: string; ticketNumber: string | null }[];
  segments: Pick<SegmentInput, "airline" | "flightNumber" | "origin" | "destination" | "departLocal">[];
}) {
  const d = input.details;
  const subject = `Exchange request${input.orderId ? ` · order ${input.orderId}` : ""}${input.pnr ? ` · PNR ${input.pnr}` : ""}`;
  const body = [
    `Hello ${input.partner || "team"},`,
    "",
    "Please quote a date change (exchange) on this issued booking.",
    "",
    ...(input.orderId ? [`Order: ${input.orderId}`] : []),
    ...(input.pnr ? [`PNR: ${input.pnr}`] : []),
    "Operation: exchange (date change)",
    "",
    "Travellers:",
    ...input.travellers.map((t) => `- ${t.name}${t.ticketNumber ? `, ticket ${t.ticketNumber}` : ""}`),
    "",
    `Flight to change (${d.label}):`,
    ...input.segments.map((s) => `- ${s.airline}${s.flightNumber} ${s.origin}-${s.destination} ${s.departLocal.replace("T", " ")}`),
    "",
    `New date requested: ${d.newDate} (${FLEXIBILITY_LABEL[d.flexibility].toLowerCase()}; ${TIME_OF_DAY_LABEL[d.timeOfDay].toLowerCase()}).`,
    ...(d.note ? [`Traveller's note: ${d.note}`] : []),
    "",
    "Please confirm eligibility under the fare rules and quote the change fee and fare difference with the flights offered and how long the price holds. Do not process the exchange until we confirm.",
    "",
    "Thank you.",
  ].join("\n");
  return { subject, body };
}
