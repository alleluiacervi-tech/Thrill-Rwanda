import { cookies, headers } from "next/headers";
import { CURRENCY_COOKIE, currencyForCountry, isDisplayCurrency } from "@/lib/currency/display";
import { getRateSheet } from "@/lib/currency/rates";

export const dynamic = "force-dynamic";

/**
 * The visitor's display currency and today's rates. Asked by the browser after
 * the page loads, so pages themselves stay the same for everyone (and can be
 * cached). The country comes from Cloudflare (CF-IPCountry) or Vercel; a
 * currency the visitor chose in the footer wins.
 */
export async function GET() {
  const [h, jar, sheet] = await Promise.all([headers(), cookies(), getRateSheet()]);
  const country = h.get("cf-ipcountry") ?? h.get("x-vercel-ip-country") ?? null;
  const chosen = jar.get(CURRENCY_COOKIE)?.value;
  const currency = isDisplayCurrency(chosen) ? chosen : currencyForCountry(country);
  return Response.json(
    {
      currency,
      chosen: isDisplayCurrency(chosen),
      country: country && /^[A-Z]{2}$/.test(country) ? country : null,
      rates: sheet?.rates ?? null,
      updatedAt: sheet?.updatedAt ?? null,
    },
    { headers: { "cache-control": "private, no-store", vary: "cookie" } },
  );
}
