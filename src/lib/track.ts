/**
 * Marketing measurement, in the browser only.
 *
 * Google Analytics and the Meta pixel load only when their IDs are set
 * (NEXT_PUBLIC_GA_ID, NEXT_PUBLIC_META_PIXEL_ID) and only after the visitor
 * accepts analytics cookies (components/layout/analytics.tsx). Until then
 * `track` does nothing, so calling it is always safe.
 *
 * The three events that matter for sales:
 *  - quick_ask_sent: a quick request reached the desk (a lead)
 *  - whatsapp_open: a visitor opened WhatsApp to talk to the desk (a lead)
 *  - deposit_paid: money arrived for a booking (a sale)
 */

type Gtag = (...args: unknown[]) => void;
type Fbq = (...args: unknown[]) => void;

export type TrackEvent = "quick_ask_sent" | "whatsapp_open" | "deposit_paid" | "booking_started";

/** Meta's standard event names, so ads can optimise for them. */
const META: Record<TrackEvent, string> = {
  quick_ask_sent: "Lead",
  whatsapp_open: "Contact",
  deposit_paid: "Purchase",
  booking_started: "InitiateCheckout",
};

export function track(event: TrackEvent, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { gtag?: Gtag; fbq?: Fbq };
  try {
    w.gtag?.("event", event, params);
    w.fbq?.("track", META[event], params);
  } catch {
    // Measurement must never break a booking.
  }
}
