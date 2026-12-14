/**
 * Marketing measurement, in the browser only.
 *
 * Google Analytics and the Meta pixel load only when their IDs are set
 * (NEXT_PUBLIC_GA_ID, NEXT_PUBLIC_META_PIXEL_ID) and only after the visitor
 * accepts analytics cookies (components/layout/analytics.tsx). Until then
 * `track` does nothing, so calling it is always safe.
 *
 * The events (search brief §13), each sent with the page the visit began on
 * as `landing_page`, so leads and sales can be traced to the page that won them:
 *  - whatsapp_click, call_click: a visitor opened WhatsApp or dialled the desk (any link, sitewide)
 *  - quote_start: a visitor began filling in the request form (once per page view)
 *  - quote_submit: a request reached the desk (quick ask, trip, event or flight form)
 *  - flight_search: a flight search was run
 *  - flight_payment_start: a traveller started paying for a ticket
 *  - booking_complete: money arrived for a booking (not sent from the browser yet: the
 *    payment pages are never measured, so this needs a server-side Measurement Protocol call)
 */

type Gtag = (...args: unknown[]) => void;
type Fbq = (...args: unknown[]) => void;

export type TrackEvent =
  | "whatsapp_click"
  | "call_click"
  | "quote_start"
  | "quote_submit"
  | "flight_search"
  | "flight_payment_start"
  | "booking_complete";

/** Meta's standard event names, so ads can optimise for them. */
const META: Record<TrackEvent, string> = {
  whatsapp_click: "Contact",
  call_click: "Contact",
  quote_start: "ViewContent",
  quote_submit: "Lead",
  flight_search: "Search",
  flight_payment_start: "InitiateCheckout",
  booking_complete: "Purchase",
};

const LANDING_KEY = "thrill:landing-page";

/** The first page of this visit (path only, never a query: no personal data in analytics). */
export function landingPage() {
  try {
    const stored = window.sessionStorage.getItem(LANDING_KEY);
    if (stored) return stored;
    window.sessionStorage.setItem(LANDING_KEY, window.location.pathname);
  } catch {
    // Without storage, the current page stands in for the landing page.
  }
  return window.location.pathname;
}

export function track(event: TrackEvent, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { gtag?: Gtag; fbq?: Fbq };
  const withLanding = { ...params, landing_page: landingPage(), page_path: window.location.pathname };
  try {
    w.gtag?.("event", event, withLanding);
    w.fbq?.("track", META[event], withLanding);
  } catch {
    // Measurement must never break a booking.
  }
}

/** The event a click on this link is, if any: the sitewide WhatsApp and phone links. */
export function contactEvent(href: string | null): TrackEvent | null {
  if (!href) return null;
  if (href.startsWith("tel:")) return "call_click";
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//.test(href)) return "whatsapp_click";
  return null;
}
