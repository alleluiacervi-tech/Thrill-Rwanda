import { label } from "@/lib/enquiry-workflow";
import { isJourneyKey, JOURNEY_LABELS } from "@/lib/journey-requests";

/**
 * The desk's own words for what the database stores. Staff read these, so
 * they describe what is happening rather than name a system state.
 */
export const STAGE_WORDS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "In conversation",
  NEEDS_INFORMATION: "Waiting for details",
  QUOTE_SENT: "Quote sent",
  AWAITING_PAYMENT: "Waiting for payment",
  PARTNER_PROCESSING: "Being arranged",
  CONFIRMED: "Confirmed",
  COMPLETED: "Finished",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  LOST: "Did not go ahead",
};

export const SERVICE_WORDS: Record<string, string> = {
  GENERAL: "General question",
  FLIGHT: "Flight",
  TRIP: "Trip",
  STAY: "Place to stay",
  TRANSPORT: "Transfer or car",
  GROUP: "Group or school",
  EVENT: "Wedding or event",
};

export const SOURCE_WORDS: Record<string, string> = {
  WEBSITE: "Website",
  WHATSAPP: "WhatsApp",
  PHONE: "Phone call",
  REFERRAL: "Recommended by someone",
  SOCIAL: "Social media",
  CAMPAIGN: "Campaign",
  OUTREACH: "We contacted them",
};

export const stageWord = (status: string) => STAGE_WORDS[status] ?? label(status);
export const serviceWord = (service: string) => SERVICE_WORDS[service] ?? label(service);
export const sourceWord = (source: string) => SOURCE_WORDS[source] ?? label(source);

/** The path of a request that goes well. Waiting for details counts as the conversation. */
export const PATH = ["NEW", "CONTACTED", "QUOTE_SENT", "AWAITING_PAYMENT", "PARTNER_PROCESSING", "CONFIRMED", "COMPLETED"] as const;
export const pathIndex = (status: string) =>
  PATH.indexOf((status === "NEEDS_INFORMATION" ? "CONTACTED" : status) as (typeof PATH)[number]);

/** What to do next, in one sentence. */
export const NEXT_STEP: Record<string, string> = {
  NEW: "Contact the client, then change the stage to “In conversation”.",
  CONTACTED: "When you know what they want, write a quote below.",
  NEEDS_INFORMATION: "Ask for the missing details, then write a quote below.",
  QUOTE_SENT: "Follow up on the quote. When the client says yes, record it under Quotes.",
  AWAITING_PAYMENT: "Wait for the payment. Finance records it under Payments and costs.",
  PARTNER_PROCESSING: "Confirm every part with the suppliers, then record the confirmations.",
  CONFIRMED: "Everything is confirmed. Check in with the client before they travel.",
  COMPLETED: "This trip is finished. Nothing more to do.",
  CANCELLED: "This request was cancelled.",
  REFUNDED: "The client was refunded. Nothing more to do.",
  LOST: "This request did not go ahead. Nothing more to do.",
};

const ANSWER_LABELS: Record<string, string> = {
  journey: "Kind of trip",
  message: "What they wrote",
  adults: "Adults",
  children: "Children",
  origin: "Flying from",
  destination: "Going to",
  departureDate: "Leaving on",
  returnDate: "Coming back on",
  tripType: "Ticket type",
  cabin: "Cabin",
  pickup: "Pick up",
  dropoff: "Drop off",
  startDate: "Start date",
  endDate: "End date",
  budget: "Budget",
  demo: "Sample record",
};

/** A stored question as a readable label. */
export const answerLabel = (key: string) =>
  ANSWER_LABELS[key] ?? label(key.replace(/([A-Z])/g, " $1").replaceAll("_", " ").trim());

const day = /^\d{4}-\d{2}-\d{2}$/;
/** A stored answer as people would say it: no true/false, no codes, no brackets. */
export function answerText(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map((v) => answerText("", v)).filter(Boolean).join(typeof value[0] === "object" ? "\n" : ", ");
  if (typeof value === "object")
    return Object.entries(value)
      .map(([k, v]) => [answerLabel(k), answerText(k, v)])
      .filter(([, text]) => text)
      .map(([name, text]) => `${name}: ${text}`)
      .join(" · ");
  const text = String(value);
  if (key === "journey" && isJourneyKey(text)) return JOURNEY_LABELS[text];
  if (day.test(text)) {
    const date = new Date(`${text}T12:00:00Z`);
    if (!Number.isNaN(date.getTime()))
      return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  }
  // A stored code such as ROUND_TRIP. Airport codes and other short capitals stay as they are.
  return /^[A-Z]{2,}(_[A-Z]+)+$/.test(text) || (/^[A-Z]{5,}$/.test(text) && key !== "") ? label(text) : text;
}
