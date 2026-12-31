import { createSign } from "node:crypto";
import { site } from "@/lib/site";

/**
 * Google Search Console: resubmits the sitemaps after the site changes, so
 * Google re-reads them soon instead of on its own schedule. Google no longer
 * takes sitemap pings or IndexNow, and its Indexing API is only for job posts
 * and live streams, so a submit through the Search Console API is the
 * supported way to tell it.
 *
 * Needs a Google Cloud service account with the Search Console API enabled,
 * added in Search Console → Settings → Users and permissions as an Owner:
 *
 *   GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL  the service account's email
 *   GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY   its private key (PEM; "\n" escapes are fine)
 *   GOOGLE_SEARCH_CONSOLE_PROPERTY      optional; defaults to sc-domain:<site host>
 *                                       (the domain property, verified by DNS)
 *
 * Unset, nothing is sent. Never throws: a submit must not fail a save.
 */

const SCOPE = "https://www.googleapis.com/auth/webmasters";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

type Credentials = { clientEmail: string; privateKey: string; property: string };

export function searchConsoleCredentials(env: Record<string, string | undefined> = process.env): Credentials | null {
  const clientEmail = env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL?.trim();
  const privateKey = env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!clientEmail || !privateKey?.includes("PRIVATE KEY")) return null;
  const property = env.GOOGLE_SEARCH_CONSOLE_PROPERTY?.trim() || `sc-domain:${new URL(site.url).hostname.replace(/^www\./, "")}`;
  return { clientEmail, privateKey, property };
}

const base64url = (value: string | Buffer) => Buffer.from(value).toString("base64url");

/** A signed JWT assertion for the OAuth token exchange (RFC 7523). */
export function serviceAccountAssertion(credentials: Pick<Credentials, "clientEmail" | "privateKey">, now = Date.now()) {
  const issued = Math.floor(now / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({ iss: credentials.clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: issued, exp: issued + 3600 }),
  );
  const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(credentials.privateKey);
  return `${header}.${claims}.${base64url(signature)}`;
}

async function accessToken(credentials: Credentials): Promise<string | null> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: serviceAccountAssertion(credentials),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { access_token?: string } | null;
  return json?.access_token ?? null;
}

export type SearchConsoleResult =
  | { sent: false; reason: "no-credentials" | "no-token" }
  | { sent: true; submitted: string[]; failed: string[] };

/** Resubmits these sitemap URLs (absolute) to the Search Console property. */
export async function submitSitemaps(sitemaps: string[]): Promise<SearchConsoleResult> {
  const credentials = searchConsoleCredentials();
  if (!credentials) return { sent: false, reason: "no-credentials" };
  try {
    const token = await accessToken(credentials);
    if (!token) return { sent: false, reason: "no-token" };
    const property = encodeURIComponent(credentials.property);
    const outcomes = await Promise.all(
      sitemaps.map(async (sitemap) => {
        const res = await fetch(
          `https://www.googleapis.com/webmasters/v3/sites/${property}/sitemaps/${encodeURIComponent(sitemap)}`,
          { method: "PUT", headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) },
        ).catch(() => null);
        return { sitemap, ok: !!res?.ok };
      }),
    );
    return {
      sent: true,
      submitted: outcomes.filter((o) => o.ok).map((o) => o.sitemap),
      failed: outcomes.filter((o) => !o.ok).map((o) => o.sitemap),
    };
  } catch {
    return { sent: false, reason: "no-token" };
  }
}
