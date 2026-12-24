/**
 * Where a client's request stands, in their words rather than the desk's
 * status codes. Shown in My account so nobody has to message to ask.
 * Every step is one the desk really records (EnquiryStatus); nothing here
 * promises a time.
 */
export type EnquiryStatusCode =
  | "NEW"
  | "CONTACTED"
  | "NEEDS_INFORMATION"
  | "QUOTE_SENT"
  | "AWAITING_PAYMENT"
  | "PARTNER_PROCESSING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "REFUNDED"
  | "LOST";

export const PROGRESS_STEPS = [
  { title: "Received", body: "Your request is with the Kigali desk." },
  { title: "Being checked", body: "We are checking dates, prices and availability with suppliers." },
  { title: "Quote sent", body: "Your written quote is ready to review." },
  { title: "Accepted", body: "You accepted the quote; payment is due as it sets out." },
  { title: "With suppliers", body: "Payment is in. Suppliers are confirming each part." },
  { title: "Confirmed", body: "Everything is confirmed, with supplier references." },
  { title: "Completed", body: "Your trip is done. We hope it was a good one." },
] as const;

const STEP: Record<EnquiryStatusCode, number> = {
  NEW: 0,
  CONTACTED: 1,
  NEEDS_INFORMATION: 1,
  QUOTE_SENT: 2,
  AWAITING_PAYMENT: 3,
  PARTNER_PROCESSING: 4,
  CONFIRMED: 5,
  COMPLETED: 6,
  CANCELLED: -1,
  REFUNDED: -1,
  LOST: -1,
};

export type RequestProgress =
  | { closed: false; step: number; label: string; note: string; waitingOnYou: boolean }
  | { closed: true; label: string; note: string };

export function requestProgress(status: EnquiryStatusCode): RequestProgress {
  if (status === "CANCELLED") return { closed: true, label: "Cancelled", note: "This request was cancelled. Ask the desk if you want to start again." };
  if (status === "REFUNDED") return { closed: true, label: "Refunded", note: "This request was refunded. Ask the desk if you need a receipt." };
  if (status === "LOST") return { closed: true, label: "Closed", note: "This request was closed without a booking. Send a new one any time." };
  const step = STEP[status];
  const waitingOnYou = status === "NEEDS_INFORMATION" || status === "QUOTE_SENT" || status === "AWAITING_PAYMENT";
  const note =
    status === "NEEDS_INFORMATION"
      ? "We need something from you to continue. Reply to the desk's message, or contact us if you haven't had one."
      : PROGRESS_STEPS[step].body;
  return { closed: false, step, label: status === "NEEDS_INFORMATION" ? "Waiting for you" : PROGRESS_STEPS[step].title, note, waitingOnYou };
}
