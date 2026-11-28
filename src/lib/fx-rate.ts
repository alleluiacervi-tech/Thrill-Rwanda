import "server-only";
import { db } from "@/lib/db";
import { marketQuotes, pickMarketRate } from "@/lib/fx-market";

export type RateRefresh =
  | { status: "updated"; rate: number; previous: number | null; sources: string[] }
  | { status: "skipped"; reason: string };

/**
 * Saves the market dollar to franc rate when Admin → Flight fares follows the
 * market. Unchanged rates are restamped, so the 72-hour freshness rule holds
 * while the feeds keep answering. Throws when the feeds give no usable rate,
 * so the worker heartbeat shows the failure in the admin.
 */
export async function refreshMarketRate(now = new Date(), force = false): Promise<RateRefresh> {
  const settings = await db.siteSettings.findUnique({ where: { id: 1 }, select: { flightRateAuto: true, flightUsdRwf: true } });
  if (!force && settings && !settings.flightRateAuto) return { status: "skipped", reason: "The desk sets the rate by hand." };
  const decision = pickMarketRate(await marketQuotes(), settings?.flightUsdRwf ?? null);
  if (!decision.ok) throw new Error(decision.reason);
  const data = { flightUsdRwf: decision.rate, flightRateSetAt: now, flightRateSource: decision.sources.join(" + ") };
  await db.siteSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  return { status: "updated", rate: decision.rate, previous: settings?.flightUsdRwf ?? null, sources: decision.sources };
}
