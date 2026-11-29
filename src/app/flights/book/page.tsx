import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { FlightResults } from "@/components/booking/flight-results";
import { FlightEnquiryForm } from "@/components/booking/flight-enquiry-form";
import { AirportDirectoryProvider } from "@/components/booking/flight-airport-input";
import { ResultsSearch } from "@/components/booking/results-search";
import { prefillFromSearch } from "@/lib/flight-prefill";
import { factorFor } from "@/lib/fxport/mapping";
import { ShopNotice, StaffPreview } from "@/components/booking/flight-shop";
import s from "@/components/booking/flight-shop.module.css";
import { airportCity } from "@/lib/flight-geography";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { CABIN_LABEL, parseShopSearch, searchQuery, travellersText, type ShopSearch } from "@/lib/flight-shop-rules";
import { formatQuoteMoney } from "@/lib/quote-rules";
import { nearbyAlternatives, retailFlightPrice, ShopError, shopAvailability, shopFlights, type Alternative, type ShopAvailability, type ShopResults } from "@/lib/flight-shop";
import { nearbyAirports } from "@/lib/flight-nearby";
import { sampleResults } from "@/lib/flight-results-sample";
import { PriceStrip } from "@/components/booking/flight-price-strip";
import type { FlightFare } from "@/lib/flight-provider";
import { requirePublicService } from "@/lib/publication";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Book a flight",
  description: "Live fares from Kigali and beyond. Choose a flight, add your travellers, pay and receive your e-ticket.",
  robots: { index: false, follow: true },
};

const place = (code: string) => airportCity(code) ?? code;
/** City names for every airport in the results, for the cards and the trip panel. */
const placesOf = (fares: FlightFare[]) =>
  Object.fromEntries([...new Set(fares.flatMap(f => f.slices.flatMap(l => [l.from, l.to, ...l.segments.flatMap(seg => [seg.from, seg.to])])))].map(code => [code, place(code)]));
const shiftDay = (iso: string, days: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const dayLabel = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** The same trip a few days either side, keeping the trip's length. */
function otherDates(search: ShopSearch, today: string) {
  if (search.legs?.length) return [];
  return [-3, -2, -1, 1, 2, 3]
    .map((days) => ({ days, search: { ...search, depart: shiftDay(search.depart, days), return: search.return ? shiftDay(search.return, days) : undefined, flexible: false } }))
    .filter(({ search: s }) => s.depart > today);
}

/** The visitor, for the search limit: the first address the proxy saw. */
async function visitorKey() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "anonymous";
}

