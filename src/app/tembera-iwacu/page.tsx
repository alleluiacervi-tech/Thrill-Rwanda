import { Money } from "@/components/currency/local-price";
import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import {
  Breadcrumbs,
  PageShell,
} from "@/components/layout/page-shell";
import { TemberaRequestForm } from "@/components/booking/tembera-request-form";
import {
  Answers,
  FaqSection,
  PairWith,
  RequestSection,
} from "@/components/journey/sections";
import { bookHref, requestHref } from "@/components/journey/editions";
import { TemberaTrips } from "@/components/journey/tembera-trips";
import { dateParts, formatRun } from "@/lib/departure-rules";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { temberaIncludes } from "@/components/journey/tembera-band";
import { listEditions, listTemberaTrips } from "@/lib/departures";
import { TEMBERA_WHO } from "@/lib/tembera";
import { Button } from "@/components/ui/button";
import { Container, SectionHead } from "@/components/ui/primitives";
import { TEMBERA, journeyImages, type Faq } from "@/lib/journeys";
import { requirePublicService } from "@/lib/publication";
import { robotsForCount } from "@/lib/search-visibility";
import { getSite } from "@/lib/settings";
import { withSharing } from "@/lib/seo";

// The request form needs a fresh submission token on every load.
export const dynamic = "force-dynamic";

const openDescription =
  "Three all-inclusive group trips across Rwanda: 3, 5 and 10 days, one fixed price each. Transport, meals, stays, a guide and entries in one booking, for Rwandans and East African residents.";
const waitingDescription =
  "Tembera i Wacu editions are not open for booking yet. Leave your details and the desk will write when a date is scheduled.";

export async function generateMetadata(): Promise<Metadata> {
  const count = await listEditions().then((rows) => rows.length).catch(() => 0);
  const robots = robotsForCount(count);
  return withSharing({
    title: `${TEMBERA.name}: trips for Rwanda residents`,
    description: count > 0 ? openDescription : waitingDescription,
    alternates: { canonical: TEMBERA.href },
    ...(robots ? { robots } : {}),
  }, "summit");
}

const run = (bookable: boolean) => [
  ["Choose a trip and a date", `Three days, five or ten, on the group dates set for each. ${bookable ? "Book" : "Ask for"} your place.`],
  ["Meet in Kigali", "Everyone gathers at one point. The guide takes it from there."],
  ["Travel together", "One vehicle, one plan, and time at every stop on the route."],
  ["Eat and stay", "Tables and rooms are already arranged. You only have to arrive."],
  ["Home, with stories", "Back to Kigali together, with nothing left to settle."],
] as const;

const faqs: Faq[] = [
  ["Who can join?", `${TEMBERA_WHO}: bring your national ID or residence permit, which the guide checks on the day. Visiting from abroad? Our private tours are planned around your dates and cover visitor park fees.`],
  ["Is the price fixed?", "Yes. Each of the three trips has one price per person, the same for adults and children, two sharing a room. It covers everything on the plan; anything not included is listed on the trip."],
  ["What does all-inclusive cover?", "Transport from Kigali and back, meals, accommodation, a guide and the entries on the plan. Each trip lists exactly what is included and what is not."],
  ["Can I come with my family or a group?", "Yes. Ask for as many places as the date has left, or ask us about a private date for your school, team or association."],
  ["What if I need to cancel?", "Your confirmation states the terms that apply. Contact the travel desk with your reference and we will explain your options."],
];

