import { formatQuoteMoney } from "@/lib/quote-rules";
import { factorFor } from "@/lib/fxport/mapping";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { parseShopSearch } from "@/lib/flight-shop-rules";
import { dayPrices, retailFlightPrice, shopAvailability } from "@/lib/flight-shop";
import { getCurrentUser } from "@/lib/session";

// The results page's price strip: the lowest total for the same trip on the
// three days either side, priced exactly as the results are. Loaded after the
// results, so it never slows them.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const none = Response.json({ days: [] }, { headers: { "cache-control": "no-store" } });
  const query = Object.fromEntries(new URL(request.url).searchParams);
  // Invented prices to review the strip locally (?fares=sample); never in production.
  if (process.env.NODE_ENV !== "production" && query.fares === "sample") {
    const parsed = parseShopSearch(query, todayInRwanda());
    if (!parsed.ok) return none;
    const prices = [642_500, 611_900, 598_200, null, 578_300, 655_000, 703_100];
    return Response.json({ days: [-3, -2, -1, 1, 2, 3].map((d, i) => {
      const depart = new Date(Date.parse(`${parsed.search.depart}T12:00:00Z`) + d * 86_400_000).toISOString().slice(0, 10);
      const amount = prices[i < 3 ? i : i + 1];
      return { depart, price: amount ? formatQuoteMoney(amount, "RWF") : null, amount };
    }) });
  }
  const shop = await shopAvailability(await getCurrentUser());
  if (!shop.open) return none;
  const parsed = parseShopSearch(query, todayInRwanda());
  if (!parsed.ok) return none;
  const party = parsed.search.adults + parsed.search.children + parsed.search.infants;
  const charged = shop.config.provider === "fxport" && shop.mode === "live" && !shop.missing.length;
  const days = await dayPrices(shop.config, parsed.search, todayInRwanda(), (fare) => !charged || !!retailFlightPrice(shop.config, fare, 1, shop.pricing));
  return Response.json({
    days: days.map((day) => {
      if (day.totalMinor === null || !day.currency) return { depart: day.depart, return: day.return, price: null, amount: null };
      const fare = { totalMinor: day.totalMinor, currency: day.currency };
      const retail = retailFlightPrice(shop.config, fare, party, shop.pricing);
      const amount = retail ? retail.totalRwf : fare.totalMinor / factorFor(fare.currency);
      const price = retail ? formatQuoteMoney(retail.totalRwf, "RWF") : new Intl.NumberFormat("en-RW", { style: "currency", currency: fare.currency }).format(amount);
      return { depart: day.depart, return: day.return, price, amount };
    }),
  }, { headers: { "cache-control": "private, max-age=300" } });
}
