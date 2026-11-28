/**
 * The market dollar-to-franc rate for online flight prices, read from two
 * independent public feeds. Prices on the site are converted from the rate
 * saved in Admin → Flight fares; with "follow the market" on, the hourly job
 * (src/app/api/cron/fx-rate) keeps that rate current, so prices follow.
 *
 * Bad data must never reach a price: the feeds have to agree, the rate has to
 * be plausible and it may not jump too far in one step. Otherwise the saved
 * rate stays, and after 72 hours without an update online booking pauses.
 */

export type MarketQuote = { source: string; rate: number; asOf: string };

/** Francs per dollar outside this range is a broken feed, not a market. */
const MIN_RATE = 500;
const MAX_RATE = 10_000;
/** The two feeds may differ by this much at most. */
export const MAX_SPREAD = 0.02;
/** A single update may move the saved rate by this much at most. */
export const MAX_STEP = 0.1;

export type RateDecision = { ok: true; rate: number; sources: string[] } | { ok: false; reason: string };

/**
 * The rate to save: the higher of the quotes, rounded up to a whole franc, so
 * rate movement does not eat the margin. Needs one plausible quote, and both
 * to agree when both answered.
 */
export function pickMarketRate(quotes: MarketQuote[], previous: number | null): RateDecision {
  const usable = quotes.filter((q) => Number.isFinite(q.rate) && q.rate >= MIN_RATE && q.rate <= MAX_RATE);
  if (!usable.length) return { ok: false, reason: "No rate feed answered with a plausible dollar to franc rate." };
  const rates = usable.map((q) => q.rate);
  const high = Math.max(...rates);
  const low = Math.min(...rates);
  if ((high - low) / low > MAX_SPREAD) {
    return { ok: false, reason: `The rate feeds disagree (${low.toFixed(2)} and ${high.toFixed(2)} francs per dollar), so the saved rate stays.` };
  }
  const rate = Math.ceil(high);
  if (previous && Math.abs(rate - previous) / previous > MAX_STEP) {
    return { ok: false, reason: `The market rate ${rate} is more than ${MAX_STEP * 100}% from the saved ${previous}. Check it and save it by hand if it is right.` };
  }
  return { ok: true, rate, sources: usable.map((q) => q.source) };
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000), headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}

/** ExchangeRate-API's open feed, updated daily. */
async function exchangeRateApi(): Promise<MarketQuote | null> {
  const body = (await getJson("https://open.er-api.com/v6/latest/USD")) as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string };
  const rate = body.result === "success" ? body.rates?.RWF : undefined;
  return typeof rate === "number" ? { source: "ExchangeRate-API", rate, asOf: body.time_last_update_utc ?? "" } : null;
}

/** The open currency-api, from its two mirrors. */
async function currencyApi(): Promise<MarketQuote | null> {
  for (const url of ["https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json", "https://latest.currency-api.pages.dev/v1/currencies/usd.json"]) {
    try {
      const body = (await getJson(url)) as { date?: string; usd?: Record<string, number> };
      const rate = body.usd?.rwf;
      if (typeof rate === "number") return { source: "currency-api", rate, asOf: body.date ?? "" };
    } catch {
      // Try the other mirror.
    }
  }
  return null;
}

/** Both feeds, read side by side; one failing leaves the other. */
export async function marketQuotes(): Promise<MarketQuote[]> {
  const results = await Promise.allSettled([exchangeRateApi(), currencyApi()]);
  return results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
}
