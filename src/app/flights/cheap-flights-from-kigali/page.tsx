import type { Metadata } from "next";
import { CurrencyNote } from "@/components/currency/currency-note";
import { LocalPrice } from "@/components/currency/local-price";
import Link from "next/link";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { dealRows, dealsHubGate } from "@/lib/airfare-index";
import { DIRECT_NOTE, fareStopsCell } from "@/lib/fare-stops";
import { routePath } from "@/lib/flight-destinations";
import { countryName } from "@/lib/flight-geography";
import { requirePublicService } from "@/lib/publication";
import { getRouteEngine } from "@/lib/route-engine";
import { dayLabel, rwf } from "@/lib/route-insights";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";

/**
 * The deals hub (brief §6.3): the lowest fare our daily check found on each
 * route in the last 30 days, in francs. Indexable once enough routes have one.
 */

export const revalidate = 3600;

const monthNow = () => new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Africa/Kigali" });

export async function generateMetadata(): Promise<Metadata> {
  const [engine, { name }] = await Promise.all([getRouteEngine(), getSite()]);
  const rows = engine.reachable ? dealRows(engine.routes) : [];
  const gate = engine.reachable ? dealsHubGate(engine.routes) : { index: false };
  const cheapest = rows[0];
  return pageMetadata({
    title: `Cheap flights from Kigali: lowest fares in RWF (${monthNow()}) | ${name}`,
    absolute: true,
    description: cheapest
      ? `The lowest one-way fare we found from Kigali in the last 30 days was ${rwf(cheapest.lowest)} to ${cheapest.route.place.city}. Lowest fares for ${rows.length} routes, in francs, checked daily.`
      : "The lowest one-way fares from Kigali our daily check finds on each route, in Rwandan francs.",
    path: "/flights/cheap-flights-from-kigali",
    photo: "film",
    kicker: "Flights from Kigali",
    index: gate.index,
  });
}

export default async function CheapFlightsPage() {
  await requirePublicService("FLIGHT");
  const engine = await getRouteEngine();
  const rows = engine.reachable ? dealRows(engine.routes) : [];
  const cheapest = rows[0];

  return (
    <PageShell>
      <Container wide className="py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Flights", href: "/flights" }, { label: "Cheap flights from Kigali" }]} className="mb-6" />
        <h1 className="text-display">Cheap flights from Kigali</h1>
        <p className="mt-4 max-w-3xl text-lg text-[var(--ink-muted)]">
          {cheapest
            ? `The cheapest one-way fare our daily check found from Kigali in the last 30 days was ${rwf(cheapest.lowest)} to ${cheapest.route.place.city}, on ${cheapest.airline}, checked ${dayLabel(cheapest.checkedAt)}. Below is the lowest fare we found on each of ${rows.length} routes, in Rwandan francs, one adult, economy, one way.`
            : "Our daily fare check has not stored enough fares in francs to list yet. Tell us where you are flying and the desk compares the airlines for your dates."}
        </p>

        {rows.length ? (
          <h2 className="mt-10 text-xl">Lowest fare on each route, last 30 days</h2>
        ) : null}
        {rows.length ? (
          <div className="mt-4 overflow-x-auto">
            <CurrencyNote charge="RWF" className="mb-3 text-[var(--ink-muted)]" />
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">Lowest one-way fare from Kigali per destination, last 30 days</caption>
              <thead>
                <tr className="border-b border-[var(--line-strong)]">
                  <th scope="col" className="py-2 pr-4 font-semibold">From Kigali to</th>
                  <th scope="col" className="py-2 pr-4 text-right font-semibold">Lowest fare</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Airline</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Stops</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Checked</th>
                  <th scope="col" className="py-2 text-right font-semibold">30-day median</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.route.place.code} className="border-b border-[var(--line)]">
                    <th scope="row" className="py-3 pr-4 font-normal">
                      <Link href={routePath(row.route.place)} className="font-semibold underline underline-offset-4">
                        {row.route.place.city}
                      </Link>
                      <span className="block text-xs text-[var(--ink-faint)]">{countryName(row.route.place.country)} · {row.route.place.code}</span>
                    </th>
                    <td className="tnum py-3 pr-4 text-right font-semibold"><LocalPrice amount={row.lowest} currency="RWF" label={rwf(row.lowest)} /></td>
                    <td className="py-3 pr-4">{row.airline || "—"}</td>
                    <td className="py-3 pr-4">{fareStopsCell(row.stops)}</td>
                    <td className="py-3 pr-4">{dayLabel(row.checkedAt)}</td>
                    <td className="tnum py-3 text-right">{row.median !== null ? <LocalPrice amount={row.median} currency="RWF" label={rwf(row.median)} /> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <p className="mt-6 max-w-3xl text-sm text-[var(--ink-faint)]">
          Fares change daily and are confirmed before you pay. These are the lowest we found for one departure date at a time,
          not every date.{rows.some((row) => row.stops === 0) ? ` ${DIRECT_NOTE}` : ""}{" "}
          <Link href="/data/kigali-airfare-index#method" className="underline underline-offset-4">How we collect fares</Link> ·{" "}
          <Link href="/data/kigali-airfare-index" className="underline underline-offset-4">Kigali Airfare Index</Link>
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button href="/flights">Search flights</Button>
        </div>
      </Container>
    </PageShell>
  );
}
