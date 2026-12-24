import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { allDestinations, routePath } from "@/lib/flight-destinations";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { FaqSection, PairWith } from "@/components/journey/sections";
import { CountryFlag } from "@/components/booking/flight-marks";
import { FlightOffer } from "@/components/booking/flight-offer";
import { FlightHeroBackdrop } from "@/components/booking/flight-hero-backdrop";
import { FlightAirlines } from "@/components/booking/flight-airlines";
import { FlightEnquiryForm, type FlightPrefill } from "@/components/booking/flight-enquiry-form";
import { prefillDestination, prefillFromSearch } from "@/lib/flight-prefill";
import { parseShopSearch } from "@/lib/flight-shop-rules";
import { AirportDirectoryProvider } from "@/components/booking/flight-airport-input";
import { FlightRoutes } from "@/components/booking/flight-departures-board";
import { getFareBoard, type FareBoard } from "@/lib/fare-board";
import { sampleFareBoard } from "@/lib/fare-board-sample";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import type { Faq } from "@/lib/journeys";
import { requirePublicService } from "@/lib/publication";
import { canonicalPath } from "@/lib/search-visibility";
import { getSite } from "@/lib/settings";
import { shopAvailability, soldOnline, type ShopAvailability } from "@/lib/flight-shop";
import { getCurrentUser } from "@/lib/session";
import { withSharing } from "@/lib/seo";

export const dynamic = "force-dynamic";

const quoteDescription =
  "Tell us where you are flying. Our desk in Kigali compares airlines for your dates and sends you the fares in writing.";
const liveDescription =
  "Search live fares, pay in francs and get your e-ticket by email. Our Kigali desk stays with your booking until you land.";

/** Same switch as the page: online booking only when the shop is actually open. */
function bookingOnline(shop: ShopAvailability, query: Record<string, string | string[] | undefined>) {
  return (process.env.NODE_ENV !== "production" && query.online === "1") || soldOnline(shop);
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const [query, viewer] = await Promise.all([searchParams, getCurrentUser()]);
  const shop = await shopAvailability(viewer);
  const online = bookingOnline(shop, query);
  return withSharing({
    title: online ? "Book flights from Kigali" : "Flights from Kigali",
    description: online ? liveDescription : quoteDescription,
    alternates: { canonical: canonicalPath("/flights") },
  }, "film");
}

const FORM_ID = "flight-request";

/** A search sent back here to change, or to ask the desk about: the form starts from it. */
function prefillFrom(query: Record<string, string | string[] | undefined>): FlightPrefill | undefined {
  const parsed = parseShopSearch(query, todayInRwanda());
  if (parsed.ok) return prefillFromSearch(parsed.search);
  // Only a city, from a homepage card: fill it in and leave the dates to the traveller.
  return query.depart ? undefined : prefillDestination(typeof query.to === "string" ? query.to : undefined);
}

const assurances = [
  { title: "Fares in writing", body: "Each with how long the price holds" },
  { title: "Any airline, any route", body: "Compared for your dates and cabin" },
  { title: "One desk, start to finish", body: "Changes, name fixes and refunds" },
  { title: "Nothing charged", body: "Until you accept a fare" },
];

/** The same promises, once fares can be booked and paid for on the site. */
const onlineAssurances = [
  { title: "Live fares, many airlines", body: "Search and compare for your dates" },
  { title: "Pay in francs", body: "MoMo, Airtel Money or card" },
  { title: "E-ticket by email", body: "Issued once your payment clears" },
  { title: "One desk after you book", body: "Changes, name fixes and refunds" },
];

const onlineSteps = [
  { title: "Search your route", body: "Airports, dates, who is flying and the cabin. Live fares from the airlines appear in seconds." },
  { title: "Choose a fare", body: "Compare times, stops, bags and fare rules. We check the price with the airline again before you enter anything." },
  { title: "Add travellers and pay", body: "Names as on the passports, then pay the whole fare in francs with MoMo, Airtel Money or card." },
  { title: "Fly, with us behind you", body: "Your e-ticket is emailed once the airline issues it, and the Kigali desk handles any change before you fly." },
];

