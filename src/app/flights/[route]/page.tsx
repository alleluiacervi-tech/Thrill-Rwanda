import type { Metadata } from "next";
import { CurrencyNote } from "@/components/currency/currency-note";
import { LocalPrice } from "@/components/currency/local-price";
import { cn } from "@/lib/utils";
import { FareAlertForm } from "@/components/booking/fare-alert-form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Car, Plane } from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Container, Eyebrow, SectionHead } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { QuickAsk } from "@/components/booking/quick-ask";
import { TrustStrip } from "@/components/booking/trust-strip";
import { TourCard } from "@/components/cards/listing-cards";
import { listTours } from "@/lib/catalogue";
import { getFareBoard } from "@/lib/fare-board";
import { DIRECT_NOTE, fareStopsCell } from "@/lib/fare-stops";
import { allDestinations, arrivalAirports, nearestRoutes, placeForRouteSlug, routePath } from "@/lib/flight-destinations";
import { countryName } from "@/lib/flight-geography";
import { flightsSoldOnline } from "@/lib/flight-shop";
import { requirePublicService } from "@/lib/publication";
import { getRouteEngine } from "@/lib/route-engine";
import { dayLabel, durationLabel, monthLabel, rwf } from "@/lib/route-insights";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";

/**
 * One page per route from Kigali (brief §9.1): what our own daily fare checks
 * found for it, written from that route's data alone, then the search, the
 * airlines and how booking works. The page is indexable only while its data
 * passes the route gate (src/lib/route-quality.ts).
 */

export const revalidate = 3600;

export function generateStaticParams() {
  return allDestinations.map((place) => ({ route: routePath(place).replace("/flights/", "") }));
}

async function load(slug: string) {
  const place = placeForRouteSlug(slug);
  if (!place) return null;
  const engine = await getRouteEngine();
  const assessed = engine.reachable ? engine.routes.get(place.code) ?? null : null;
  return { place, engine, assessed };
}

export async function generateMetadata({ params }: { params: Promise<{ route: string }> }): Promise<Metadata> {
  const loaded = await load((await params).route);
  if (!loaded) return {};
  const { place, engine, assessed } = loaded;
  const [site, online] = await Promise.all([getSite(), flightsSoldOnline()]);
  // A failed read leaves the page as it was; a successful one decides.
  const index = !engine.reachable || !!assessed?.gate.index;
  const low = index ? assessed?.stats.lowest30 : null;
  const title = low?.rwf
    ? `Flights Kigali to ${place.city} from ${rwf(low.rwf)}${online ? " · Pay with MoMo" : ""} | ${site.name}`
    : `Flights from Kigali to ${place.city} | ${site.name}`;
  // The first two sentences of the answer: the fare and who came up with a direct flight.
  const description = assessed && index && assessed.stats.checks
    ? assessed.copy.summary.split(/(?<=\.)\s+/).slice(0, 2).join(" ")
    : `Flights from Kigali (KGL) to ${place.city} (${place.code}), ${countryName(place.country)}. Our Kigali desk compares the airlines for your dates and confirms the fare in francs before you pay.`;
  return pageMetadata({
    title,
    absolute: true,
    description: description.length > 300 ? `${description.slice(0, 297)}…` : description,
    path: routePath(place),
    photo: "film",
    kicker: "Flights from Kigali",
    index,
  });
}

const steps = (online: boolean) =>
  online
    ? [
        ["Search", "Pick your dates; we show the airlines' live fares for this route."],
        ["Choose", "Compare times, stops and bags, then pick the fare you want."],
        ["Pay in francs", "MoMo, Airtel Money or card, in RWF."],
        ["Fly", "Your e-ticket arrives by email; the Kigali desk handles changes after."],
      ]
    : [
        ["Tell us your dates", "One form, or WhatsApp."],
        ["Fares in writing", "The desk compares the airlines and sends options with how long each price holds."],
        ["Accept", "Nothing is charged until you accept a fare."],
        ["Fly", "Your ticket by email; the Kigali desk handles changes after."],
      ];

