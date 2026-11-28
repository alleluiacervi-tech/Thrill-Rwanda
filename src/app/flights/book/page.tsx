import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { FlightResults } from "@/components/booking/flight-results";
import { factorFor } from "@/lib/fxport/mapping";
import { SearchSummary, ShopNotice, StaffPreview } from "@/components/booking/flight-shop";
import s from "@/components/booking/flight-shop.module.css";
import { airportCity } from "@/lib/flight-geography";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { parseShopSearch, searchQuery } from "@/lib/flight-shop-rules";
import { formatQuoteMoney } from "@/lib/quote-rules";
import { retailFlightPrice, ShopError, shopAvailability, shopFlights, type ShopResults } from "@/lib/flight-shop";
import { requirePublicService } from "@/lib/publication";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Book a flight",
  description: "Live fares from Kigali and beyond. Choose a flight, add your travellers, pay and receive your e-ticket.",
  robots: { index: false, follow: true },
};

const place = (code: string) => airportCity(code) ?? code;

/** The visitor, for the search limit: the first address the proxy saw. */
async function visitorKey() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "anonymous";
}

export default async function BookFlightsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePublicService("FLIGHT");
  const [query, viewer] = await Promise.all([searchParams, getCurrentUser()]);
  const shop = await shopAvailability(viewer);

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
  let problem: string | null = parsed.ok ? null : parsed.error;
  if (parsed.ok) {
    try {
      results = await shopFlights(shop.config, parsed.search, await visitorKey());
      if (shop.config.provider === "fxport" && shop.mode === "live" && !shop.missing.length) {
        results.results = results.results.filter(fare => retailFlightPrice(shop.config, fare, 1, shop.pricing));
        results.nearby = results.nearby?.filter(fare => retailFlightPrice(shop.config, fare, 1, shop.pricing));
      }
    } catch (error) {
      if (!(error instanceof ShopError)) throw error;
      problem = error.message;
    }
  }

  return (
    <PageShell>
      <section className={s.page}>
        <Container>
          <div className={s.head}>
            {shop.missing.length ? <StaffPreview missing={shop.missing} /> : null}
            <h1 className={s.title}>Choose your flight</h1>
            {parsed.ok ? <SearchSummary search={parsed.search} place={place} /> : null}
          </div>

          {parsed.ok && parsed.search.flexible && !parsed.search.legs?.length && results && (
            <div className={s.panel}>
              <p className={s.panelTitle}>Nearby dates</p>
              {results.nearby?.length ? <>
                <p>Guide prices. Select a date to search current fares.</p>
                <ul className="flex flex-wrap gap-2">
                  {results.nearby.filter(day => day.departure > todayInRwanda()).slice(0, 49).map((day, i) => {
                    const retail = retailFlightPrice(shop.config, day, parsed.search.adults + parsed.search.children + parsed.search.infants, shop.pricing);
                    const currency = retail ? "RWF" : day.currency;
                    const value = new Intl.NumberFormat("en-RW", { style: "currency", currency }).format((retail?.totalRwf ?? day.totalMinor) / factorFor(currency));
                    return <li key={i}><Link className={s.secondary} href={`/flights/book?${searchQuery({ ...parsed.search, depart: day.departure, return: day.return, flexible: false })}`}>{day.departure}{day.return && ` to ${day.return}`} · {value}</Link></li>;
                  })}
                </ul>
              </> : <p>A price calendar is unavailable for this route. Change your dates to search nearby departures.</p>}
            </div>
          )}

          {!parsed.ok && parsed.error === null ? (
            <ShopNotice title="Where are you flying?" action={<Link href="/flights#flight-request" className={s.secondary}>Search flights</Link>}>
              <p>Choose your airports, dates and travellers on the flights page, and the live fares appear here.</p>
            </ShopNotice>
          ) : problem ? (
            <ShopNotice title="We could not search that" action={<a href={parsed.ok ? `/flights/book?${searchQuery(parsed.search)}` : "/flights#flight-request"} className={s.secondary}>{parsed.ok ? "Retry search" : "Change search"}</a>}>
              <p>{problem}</p>
            </ShopNotice>
          ) : results && parsed.ok && results.results.length === 0 ? (
            <ShopNotice title="No online fares for these dates" action={<Link href="/flights#flight-request" className={s.secondary}>Change search</Link>}>
              <p>
                The airlines we book online have nothing for this route and day. Try nearby dates, or{" "}
                <Link href="/flights#flight-request">send the desk a request</Link>: it books many more airlines by hand.
              </p>
            </ShopNotice>
          ) : results && parsed.ok ? (
            <>
              <FlightResults returning={!!parsed.search.return} rows={results.results.map(fare => {
                const retail = retailFlightPrice(shop.config, fare, parsed.search.adults + parsed.search.children + parsed.search.infants, shop.pricing);
                const currency = retail ? "RWF" : fare.currency;
                const amount = (retail?.totalRwf ?? fare.totalMinor) / factorFor(currency);
                const { id, airline, slices, baggage, fareBrand, checkedBag, refundable } = fare;
                return { fare: { id, airline, slices, baggage, fareBrand, checkedBag, refundable }, currency, amount, price: retail ? formatQuoteMoney(amount, "RWF") : new Intl.NumberFormat("en-RW", { style: "currency", currency }).format(amount),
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
