import "server-only";
import { unstable_cache } from "next/cache";
import { DISPLAY_CURRENCIES, type Rates } from "@/lib/currency/display";

/**
 * Daily reference rates for showing guide prices in a visitor's currency
 * (src/lib/currency/display.ts). From ExchangeRate-API's open endpoint, which
 * needs no key, updates once a day and asks for a credit link wherever its
 * rates are shown (the currency picker carries it). Never used to charge:
 * payments use the amount in the price's own currency.
 */

const SOURCE = "https://open.er-api.com/v6/latest/USD";
export const RATES_CREDIT = { label: "Rates by Exchange Rate API", url: "https://www.exchangerate-api.com" } as const;

export type RateSheet = { rates: Rates; updatedAt: string };

async function fetchRates(): Promise<RateSheet | null> {
  try {
    const res = await fetch(SOURCE, { signal: AbortSignal.timeout(8_000), cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string; rates?: Record<string, unknown>; time_last_update_unix?: number };
    if (json.result !== "success" || !json.rates) return null;
    const rates: Rates = {};
    for (const code of DISPLAY_CURRENCIES) {
      const value = json.rates[code];
      if (typeof value === "number" && Number.isFinite(value) && value > 0) rates[code] = value;
    }
    // Without the franc most of our prices cannot be converted; better to show none.
    if (!rates.RWF) return null;
    return {
      rates,
      updatedAt: new Date((json.time_last_update_unix ?? Date.now() / 1000) * 1000).toISOString(),
    };
  } catch {
    return null;
  }
}

/** Today's sheet, cached for six hours across requests. Null when the source is unreachable. */
export const getRateSheet = unstable_cache(fetchRates, ["display-rates-v1"], { revalidate: 6 * 3600 });