/** A departure date inside that month the search accepts: the 15th, or a week from today in the current month. */
function departFor(month: string) {
  const today = new Date();
  const mid = `${month}-15`;
  if (mid > today.toISOString().slice(0, 10)) return mid;
  return new Date(today.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
}

export default async function RoutePage({ params }: { params: Promise<{ route: string }> }) {
  await requirePublicService("FLIGHT");
  const loaded = await load((await params).route);
  if (!loaded) notFound();
  const { place, assessed } = loaded;
  const [board, tours, online] = await Promise.all([getFareBoard(), listTours().catch(() => []), flightsSoldOnline()]);
  const fares = [...board.cheap, ...board.deals]
    .filter((f) => f.place.code === place.code)
    .filter((f, i, all) => all.findIndex((g) => g.date === f.date && g.price === f.price) === i)
    .slice(0, 6);
  const search = `/flights?to=${place.code}#flight-request`;
  const trips = tours.filter((t) => t.collection !== "TEMBERA").slice(0, 3);
  const near = nearestRoutes(place, 4);
  const others = allDestinations.filter((d) => d.code !== place.code && !near.some((n) => n.code === d.code));
  const stats = assessed?.stats;
  // The cheapest month still ahead (this month included), from the daily fare check.
  const thisMonth = new Date().toISOString().slice(0, 7);
  const cheapestMonth = stats?.byMonth
    .filter((m) => m.month >= thisMonth && m.checks > 0)
    .reduce<(typeof stats.byMonth)[number] | null>((best, m) => (!best || m.lowestRwf < best.lowestRwf ? m : best), null);
  const copy = assessed?.copy;
  const airport = arrivalAirports[place.code];

  const facts: [string, string][] = stats?.checks
    ? [
        ...(stats.lowest30?.rwf
          ? ([["Lowest fare, last 30 days", `${rwf(stats.lowest30.rwf)} · ${stats.lowest30.airline} · ${dayLabel(stats.lowest30.checkedAt)}`]] as [string, string][])
          : []),
        ...(stats.direct
          ? ([[
              "Direct flights, on one flight number",
              stats.directAirlines.length ? `Yes, with ${stats.directAirlines.join(", ")}` : "None among the cheapest fares we kept",
            ]] as [string, string][])
          : []),
        ...(stats.durationDirect
          ? ([["Journey time, direct", `About ${durationLabel(stats.durationDirect.median)}, any stop on the way included`]] as [string, string][])
          : stats.durationConnecting
            ? ([["Quickest itinerary seen", durationLabel(stats.durationConnecting.min)]] as [string, string][])
            : []),
        ...(stats.airlines.length ? ([["Airlines in our results", stats.airlines.map((a) => a.name).join(", ")]] as [string, string][]) : []),
        ["Fare checks, last 60 days", String(stats.checks)],
        ...(stats.lastChecked ? ([["Last checked", dayLabel(stats.lastChecked)]] as [string, string][]) : []),
        ...(airport ? ([["Arrival airport", `${airport} (${place.code})`]] as [string, string][]) : []),
      ]
    : [];

  return (
    <PageShell>
      <section className="on-dark relative overflow-hidden bg-[#061a13] py-14 sm:py-20">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "radial-gradient(50% 70% at 85% 30%, rgb(47 128 96 / 0.35), transparent 70%)" }}
        />
        <Container wide className="relative">
          <Breadcrumbs items={[{ label: "Flights", href: "/flights" }, { label: `Kigali to ${place.city}` }]} className="mb-6 text-white/80" />
          <Eyebrow className="text-sun-300">Air tickets · Kigali travel desk</Eyebrow>
          <h1 className="mt-3 max-w-[22ch] text-display text-white">
            Flights from Kigali to <em className="text-sun-100">{place.city}</em>
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/85">
            {copy && stats?.checks
              ? copy.summary
              : `Flights between Kigali (KGL) and ${place.city} (${place.code}), ${countryName(place.country)}. Our desk compares the airlines for your dates and handles any change after you book.`}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button href={search} rel="nofollow" variant="accent" size="lg" data-service="FLIGHT" data-placement="SERVICE_REQUEST">
              <Plane className="size-4" aria-hidden />
              Search fares to {place.city}
            </Button>
          </div>
        </Container>
      </section>

      <Container wide className="grid gap-12 py-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <div className="min-w-0">
          {facts.length ? (
            <section aria-labelledby="key-facts">
              <h2 id="key-facts" className="text-display-sm">Key facts</h2>
              <dl className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {facts.map(([label, value]) => (
                  <div key={label} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
                    <dt className="text-sm text-[var(--ink-faint)]">{label}</dt>
                    <dd className="tnum">{value}</dd>
                  </div>
                ))}
              </dl>
              {stats?.directCount ? <p className="mt-4 text-xs text-[var(--ink-faint)]">{DIRECT_NOTE}</p> : null}
            </section>
          ) : null}

          <section className="mt-12">
            <Eyebrow>{fares.length ? "Fares you can search now" : "Fares"}</Eyebrow>
            <h2 className="mt-3 text-display-sm">
              {fares.length ? <>What it costs <em>now</em></> : <>Fares checked <em>for your dates</em></>}
            </h2>
            {fares.length ? (
              <>
                <ul className="mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {fares.map((f) => (
                    <li key={`${f.date}-${f.price}`}>
                      <Link
                        href={`/flights?from=KGL&to=${place.code}&depart=${f.date}#flight-request`}
                        rel="nofollow"
                        className="group flex items-center justify-between gap-4 py-4"
                        data-service="FLIGHT"
                        data-placement="SERVICE_REQUEST"
                      >
                        <span>
                          <span className="block font-semibold">{dayLabel(new Date(`${f.date}T12:00:00Z`))}</span>
                          <span className="text-sm text-[var(--ink-faint)]">
                            {f.airline}
                            {` · ${fareStopsCell(f.stops)}`}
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
          </section>

          {copy && stats?.checks ? (
            <section className="mt-12" aria-labelledby="what-checks-show">
              <h2 id="what-checks-show" className="text-display-sm">What our fare checks show</h2>
              <div className="mt-5 space-y-4 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
                {copy.paragraphs.map((text) => (
                  <p key={text.slice(0, 40)}>{text}</p>
                ))}
              </div>
            </section>
          ) : null}

          {stats && stats.byMonth.length ? (
            <section className="mt-12" aria-labelledby="by-month">
              <h2 id="by-month" className="text-xl">Fares by month of travel</h2>
              <CurrencyNote charge="RWF" className="mt-1 text-[var(--ink-muted)]" />
              {cheapestMonth ? (
                <p className="mt-3 rounded-[var(--radius-inset)] border border-forest-200 bg-forest-100/60 px-4 py-3 text-sm leading-relaxed text-forest-950">
                  <b>{monthLabel(cheapestMonth.month)}</b> has had the lowest fare we found for the months ahead:{" "}
                  <b className="tnum"><LocalPrice amount={cheapestMonth.lowestRwf} currency="RWF" label={rwf(cheapestMonth.lowestRwf)} /></b> one way.{" "}
                  <Link href={`/flights?from=KGL&to=${place.code}&depart=${departFor(cheapestMonth.month)}#flight-request`} className="font-semibold underline underline-offset-4">
                    Search {monthLabel(cheapestMonth.month).split(" ")[0]}
                  </Link>
                  <span className="block text-xs text-forest-900/80">A past fare from our daily check, not a promise: today&apos;s price shows when you search.</span>
                </p>
              ) : null}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Lowest and median one-way fare from Kigali to {place.city}, by month of departure</caption>
                  <thead>
                    <tr className="border-b border-[var(--line-strong)]">
                      <th scope="col" className="py-2 pr-2 sm:pr-4 font-semibold">Travel month</th>
                      <th scope="col" className="py-2 pr-2 sm:pr-4 text-right font-semibold">Lowest</th>
                      <th scope="col" className="py-2 pr-2 sm:pr-4 text-right font-semibold">Median</th>
                      <th scope="col" className="py-2 text-right font-semibold">Fares</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.byMonth.map((m) => (
                      <tr key={m.month} className={cn("border-b border-[var(--line)]", m.month === cheapestMonth?.month && "bg-forest-100/50 font-semibold")}>
                        <th scope="row" className="py-2 pr-2 sm:pr-4 font-normal">{monthLabel(m.month)}</th>
                        <td className="tnum py-2 pr-2 sm:pr-4 text-right"><LocalPrice amount={m.lowestRwf} currency="RWF" label={rwf(m.lowestRwf)} /></td>
                        <td className="tnum py-2 pr-2 sm:pr-4 text-right"><LocalPrice amount={m.medianRwf} currency="RWF" label={rwf(m.medianRwf)} /></td>
                        <td className="tnum py-2 text-right">{m.checks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <div className="mt-12">
            <FareAlertForm destination={place.code} city={place.city} />
          </div>

          {stats && stats.airlines.length ? (
            <section className="mt-12" aria-labelledby="airlines">
              <h2 id="airlines" className="text-xl">Airlines on this route in our results</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--line-strong)]">
                      <th scope="col" className="py-2 pr-2 sm:pr-4 font-semibold">Airline</th>
                      <th scope="col" className="py-2 pr-2 sm:pr-4 text-right font-semibold">Cheapest</th>
                      <th scope="col" className="py-2 pr-2 sm:pr-4 text-right font-semibold">Direct</th>
                      <th scope="col" className="py-2 text-right font-semibold">From</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.airlines.map((a) => (
                      <tr key={a.name} className="border-b border-[var(--line)]">
                        <th scope="row" className="py-2 pr-2 sm:pr-4 font-normal">{a.name}</th>
                        <td className="tnum py-2 pr-2 sm:pr-4 text-right">{a.checks}</td>
                        <td className="tnum py-2 pr-2 sm:pr-4 text-right">{a.direct === a.checks ? "Always" : a.direct ? `${a.direct} of ${a.checks}` : "No"}</td>
                        <td className="tnum py-2 text-right">{a.lowestRwf !== null ? <LocalPrice amount={a.lowestRwf} currency="RWF" label={rwf(a.lowestRwf)} /> : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section className="mt-12" aria-labelledby="how-booking-works">
            <h2 id="how-booking-works" className="text-xl">{online ? "How booking works" : "How it works"}</h2>
            <ol className="mt-5 grid gap-4 sm:grid-cols-2">
              {steps(online).map(([title, body], i) => (
                <li key={title} className="rounded-2xl border border-[var(--line)] p-5">
                  <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">Step {i + 1}</p>
                  <p className="mt-1 font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">{body}</p>
                </li>
              ))}
            </ol>
            <TrustStrip flights className="mt-8" />
          </section>

          <section className="mt-12 rounded-2xl border border-[var(--line)] p-6">
            <h2 className="flex items-center gap-2 text-xl">
              <Car className="size-5 text-forest-700" aria-hidden /> Getting to Kigali airport
            </h2>
            <p className="mt-2 text-[var(--ink-muted)]">
              Book a car to Kigali International Airport (KGL) for your departure, or a pickup when you fly home.
            </p>
            <Link href="/transfers" className="mt-3 inline-flex items-center gap-1 font-semibold text-forest-800 underline underline-offset-4">
              Kigali airport transfers <ArrowRight className="size-4" aria-hidden />
            </Link>
          </section>

          <p className="mt-10 text-sm text-[var(--ink-faint)]">
            {stats?.lastChecked ? <>Last updated {dayLabel(stats.lastChecked)}. </> : null}
            Source: Thrill Rwanda&apos;s daily fare checks, one adult, economy, one way.{" "}
            <Link href="/data/kigali-airfare-index#method" className="underline underline-offset-4">How we collect fares</Link>
          </p>
        </div>

        <aside className="rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-6 shadow-[var(--shadow-lift)] lg:sticky lg:top-28 lg:self-start">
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
        <h2 className="text-xl">Related routes from Kigali</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {near.map((d) => (
            <li key={d.code}>
              <Link href={routePath(d)} className="block rounded-2xl border border-[var(--line)] p-4 hover:border-forest-700">
                <span className="block font-semibold">Kigali to {d.city}</span>
                <span className="text-sm text-[var(--ink-faint)]">{countryName(d.country)} · {d.code}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">All routes from Kigali</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {others.map((d) => (
            <li key={d.code}>
              <Link
                href={routePath(d)}
                className="inline-flex rounded-full border border-[var(--line-strong)] px-4 py-2 text-sm hover:border-forest-700"
              >
                {d.city}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/flights/cheap-flights-from-kigali" className="inline-flex rounded-full bg-forest-800 px-4 py-2 text-sm text-white">
              Cheapest fares this month
            </Link>
          </li>
        </ul>
      </Container>
    </PageShell>
  );
}