const onlineFaqs: Faq[] = [
  ["Is the price I see final?", "Airlines change fares by the minute, so we check yours with the airline again before you enter traveller details. The price you pay is the one shown at payment, in Rwandan francs."],
  ["How do I pay?", "With MTN MoMo, Airtel Money or a Visa or Mastercard card, through UrubutoPay. The ticket is issued once payment for the whole fare is confirmed."],
  ["When do I get my ticket?", "Usually minutes after your payment clears. Your e-ticket and itinerary are emailed to you and are in My Bookings. If the airline changes the fare after you pay, the desk contacts you before anything else happens."],
  ["Can I book for family, colleagues or a group?", "Up to 9 travellers book online. For up to 20, send the desk a request from the search; for larger groups, school trips or delegations, use Groups & Schools."],
  ["What if my plans change?", "To fly on another date, ask from your trip page: we get the airline's price, and reissue your ticket once you approve and pay. For name corrections, cancellations and refunds, ask the desk; we take them up with the airline and tell you any charge before anything is done."],
  ["Can you add a hotel or an airport pickup?", "Yes. Add them from the links at the bottom of this page, or ask the desk, and they come on the same booking."],
];

const steps = [
  { title: "Tell us the route", body: "Airports, dates, who is flying and the cabin you want. It takes a minute." },
  { title: "We check the fares", body: "The Kigali desk compares airlines for your dates and sends the options in writing, each with the time its price holds until." },
  { title: "Accept and pay", body: "Choose a fare. Your ticket is issued once payment for the whole fare is confirmed." },
  { title: "Fly, with us behind you", body: "Your e-ticket and itinerary are sent to you, and the same desk handles any change before you fly." },
];

const faqs: Faq[] = [
  ["Is the fare you send final?", "The price on your quote holds until the time written on it. Airlines can change fares until a ticket is issued, so if the time passes we check again and send you the new price before you pay anything."],
  ["When do I pay?", "Only after you accept a fare. The ticket is issued once payment for the whole fare has been confirmed; a part payment does not hold a ticket."],
  ["Can I book for family, colleagues or a group?", "Yes. One request covers up to 20 travellers. For larger groups, school trips or delegations, use Groups & Schools and we plan it as one journey."],
  ["Do you need our passports to send a fare?", "No. Once you choose a fare we ask for each traveller's name exactly as it is on the passport, their date of birth and passport details, which the airline needs to issue the ticket."],
  ["What if my plans change?", "To fly on another date, ask from your trip page: we get the airline's price, and reissue your ticket once you approve and pay. For name corrections, cancellations and refunds, ask the desk; we take them up with the airline and tell you any charge before anything is done."],
  ["Can you add a hotel or an airport pickup?", "Yes. Mention it in your request notes, or add it from the links at the bottom of this page, and it comes back on the same written quote."],
];

