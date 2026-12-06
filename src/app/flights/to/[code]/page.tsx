import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Plane } from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { breadcrumbJsonLd, JsonLd } from "@/components/seo/json-ld";
import { Container, Eyebrow, SectionHead } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { QuickAsk } from "@/components/booking/quick-ask";
import { TrustStrip } from "@/components/booking/trust-strip";
import { TourCard } from "@/components/cards/listing-cards";
import { listTours } from "@/lib/catalogue";
import { getFareBoard } from "@/lib/fare-board";
import { allDestinations } from "@/lib/flight-destinations";
import { countryName } from "@/lib/flight-geography";
import { requirePublicService } from "@/lib/publication";
import { readRouteObservations } from "@/lib/route-observations";
import { assessStoredRoute } from "@/lib/route-quality";
import { canonicalPath } from "@/lib/search-visibility";

/**
 * One page per popular route from Kigali: the page a traveller lands on when
 * they search "flights Kigali to Nairobi". Recent fares when the fare check
 * has them, the search filled in with the route, a fare alert for early
 * planners, and the trips that make the flight worth taking.
 */

export const revalidate = 3600;

const placeFor = (code: string) => allDestinations.find((d) => d.code === code.toUpperCase());

export function generateStaticParams() {
  return allDestinations.map((d) => ({ code: d.code.toLowerCase() }));
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const place = placeFor((await params).code);
  if (!place) return {};
  const canonical = canonicalPath(`/flights/to/${place.code.toLowerCase()}`);
  const read = await readRouteObservations();
  const gate = read.reachable ? assessStoredRoute(place.city, place.code, read.byDestination.get(place.code) ?? []) : null;
  return {
    title: `Flights from Kigali to ${place.city}`,
    description: gate
      ? `Stored fare-check observations for Kigali to ${place.city}: ${gate.observations} in the last 60 days. The desk checks a fare for your dates before you pay.`
      : `Fares between Kigali and ${place.city}, ${countryName(place.country)}. Prices from the fare check are shown when one is stored; otherwise the desk checks your dates.`,
    alternates: { canonical },
    openGraph: { url: canonical },
    ...(gate && !gate.index ? { robots: { index: false, follow: true } } : {}),
  };
}

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function RoutePage({ params }: { params: Promise<{ code: string }> }) {
  await requirePublicService("FLIGHT");
  const place = placeFor((await params).code);
  if (!place) notFound();
  const [board, tours, read] = await Promise.all([getFareBoard(), listTours(), readRouteObservations()]);
  const gate = read.reachable ? assessStoredRoute(place.city, place.code, read.byDestination.get(place.code) ?? []) : null;
  const fares = [...board.cheap, ...board.deals]
    .filter((f) => f.place.code === place.code)
    .filter((f, i, all) => all.findIndex((g) => g.date === f.date && g.price === f.price) === i)
    .slice(0, 6);
  const search = `/flights?to=${place.code}#flight-request`;
  const trips = tours.filter((t) => t.collection !== "TEMBERA").slice(0, 3);
  const others = allDestinations.filter((d) => d.code !== place.code).slice(0, 12);

  return (
    <PageShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { label: "Flights", href: "/flights" },
          { label: place.city, href: `/flights/to/${place.code.toLowerCase()}` },
        ])}
      />
      <section className="on-dark relative overflow-hidden bg-[#061a13] py-14 sm:py-20">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "radial-gradient(50% 70% at 85% 30%, rgb(47 128 96 / 0.35), transparent 70%)" }}
        />
        <Container wide className="relative">
          <Breadcrumbs items={[{ label: "Flights", href: "/flights" }, { label: place.city }]} className="mb-6 text-white/80" />
          <Eyebrow className="text-sun-300">Air tickets · Kigali travel desk</Eyebrow>
          <h1 className="mt-3 max-w-[18ch] text-display text-white">
            Kigali to <em className="text-sun-400">{place.city}</em>
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/85">
            Flights between Kigali (KGL) and {place.city} ({place.code}), {countryName(place.country)}. Our desk compares
            the airlines for your dates and handles any change after you book.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button href={search} variant="accent" size="lg" data-service="FLIGHT" data-placement="SERVICE_REQUEST">
              <Plane className="size-4" aria-hidden />
              Search Kigali to {place.city}
            </Button>
          </div>
        </Container>
      </section>

      <Container wide className="grid gap-12 py-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <div className="min-w-0">
          <Eyebrow>{fares.length ? "Recent fares" : "Fares"}</Eyebrow>
          <h2 className="mt-3 text-display-sm">
            {fares.length ? <>What it has cost <em>recently</em></> : <>Fares checked <em>for your dates</em></>}
          </h2>
          {fares.length ? (
            <>
              <ul className="mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {fares.map((f) => (
                  <li key={`${f.date}-${f.price}`}>
                    <Link
                      href={`/flights?from=KGL&to=${place.code}&depart=${f.date}#flight-request`}
                      className="group flex items-center justify-between gap-4 py-4"
                      data-service="FLIGHT"
                      data-placement="SERVICE_REQUEST"
                    >
                      <span>
                        <span className="block font-semibold">{day(f.date)}</span>
                        <span className="text-sm text-[var(--ink-faint)]">
                          {f.airline}
                          {` · ${f.stops === 0 ? "Nonstop" : `${f.stops} ${f.stops === 1 ? "stop" : "stops"}`}`}
                          {f.note ? ` · ${f.note}` : ""}
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="tnum font-display text-xl text-forest-800">{f.price}</span>
                        <ArrowRight className="size-4 text-forest-700 transition-transform group-hover:translate-x-1" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-[var(--ink-faint)]">
                One adult, economy, one way, found by our fare check. Fares change often; the price is confirmed before you pay.
              </p>
            </>
          ) : (
            <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
              Tell us your dates and the desk compares the airlines on this route, then sends you the options in writing
              with the time each price holds until.
            </p>
          )}
          <TrustStrip flights className="mt-8" />
          {gate ? (
            <section className="mt-10" aria-label="Stored fare observations">
              <h2 className="text-lg">What the fare check has stored</h2>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">{gate.copy}</p>
            </section>
          ) : null}
        </div>

        <aside className="rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-6 shadow-[var(--shadow-lift)] lg:self-start">
          <QuickAsk
            service="FLIGHT"
            journey="FLIGHT"
            subject={`Fare alert: Kigali to ${place.city}`}
            title="Get a fare alert"
            intro={`Tell us when you want to fly. We message you when a good fare to ${place.city} comes up.`}
          />
        </aside>
      </Container>

      {trips.length ? (
        <section className="border-t border-[var(--line)] bg-bone-100 py-16">
          <Container wide>
            <SectionHead
              eyebrow="While you are in Rwanda"
              title={
                <>
                  Make the trip <em>worth the flight</em>
                </>
              }
              lede="Gorillas, the Big Five and Lake Kivu, planned around your flights by the same desk."
            />
            <div className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((t) => (
                <TourCard key={t.slug} tour={t} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <Container wide className="py-14">
        <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">Other routes from Kigali</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {others.map((d) => (
            <li key={d.code}>
              <Link
                href={`/flights/to/${d.code.toLowerCase()}`}
                className="inline-flex rounded-full border border-[var(--line-strong)] px-4 py-2 text-sm hover:border-forest-700"
              >
                {d.city}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </PageShell>
  );
}
