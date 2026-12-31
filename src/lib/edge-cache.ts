/**
 * Which responses Cloudflare may keep at its edge, so a visitor in Kigali gets
 * a page from Cloudflare's nearby data centre instead of waiting for the
 * server in Frankfurt.
 *
 * Only public pages for visitors who are not signed in. The page HTML is the
 * same for every such visitor: sign-in state, the display currency and the
 * WhatsApp message are all filled in by the browser. Anything personal,
 * transactional or private (accounts, dashboards, checkout, payment, the
 * flight shop's results, every API) is never marked.
 *
 * The mark is the `Cloudflare-CDN-Cache-Control` header, which only Cloudflare
 * reads (browsers still revalidate every time), together with a Cache Rule
 * in the Cloudflare dashboard (docs/VPS_DEPLOYMENT.md). A response without the
 * mark is never cached, so the default is safe.
 */

/** Seconds a page may be served from the edge before Cloudflare asks again, and how long a stale copy may cover a slow server. */
export const EDGE_TTL = 120;
export const EDGE_STALE = 600;

const PRIVATE = /^\/(api|admin|account|provider|staff|checkout|pay|payments|sign-in|sign-up|forgot-password|reset-password|suspended|soft-launch|fare-alerts|newsletter|flights\/book)(\/|$)/;

export function edgeCacheable(input: {
  method: string;
  pathname: string;
  signedIn: boolean;
  privatePreview: boolean;
  /**
   * A client-side navigation (RSC payload). Its content depends on request headers Cloudflare does not key on.
   * Next usually hides these markers from middleware, so the Cloudflare rule excludes them too (docs/VPS_DEPLOYMENT.md).
   */
  rsc?: boolean;
}): boolean {
  if (input.method !== "GET" && input.method !== "HEAD") return false;
  if (input.rsc) return false;
  if (input.signedIn || input.privatePreview) return false;
  if (PRIVATE.test(input.pathname)) return false;
  // Files (robots, icons, feeds) carry their own caching.
  if (/\.[a-zA-Z0-9]+$/.test(input.pathname)) return false;
  return true;
}

export const EDGE_CACHE_HEADER = `max-age=${EDGE_TTL}, stale-while-revalidate=${EDGE_STALE}`;