export default async function TemberaPage() {
  await requirePublicService("TRIP");
  const [{ publications }, editions, trips] = await Promise.all([getSite(), listEditions(), listTemberaTrips()]);
  // Booked online only while trips are switched to direct booking in Admin → Launch.
  const bookable = publications.TRIP === "DIRECT";
  const next = editions.find((edition) => edition.departure.seatsLeft > 0) ?? editions[0];
  const nextDirect = next && bookable && !next.tour.enquiryOnly && next.departure.seatsLeft > 0;

  return (
    <PageShell overHero>
      {/* ------------------------------------------------------------ Hero */}
      <section className="on-dark relative -mt-[4.5rem] overflow-hidden bg-[#0b1611] pb-24 pt-[8.5rem] sm:pb-32 lg:-mt-24 lg:pt-48">
        <Image
          src={journeyImages.tembera}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: "center 58%" }}
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgb(8 20 15 / 0.86) 0%, rgb(8 20 15 / 0.6) 48%, rgb(8 20 15 / 0.2) 100%), linear-gradient(to top, rgb(8 20 15 / 0.7), transparent 55%)",
          }}
        />
        <div aria-hidden className="scrim-t absolute inset-x-0 top-0 h-40" />

        <Container wide className="relative grid items-end gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-16">
          <div>
          <Breadcrumbs
            items={[{ label: "Tours & Experiences", href: "/experiences" }, { label: TEMBERA.name }]}
            className="on-media mb-8 text-white/90"
          />
          <h1
            lang="rw"
            className="on-media mt-4 font-display text-[clamp(3.5rem,1.4rem+9vw,9.5rem)] leading-[0.9] tracking-[-0.035em] text-white"
          >
            <span className="reveal-line">
              <span className="pb-[0.08em]">Tembera</span>
            </span>{" "}
            <span className="reveal-line">
              <em className="pb-[0.12em] text-sun-100 [animation-delay:140ms]">
                i Wacu
              </em>
            </span>
          </h1>
          <p className="on-media anim-rise mt-6 max-w-xl text-lg leading-relaxed text-white/90 [animation-delay:380ms] sm:text-xl">
            &ldquo;{TEMBERA.meaning}.&rdquo; Three group trips across the country,
            3, 5 or 10 days, with transport, meals, stays and a guide for one
            fixed price. You bring yourself; the rest is done.
          </p>

          <div className="anim-rise mt-9 flex flex-wrap gap-3 [animation-delay:480ms]">
            <Button
              href="#editions"
              variant="accent"
              size="lg"
              data-service="TRIP"
              data-placement="SERVICE_REQUEST"
            >
              <CalendarDays className="size-4" aria-hidden />
              See the three trips
            </Button>
            <Button
              href="#request"
              variant="outline"
              size="lg"
              className="border-white/45 text-white hover:border-bone-50 hover:bg-bone-50 hover:text-forest-950"
            >
              {editions.length > 0 ? "Ask about a private date" : "Tell me when the next one opens"}
            </Button>
          </div>

          </div>

          {next ? (
            // The next edition, as a ticket: the campaign is live and this is the next bus.
            <Link
              href={nextDirect ? bookHref(next) : requestHref(next)}
              className="anim-rise group relative block overflow-hidden rounded-[1.5rem] bg-white text-forest-950 shadow-[0_40px_80px_-36px_rgb(0_0_0/0.7)] [animation-delay:640ms]"
            >
              <div className="flex items-center justify-between bg-sun-500 px-5 py-2.5">
                <span className="text-sm font-bold">Next departure</span>
                <span className="tnum inline-flex items-center gap-1.5 text-xs font-bold">
                  <Users className="size-3.5" aria-hidden />
                  {next.departure.seatsLeft > 0 ? `${next.departure.seatsLeft} places left` : "Full"}
                </span>
              </div>
              <div className="flex gap-4 p-5">
                <div className="w-16 shrink-0 overflow-hidden rounded-xl text-center ring-1 ring-[var(--line)]">
                  <p className="bg-forest-900 py-0.5 text-sm font-bold text-white">{dateParts(next.departure.startsOn).month}</p>
                  <p className="tnum pt-1 font-display text-3xl leading-none">{dateParts(next.departure.startsOn).day}</p>
                  <p className="pb-1.5 text-2xs font-semibold text-bone-600">{dateParts(next.departure.startsOn).weekday}</p>
                </div>
                <div className="min-w-0">
                  <p className="tnum text-sm font-bold text-lake-700">{formatRun(next.departure.startsOn, next.departure.lastDay)}</p>
                  <p className="mt-1 font-display text-2xl leading-[1.1] group-hover:underline group-hover:decoration-sun-500 group-hover:underline-offset-4">{next.tour.name}</p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-bone-600">
                    <MapPin className="size-4 shrink-0 text-clay-600" aria-hidden />
                    {next.tour.destination}
                  </p>
                </div>
              </div>
              <div className="relative flex items-center justify-between border-t-2 border-dashed border-bone-300 px-5 py-4">
                <span>
                  <span className="block text-sm font-semibold text-bone-600">Per person, all-inclusive</span>
                  <Money minor={next.tour.priceMinor} currency={next.tour.currency} className="tnum font-display text-2xl leading-none" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-900 px-4 py-2.5 text-sm font-bold text-white transition-colors group-hover:bg-forest-800">
                  {nextDirect ? "Book" : "Request a place"}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </div>
            </Link>
          ) : null}
        </Container>
      </section>

      {/* ------------------------------------------------------- The trips */}
      <section id="editions" className="scroll-mt-24 py-20 sm:py-28">
        <Container wide>
          <div className="max-w-2xl">
            <h2 className="mt-3 text-display-sm">
              Three days, five or ten. One price each.
            </h2>
          </div>

          {trips.length > 0 ? (
            <>
              <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
                {bookable
                  ? "Choose a trip and a date, and pay to secure your place."
                  : "Choose a trip and a date and ask for a place. We confirm your seat in writing; nothing is charged by asking."}{" "}
                A date is guaranteed once enough people join; if one ever does not run, you get a full refund or a free move to the next date.
              </p>
              <div className="mt-10 lg:mt-14">
                <TemberaTrips trips={trips} bookable={bookable} />
              </div>
            </>
          ) : (
            <div className="mt-10 flex flex-col items-start gap-6 border-y border-[var(--ink)] py-10 sm:flex-row sm:items-center sm:justify-between lg:mt-14">
              <div className="flex items-start gap-5">
                <div>
                  <h3 className="text-2xl leading-tight">The trips are being scheduled</h3>
                  <p className="mt-2 max-w-xl text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">
                    The 3, 5 and 10 day trips, their dates and prices appear here as soon as they open. Leave your details and we will tell you first.
                  </p>
                </div>
              </div>
              <Button href="#request" variant="primary" size="lg" className="shrink-0">
                Tell me first
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </div>
          )}
        </Container>
      </section>

      <Answers
        title="Everything you need, one price"
        lede="A Tembera booking is the whole journey: no second payment for the bus, nowhere to hunt for a meal, no room to find when you arrive. What is not included is stated before you pay."
        items={temberaIncludes.map((item) => ({ title: item.label, body: item.body }))}
        image="/media/photos/film-kigali-dance.jpg"
        imageAlt="Dancers in Kigali"
      />

      {/* ------------------------------------------------- How a trip runs */}
      <section className="py-20 sm:py-28">
        <Container wide>
          <SectionHead title="From your booking to the road home" />
          <ol className="mt-12 grid gap-x-8 gap-y-8 border-t border-[var(--ink)] sm:grid-cols-2 lg:mt-16 lg:grid-cols-5">
            {run(bookable).map(([title, body], i) => (
              <li key={title} className="pt-5">
                <span aria-hidden className="tnum font-display text-4xl font-light text-[var(--ink-muted)]">{i + 1}</span>
                <h3 className="mt-4 text-xl leading-snug">{title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">{body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Answers
        tone="forest"
        title="Made for those who live here"
        lede={`The fixed price includes citizen and resident park fees, so Tembera i Wacu is for ${TEMBERA_WHO}.`}
        items={[
          { title: "Rwandan citizens", body: "Bring your national ID; the guide checks it on the day." },
          { title: "East African residents", body: "Living in Rwanda or the region on a residence or work permit: bring your permit." },
          {
            title: "Visiting from abroad?",
            body: (
              <>
                Our{" "}
                <Link href="/experiences/private-luxury" className="underline underline-offset-4">private tours</Link>{" "}
                are planned around your dates and include visitor park fees.
              </>
            ),
          },
        ]}
      />

      <RequestSection
        title="Tell us where you want to go"
        lede="Leave your details and which trip you would like. We will write when its next date opens, or set a private date for your group."
        steps={[
          ["Leave your details", "Your name, how to reach you and how many places you need."],
          ["We write when it opens", "The date, the route and what is included."],
          bookable
            ? ["Book your place", "Pay the fixed price to secure your seat."]
            : ["Confirm your place", "We confirm the price and your seat in writing."],
        ]}
      >
        <TemberaRequestForm submissionKey={randomUUID()} today={todayInRwanda()} context={TEMBERA.name} />
      </RequestSection>

      <PairWith
        keys={["flights", "cityTour", "groups"]}
        publications={publications}
        title="Before, after or all together"
      />

      <FaqSection items={faqs} />
    </PageShell>
  );
}
