import type { Metadata } from "next";
import Link from "next/link";
import { PageActions } from "@/components/layout/page-actions";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { airfareIndexGate, indexCoverage, indexRoutes } from "@/lib/airfare-index";
import { routePath } from "@/lib/flight-destinations";
import { WATCHED } from "@/lib/fare-watch";
import { requirePublicService } from "@/lib/publication";
import { getRouteEngine } from "@/lib/route-engine";
import { dayLabel, monthLabel, rwf } from "@/lib/route-insights";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";
import { newest } from "@/lib/sitemap-xml";

/**
 * The Kigali Airfare Index (brief §11.4): what one-way fares from Kigali cost
 * by month of travel, from our own daily checks, with the method and a CSV.
 */

export const revalidate = 3600;

const PATH = "/data/kigali-airfare-index";

export async function generateMetadata(): Promise<Metadata> {
  const [engine, { name }] = await Promise.all([getRouteEngine(), getSite()]);
  const gate = engine.reachable ? airfareIndexGate(engine.routes) : { index: false };
  const routes = engine.reachable ? indexRoutes(engine.routes).length : 0;
  return pageMetadata({
    title: `Kigali Airfare Index: what flights from Kigali cost, month by month | ${name}`,
    absolute: true,
    description: `Lowest and median one-way fares from Kigali by month of travel for ${routes || "each of our"} routes, in Rwandan francs, from our own daily fare checks. Method and CSV download included.`,
    path: PATH,
    photo: "film",
    kicker: "Thrill Rwanda data",
    index: gate.index,
  });
}

export default async function AirfareIndexPage() {
  await requirePublicService("FLIGHT");
  const [engine, site] = await Promise.all([getRouteEngine(), getSite()]);
  const routes = engine.reachable ? indexRoutes(engine.routes) : [];
  const coverage = engine.reachable ? indexCoverage(engine.routes) : null;
  const updated = newest(routes.map((r) => r.stats.lastChecked));
  const pageUrl = new URL(PATH, siteMeta.url).toString();

  const dataset = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Kigali Airfare Index",
    description:
      "Lowest and median one-way economy fares from Kigali (KGL) by destination and month of travel, in Rwandan francs, from Thrill Rwanda's daily fare checks.",
    url: pageUrl,
    creator: { "@type": "Organization", name: site.name, url: siteMeta.url },
    isAccessibleForFree: true,
    // Free to reuse with credit, so journalists and researchers can cite it.
    license: "https://creativecommons.org/licenses/by/4.0/",
    keywords: ["Kigali", "Rwanda", "airfares", "flight prices", "RWF"],
    measurementTechnique: "Daily automated search of one adult, economy, one-way fares; the cheapest offer per departure date is kept.",
    variableMeasured: ["Lowest one-way fare (RWF)", "Median one-way fare (RWF)", "Number of fare checks"],
    ...(coverage ? { temporalCoverage: `${coverage.from}/${coverage.to}` } : {}),
    ...(updated ? { dateModified: updated.toISOString() } : {}),
    spatialCoverage: { "@type": "Place", name: "Kigali International Airport (KGL), Rwanda" },
    distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${pageUrl}.csv` }],
  };

  return (
    <PageShell>
      {routes.length ? <JsonLd data={dataset} /> : null}
      <PageHero
        title="Kigali Airfare Index"
        lede={`What one-way flights from Kigali cost, by route and month, in Rwandan francs. Every figure comes from our own daily fare checks${updated ? `, the latest on ${dayLabel(updated)}` : ""}.${coverage ? ` It covers travel from ${monthLabel(coverage.from)} to ${monthLabel(coverage.to)} on ${routes.length} routes.` : ""}`}
        crumbs={[{ label: "Flights", href: "/flights" }, { label: "Kigali Airfare Index" }]}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <PageActions second={false} />
          <Button href="/flights/cheap-flights-from-kigali" variant="outline" size="lg">This month&apos;s lowest fares</Button>
          {routes.length ? <Button href={`${PATH}.csv`} variant="ghost" size="lg">Download the data (CSV)</Button> : null}
        </div>
      </PageHero>
      <Container className="max-w-4xl py-12 sm:py-16">
        {routes.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <caption className="sr-only">Lowest and median one-way fare from Kigali, by route and month of travel</caption>
              <thead>
                <tr className="border-b border-[var(--line-strong)]">
                  <th scope="col" className="py-2 pr-4 font-semibold">Route</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Travel month</th>
                  <th scope="col" className="py-2 pr-4 text-right font-semibold">Lowest</th>
                  <th scope="col" className="py-2 pr-4 text-right font-semibold">Median</th>
                  <th scope="col" className="py-2 text-right font-semibold">Fares</th>
                </tr>
              </thead>
              <tbody>
                {routes.flatMap((route) =>
                  route.stats.byMonth.map((month, i) => (
                    <tr key={`${route.place.code}-${month.month}`} className="border-b border-[var(--line)]">
                      {i === 0 ? (
                        <th scope="rowgroup" rowSpan={route.stats.byMonth.length} className="py-2 pr-4 align-top font-normal">
                          <Link href={routePath(route.place)} className="underline underline-offset-4">Kigali to {route.place.city}</Link>
                        </th>
                      ) : null}
                      <td className="py-2 pr-4">{monthLabel(month.month)}</td>
                      <td className="tnum py-2 pr-4 text-right">{rwf(month.lowestRwf)}</td>
                      <td className="tnum py-2 pr-4 text-right">{rwf(month.medianRwf)}</td>
                      <td className="tnum py-2 text-right">{month.checks}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-10">The index needs a few more days of fare checks before it can publish monthly figures.</p>
        )}

        <section id="method" className="mt-14 scroll-mt-28">
          <h2 className="text-display-sm">How we collect fares</h2>
          <div className="mt-5 space-y-4 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
            <p>
              Every day our fare check searches one-way, economy fares for one adult from Kigali International Airport (KGL) to each of
              our {WATCHED.length} destinations. Each route is searched for one departure date a day, rotating between 14, 21, 30, 45 and 63
              days ahead, and the cheapest offer for that date is kept with its airline, number of stops and, where the source gives
              it, the journey time from departure to arrival. Stops are counted as the source counts them: a fare with none is a
              direct flight on one flight number, which can still land on the way, so we do not call any flight nonstop.
            </p>
            <p>
              Prices are in Rwandan francs, for one adult, as our fares board and our checkout price the same fare: the cost our
              ticketing supplier charges us, plus our service fee, rounded up to the next 100 francs. A cost in another currency is
              converted at the exchange rate the desk is using now, and the fee is the one we charge now, so an older check is
              shown at today&apos;s fee and rate. A fare we cannot state in francs still counts as a check but is left out of every
              price figure. Fares the desk enters by hand are included as entered.
            </p>
            <p>
              A month in the table is the month of travel, not the month we checked. &ldquo;Lowest&rdquo; is the cheapest fare found for
              any departure date in that month; &ldquo;median&rdquo; is the middle fare of all the checks for that month. We keep 120 days
              of checks. A route appears once it has at least five fares in francs.
            </p>
            <p>
              Fares change by the hour, so these figures describe what we found, not what you will pay today: the price is confirmed
              before you pay. The index is free to reuse with credit to {site.name} under{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener" className="underline underline-offset-4">CC BY 4.0</a>.
              Questions about the data:{" "}
              <a href={`mailto:${site.contact.email}`} className="underline underline-offset-4">{site.contact.email}</a>.
            </p>
          </div>
        </section>
      </Container>
    </PageShell>
  );
}