export default async function BookFlightsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePublicService("FLIGHT");
  const [query, viewer] = await Promise.all([searchParams, getCurrentUser()]);
  // Invented fares to review the design locally (?fares=sample, &empty=1 for no fares); never in production.
  const sample = process.env.NODE_ENV !== "production" && query.fares === "sample";
  const shop: ShopAvailability = sample
    ? { open: true, mode: "sandbox", config: { provider: "fxport", value: { ok: true, key: "sample", mode: "sandbox" } }, pricing: null, missing: [], ownerId: null }
    : await shopAvailability(viewer);

  if (!shop.open) {
    return (
      <PageShell>
        <section className={s.page}>
          <Container>
            <ShopNotice title="Online booking is coming soon" action={<Link href="/flights#flight-request" className={s.secondary}>Ask the desk for fares</Link>}>
              <p>For now, send us your route and the Kigali desk replies with fares in writing. Nothing is charged until you accept one.</p>
            </ShopNotice>
          </Container>
        </section>
      </PageShell>
    );
  }

  const parsed = parseShopSearch(query, todayInRwanda());
  let results: ShopResults | null = null;
  let alternatives: Alternative[] = [];
  let problem: string | null = parsed.ok ? null : parsed.error;
  if (parsed.ok) {
    try {
      results = sample
        ? { results: query.empty ? [] : sampleResults(parsed.search), total: 7, searchedAt: new Date().toISOString() }
        : await shopFlights(shop.config, parsed.search, await visitorKey());
      if (shop.config.provider === "fxport" && shop.mode === "live" && !shop.missing.length) {
        results.results = results.results.filter(fare => retailFlightPrice(shop.config, fare, 1, shop.pricing));
        results.nearby = results.nearby?.filter(fare => retailFlightPrice(shop.config, fare, 1, shop.pricing));
      }
      if (!results.results.length) {
        // Nothing here: look at the closest major airports before sending the traveller away.
        const charged = shop.config.provider === "fxport" && shop.mode === "live" && !shop.missing.length;
        alternatives = sample
          ? nearbyAirports(parsed.search.to, { exclude: [parsed.search.from] }).slice(0, 2).map((place, i) => {
            const other = { ...parsed.search, to: place.code };
            return { ...place, side: "to" as const, search: other, cheapest: sampleResults(other)[i], count: 18 - i * 7 };
          })
          : await nearbyAlternatives(shop.config, parsed.search, (fare) => !charged || !!retailFlightPrice(shop.config, fare, 1, shop.pricing));
      }
    } catch (error) {
      if (!(error instanceof ShopError)) throw error;
      problem = error.message;
    }
  }
  const party = parsed.ok ? parsed.search.adults + parsed.search.children + parsed.search.infants : 1;
  const priceText = (fare: Pick<FlightFare, "totalMinor" | "currency">) => {
    const retail = retailFlightPrice(shop.config, fare, party, shop.pricing);
    return retail ? formatQuoteMoney(retail.totalRwf, "RWF") : new Intl.NumberFormat("en-RW", { style: "currency", currency: fare.currency }).format(fare.totalMinor / factorFor(fare.currency));
  };

  const title = parsed.ok ? (
    <h1 className={s.resultsTitle}>
      {parsed.search.legs?.length ? `Flights from ${place(parsed.search.from)}` : `Flights from ${place(parsed.search.from)} to ${place(parsed.search.to)}`}
    </h1>
  ) : null;

  return (
    <PageShell>
      <section className={s.page}>
        <Container>
          <div className={s.head}>
            {shop.missing.length ? <StaffPreview missing={shop.missing} /> : null}
            {parsed.ok ? null : <h1 className={s.title}>Search flights</h1>}
            <ResultsSearch summary={parsed.ok ? {
              from: { city: place(parsed.search.from), code: parsed.search.from },
              to: { city: place(parsed.search.to), code: parsed.search.to },
              round: !!parsed.search.return,
              dates: parsed.search.return ? `${dayLabel(parsed.search.depart)} – ${dayLabel(parsed.search.return)}`
                : parsed.search.legs?.length ? `${dayLabel(parsed.search.depart)}, ${parsed.search.legs.length + 1} flights` : `${dayLabel(parsed.search.depart)}, one way`,
              travellers: `${travellersText(parsed.search)}, ${CABIN_LABEL[parsed.search.cabin].toLowerCase()}`,
            } : undefined}>
              <AirportDirectoryProvider>
                {/* Keyed to the search, so moving to other dates starts the form from them. */}
                <FlightEnquiryForm key={parsed.ok ? searchQuery(parsed.search) : "new"} compact bookOnline submissionKey={randomUUID()}
                  today={todayInRwanda()} prefill={parsed.ok ? prefillFromSearch(parsed.search) : undefined} />
              </AirportDirectoryProvider>
            </ResultsSearch>
          </div>

          {parsed.ok && !parsed.search.legs?.length && results?.results.length ? (() => {
            const cheapest = results.results.reduce((a, b) => (b.totalMinor < a.totalMinor ? b : a));
            const retail = retailFlightPrice(shop.config, cheapest, party, shop.pricing);
            return <PriceStrip query={`${searchQuery(parsed.search)}${sample ? "&fares=sample" : ""}`}
              current={{ depart: parsed.search.depart, return: parsed.search.return, price: priceText(cheapest), amount: retail ? retail.totalRwf : cheapest.totalMinor / factorFor(cheapest.currency) }} />;
          })() : null}

          {!parsed.ok && parsed.error === null ? (
            <p className={s.lede}>Choose your airports, dates and travellers above, and the live fares appear here.</p>
          ) : problem ? (
            <ShopNotice title="We could not search that" action={parsed.ok ? <a href={`/flights/book?${searchQuery(parsed.search)}`} className={s.secondary}>Retry search</a> : undefined}>
              <p>{problem}</p>
            </ShopNotice>
          ) : results && parsed.ok && results.results.length === 0 ? (
            <div className={s.noFares}>
              {title}
              <div className={s.notice} role="status">
                <p className={s.noticeTitle}>No online fares from {place(parsed.search.from)} to {place(parsed.search.to)} on these dates</p>
                <p className={s.noticeBody}>
                  {alternatives.length
                    ? "The airlines we sell online do not fly this exact trip. These nearby airports do, for the same dates and travellers."
                    : "The airlines we sell online do not fly this exact trip. Try other dates, or ask our desk: it books many more airlines by hand."}
                </p>
              </div>
              {alternatives.length ? (
                <ul className={s.alternatives}>
                  {alternatives.map((alt) => (
                    <li key={`${alt.side}-${alt.code}`}>
                      <Link className={s.alternative} href={`/flights/book?${searchQuery(alt.search)}`}>
                        <span className={s.altRoute}>
                          {alt.side === "to" ? <>Fly to <b>{alt.city}</b> ({alt.code})</> : <>Fly from <b>{alt.city}</b> ({alt.code})</>}
                        </span>
                        <span className={s.altMeta}>
                          {alt.km.toLocaleString("en-GB")} km from {place(alt.side === "to" ? parsed.search.to : parsed.search.from)} · {alt.count} {alt.count === 1 ? "flight" : "flights"}
                        </span>
                        <span className={s.altPrice}><small>from</small> {priceText(alt.cheapest)}</span>
                        <span className={s.altGo}>See flights <ArrowRight aria-hidden size={16} /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className={s.panel}>
                <p className={s.panelTitle}>Other dates</p>
                <ul className={s.dateChips}>
                  {otherDates(parsed.search, todayInRwanda()).map(({ days, search: other }) => (
                    <li key={days}>
                      <Link className={s.chip} href={`/flights/book?${searchQuery(other)}`}>
                        {dayLabel(other.depart)}{other.return ? ` – ${dayLabel(other.return)}` : ""}
                        <small>{days > 0 ? `+${days}` : days} {Math.abs(days) === 1 ? "day" : "days"}</small>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={s.deskCard}>
                <div>
                  <p className={s.panelTitle}>Our desk books this route by hand</p>
                  <p className={s.payNote}>Send the trip as it is and the Kigali desk replies with fares in writing. Nothing is charged until you accept.</p>
                </div>
                <Link className={s.select} href={`/flights?${searchQuery(parsed.search)}#flight-request`}>Ask the desk <ArrowRight aria-hidden size={16} /></Link>
              </div>
            </div>
          ) : results && parsed.ok ? (
            <>
              <FlightResults returning={!!parsed.search.return} heading={title} places={placesOf(results.results)}
                priceNote={`Prices are totals for ${travellersText(parsed.search)}, taxes and fees included.`} rows={results.results.map(fare => {
                const retail = retailFlightPrice(shop.config, fare, parsed.search.adults + parsed.search.children + parsed.search.infants, shop.pricing);
                const currency = retail ? "RWF" : fare.currency;
                const amount = (retail?.totalRwf ?? fare.totalMinor) / factorFor(currency);
                const { id, airline, slices, baggage, fareBrand, checkedBag, refundable, bags, onboard, issuedBy } = fare;
                return { fare: { id, airline, slices, baggage, fareBrand, checkedBag, refundable, bags, onboard, issuedBy }, currency, amount,
                  rules: { change: fare.changeRule, refund: fare.refundRule }, price: retail ? formatQuoteMoney(amount, "RWF") : new Intl.NumberFormat("en-RW", { style: "currency", currency }).format(amount),
                  displayOnly: !retail, href: `/flights/book/${fare.id}?${searchQuery(parsed.search)}` };
              })} />
              {results.total > results.results.length && <p className={s.count}>Showing up to {results.results.length} supplier fares. Narrow the route or dates to refine the search.</p>}
              <p className={s.foot}>
                Airlines change prices by the minute, so the next step checks your fare with the airline again before you
                enter anything. Want an airline or route not listed here? <Link href="/flights#flight-request">Ask the desk</Link>.
              </p>
            </>
          ) : null}
        </Container>
      </section>
    </PageShell>
  );
}