export default async function FlightsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePublicService("FLIGHT");
  const [{ publications }, live, query, viewer] = await Promise.all([getSite(), getFareBoard(), searchParams, getCurrentUser()]);
  // Live fares open to this visitor: everyone once Admin opens online booking, staff before that.
  const shop = await shopAvailability(viewer);
  // ?online=1 previews the online-booking wording locally; never in production.
  const online = bookingOnline(shop, query);
  // Sample fares to review the design locally; never in production.
  const fares: FareBoard = process.env.NODE_ENV !== "production" && query.fares === "sample" ? sampleFareBoard(query.source === "skyscanner" ? "skyscanner" : "duffel") : live;
  const priced = fares.cheap.length > 0 || fares.deals.length > 0;
  const promises = online ? onlineAssurances : assurances;

  return (
    <PageShell overHero>
      {/* ------------------------------------------------------------ hero */}
      <section className="on-dark relative -mt-[4.5rem] bg-[#102820] pb-16 pt-[7.5rem] sm:pb-20 lg:-mt-24 lg:pb-20 lg:pt-44">
        {/* On narrow screens the photograph stays in the top band, so it is not blown up behind the whole form. */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-[34rem] overflow-hidden sm:h-[42rem] lg:inset-0 lg:h-auto">
          <FlightHeroBackdrop />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgb(6 26 19 / 0.88) 0%, rgb(6 26 19 / 0.6) 38%, rgb(6 26 19 / 0.08) 75%), linear-gradient(to top, rgb(6 26 19 / 0.9) 0%, rgb(6 26 19 / 0.35) 45%, transparent 70%)",
            }}
          />
          <div className="scrim-t absolute inset-x-0 top-0 h-40" />
          <div className="absolute inset-x-0 bottom-0 h-48 bg-linear-to-t from-[#102820] to-transparent lg:hidden" />
        </div>

        <Container wide className="relative">
          <Breadcrumbs items={[{ label: "Flights" }]} className="on-media mb-7 text-white/90" />
          {online ? (
            <>
              <h1 className="on-media max-w-[18ch] text-display text-white">
                Flights from Kigali, with a desk behind you
              </h1>
              <p className="on-media mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
                Search live fares, pay in francs and get your e-ticket by email. Our Kigali desk stays with your booking until you land.
              </p>
            </>
          ) : (
            <>
              <h1 className="on-media max-w-[18ch] text-display text-white">
                Flights from Kigali, checked by a person
              </h1>
              <p className="on-media mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
                Tell us where you are flying. Our desk in Kigali compares airlines for your dates and sends you the fares in writing.
              </p>
            </>
          )}

          <div id={FORM_ID} className="mx-auto mt-8 max-w-[64rem] scroll-mt-24 sm:mt-10">
            <AirportDirectoryProvider>
              <FlightEnquiryForm submissionKey={randomUUID()} today={todayInRwanda()} bookOnline={online} prefill={prefillFrom(query)} />
            </AirportDirectoryProvider>
          </div>

          <ul className="mt-10 grid gap-x-8 gap-y-5 border-t border-white/25 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {promises.map(({ title, body }) => (
              <li key={title} className="on-media">
                <span className="block font-semibold leading-snug text-white">{title}</span>
                <span className="mt-0.5 block text-sm leading-snug text-white/80">{body}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ------------------------------------------------- departures + globe */}
      <section className="on-dark relative overflow-hidden border-t border-white/[0.08] bg-[#102820] py-20 sm:py-28">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "radial-gradient(45% 60% at 78% 45%, rgb(47 128 96 / 0.28), transparent 70%), radial-gradient(40% 50% at 10% 100%, rgb(248 195 0 / 0.06), transparent 70%)" }}
        />
        <Container wide className="relative">
          <FlightRoutes formId={FORM_ID} fares={fares} bookOnline={online}>
            <div className="mb-8 max-w-xl">
              <h2 className="text-display-sm text-white">
                {priced ? "What it costs to fly from Kigali" : "Where people fly from Kigali"}
              </h2>
              <p className="mt-5 text-[1.0625rem] leading-relaxed text-forest-100/80">
                {priced && online
                  ? "Fares our daily check found. Choose one to see today's price for that day."
                  : priced
                  ? "Fares we found recently. Choose one, send us the dates and we check today's price for you."
                  : "The routes we are asked for most. Choose a city, then add your dates."}
              </p>
            </div>
          </FlightRoutes>
        </Container>
      </section>

      {/* Every route has its own page: recent fares, a fare alert and trips to add. */}
      <section id="routes" className="scroll-mt-24 py-20 sm:py-28">
        <Container wide className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <h2 className="text-[clamp(2.375rem,1.5rem+2.9vw,4rem)] leading-[1]">Every route from Kigali</h2>
            <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
              Each city has its own page, with the fares we found and the airlines that fly there.
            </p>
            <Button href="/flights/cheap-flights-from-kigali" variant="outline" className="mt-7">Lowest fares this month</Button>
          </div>
          <ul className="grid grid-cols-2 gap-x-8 border-t border-[var(--line-strong)] sm:grid-cols-3">
            {allDestinations.map((d) => (
              <li key={d.code} className="border-b border-[var(--line)]">
                <Link href={routePath(d)} className="group flex items-center gap-3 py-3.5 font-display text-[1.25rem] font-light leading-tight">
                  <CountryFlag country={d.country} />
                  <span className="min-w-0 underline-offset-4 group-hover:underline">{d.city}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <FlightOffer formId={FORM_ID} />

      {/* ---------------------------------------------------- how it works */}
      <section className="bg-bone-100 py-20 sm:py-28">
        <Container wide>
          <h2 className="text-[clamp(2.375rem,1.5rem+2.9vw,4rem)] leading-[1]">From your route to your boarding pass</h2>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
            {(online ? onlineSteps : steps).map((step, i) => (
              <li key={step.title} className="border-t border-[var(--line-strong)] pt-5">
                <span aria-hidden className="tnum font-display text-4xl font-light leading-none text-forest-700">{i + 1}</span>
                <h3 className="mt-5 text-[1.5rem] font-light leading-[1.12]">{step.title}</h3>
                <p className="mt-2.5 max-w-sm leading-relaxed text-[var(--ink-muted)]">{step.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <FlightAirlines online={online} />


      <FaqSection items={online ? onlineFaqs : faqs} title="Questions about flights" />

      <PairWith keys={["transport", "stays", "cityTour"]} publications={publications} title="For when you land" />
    </PageShell>
  );
}
