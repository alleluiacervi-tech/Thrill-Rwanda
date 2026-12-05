import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass, Plane } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { FaqList } from "@/components/journey/sections";
import { NextEdition } from "@/components/journey/editions";
import { TemberaBand } from "@/components/journey/tembera-band";
import { listEditions } from "@/lib/departures";
import {
  DestinationPanel,
  HotelCard,
  TourCard,
  VehicleCard,
} from "@/components/cards/listing-cards";
import { Button } from "@/components/ui/button";
import {
  Container,
  Eyebrow,
  Rating,
  SectionHead,
} from "@/components/ui/primitives";
import {
  destinationsWithCounts,
  listHotels,
  listTours,
  listVehicles,
  type CatalogueHotel,
  type CatalogueTour,
  type CatalogueVehicle,
} from "@/lib/catalogue";
import type { Destination } from "@/lib/content";
import { collections, journeyImages, TEMBERA } from "@/lib/journeys";
import type { PublicService, Publications } from "@/lib/launch-rules";
import { getFareBoard, type FareBoard } from "@/lib/fare-board";
import { offer } from "@/lib/offer";
import { allDestinations, KIGALI, type Destination as FlightDestination } from "@/lib/flight-destinations";
import { countryName } from "@/lib/flight-geography";
import { platformRating, recentReviews, type PublicReview } from "@/lib/reviews";
import { FilmHero } from "@/components/home/film-hero";
import { ProductBar as ProductBarClient } from "@/components/home/product-bar";
import { InMotion, TrailPhotos } from "@/components/home/media-sections";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

// Listings come from the database. Edits refresh this at once; this is only the safety net.
export const revalidate = 300;

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [site, tours, hotels, vehicles, destinations, rating, reviews, nextEdition, fares] =
    await Promise.all([
      getSite(),
      listTours(),
      listHotels(),
      listVehicles(),
      destinationsWithCounts(),
      platformRating(),
      recentReviews(3),
      // The soonest Tembera edition, if one is scheduled. Never fails the page.
      listEditions(1).then((list) => list[0]).catch(() => undefined),
      // Recent fares from Kigali for the fares band. Returns an empty board on any failure.
      getFareBoard(),
    ]);
  const { publications } = site;
  const flight = publications.FLIGHT !== "HIDDEN";
  const trips = publications.TRIP !== "HIDDEN";

  return (
    <PageShell overHero>
      <script
        type="application/ld+json"
        // Built from Admin → Settings, never from visitor input; "<" is escaped all the same.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organisationLd(site)).replace(/</g, "\\u003c") }}
      />
      {/* Order follows what we sell: trips, then air tickets, then the reasons to trust us, then the rest. */}
      <Hero
        title={site.heroTitle}
        subtitle={site.heroSubtitle}
        publications={publications}
        video={site.heroVideo}
        rating={rating}
      />
      <Products publications={publications} />
      {trips && <Journeys />}
      {trips && <FeaturedTours tours={tours} />}
      {trips && (
        <TemberaBand>{nextEdition ? <NextEdition edition={nextEdition} /> : null}</TemberaBand>
      )}
      {flight && <FlightFares board={fares} publications={publications} />}
      <Testimonials rating={rating} reviews={reviews} />
      <HowItWorks publications={publications} />
      {trips && <Destinations destinations={destinations} />}
      <InMotion preload={site.heroVideo} />
      <Occasions publications={publications} />
      <Stays hotels={hotels} />
      <Fleet vehicles={vehicles} />
      <TrailPhotos />
      <Questions />
      <ClosingCall publications={publications} />
      <ProductBar publications={publications} />
    </PageShell>
  );
}

/* ==================================================================== Hero */

/**
 * The hero is the Rwanda film in HD, full-bleed behind the type, framed by
 * Imigongo corners, with a sound button in the corner. Deliberately few
 * words: the headline, the two things we sell (trips in gold, air tickets
 * beside them), and the rating once there are enough reviews to mean
 * something.
 */
function Hero({
  title,
  subtitle,
  publications,
  video,
  rating,
}: {
  title: string;
  subtitle: string;
  publications: Publications;
  /** Admin → Settings: play the silent loop, or show the still only. */
  video: boolean;
  rating: { value: number | null; count: number };
}) {
  const { flight, trips, flightAction, tripAction } = offer(publications);
  return (
    <FilmHero video={video} next="services" className="-mt-[4.5rem] lg:-mt-24">
      <div className="flex max-w-4xl flex-col items-center text-center">
        <h1 className="on-media text-display-lg text-white">
          <span className="reveal-line">
            <span className="pb-[0.14em] [animation-delay:200ms]">{title}</span>
          </span>
          <span className="reveal-line">
            <em className="pb-[0.1em] text-[0.56em] leading-[1.05] text-sun-400 [animation-delay:320ms]">
              {subtitle}
            </em>
          </span>
        </h1>

        {/* What we sell, in order: trips in gold, air tickets beside them. */}
        <div className="anim-rise mt-9 flex w-full flex-col items-center justify-center gap-3 [animation-delay:560ms] sm:mt-11 sm:w-auto sm:flex-row">
          {trips || !flight ? (
            <Button
              href={trips ? "/experiences" : "/enquire"}
              variant="accent"
              size="lg"
              data-service={trips ? "TRIP" : undefined}
              data-placement="HOME_HERO"
              className="w-full max-w-xs sm:w-auto"
            >
              <Compass className="size-4" aria-hidden />
              {trips ? tripAction : "Plan your journey"}
            </Button>
          ) : null}
          {flight ? (
            <Button
              href="/flights"
              variant={trips ? "outline" : "accent"}
              size="lg"
              data-service="FLIGHT"
              data-placement="HOME_HERO"
              className={cn(
                "w-full max-w-xs sm:w-auto",
                trips &&
                  "border-white/50 bg-black/15 text-white backdrop-blur-sm hover:border-bone-50 hover:bg-bone-50 hover:text-forest-950",
              )}
            >
              <Plane className="size-4" aria-hidden />
              {flightAction}
            </Button>
          ) : null}
        </div>

        {rating.value !== null && rating.count >= 5 ? (
          <div className="anim-rise mt-7 flex justify-center [animation-delay:680ms] sm:mt-8">
            <Link
              href="/reviews"
              className="on-media inline-flex items-center gap-1.5 text-sm text-white/85 underline-offset-4 hover:underline"
            >
              <span aria-hidden className="text-sun-400">★</span>
              <span className="tnum font-semibold text-white">{rating.value.toFixed(1)}</span>
              <span>from {rating.count} travellers</span>
            </Link>
          </div>
        ) : null}
      </div>
    </FilmHero>
  );
}

/* ================================================================ Products */

/**
 * Straight after the hero: the two products as two large doors, trips
 * first, each with
 * one line on what the client gets and how it is bought. Everything else the
 * desk arranges sits underneath as plain links, there when wanted, never
 * competing.
 */
const alsoArranged: { label: string; href: string; service: PublicService }[] = [
  { label: TEMBERA.name, href: TEMBERA.href, service: "TRIP" },
  { label: "Hotels", href: "/hotels", service: "STAY" },
  { label: "Airport transfers", href: "/transfers", service: "TRANSPORT" },
  { label: "Events & Business", href: "/events-business", service: "EVENT" },
  { label: "Groups & Schools", href: "/groups", service: "GROUP" },
];

function Products({ publications }: { publications: Publications }) {
  const { flight, trips, flightAction, tripAction } = offer(publications);
  const { tripDirect, flightDirect } = offer(publications);
  const doors = [
    trips && {
      key: "trip",
      service: "TRIP",
      href: "/experiences",
      image: journeyImages.safari,
      position: "center 35%",
      eyebrow: "Trips & safaris",
      title: "Rwanda,",
      titleEm: "planned for you",
      line: tripDirect
        ? "Gorillas, safaris and Lake Kivu. Book a set trip or have one built around your dates."
        : "Gorillas, safaris and Lake Kivu, planned around your dates and confirmed in writing.",
      action: tripAction,
      icon: Compass,
      lead: true,
    },
    flight && {
      key: "flight",
      service: "FLIGHT",
      href: "/flights",
      image: journeyImages.flights,
      position: "center 55%",
      eyebrow: "Air tickets",
      title: "Your flights,",
      titleEm: "ticketed in Kigali",
      line: flightDirect
        ? "Live fares across airlines. Pay in francs with MoMo, Airtel Money or card."
        : "Our desk compares airlines for your dates and sends fares in writing.",
      action: flightAction,
      icon: Plane,
      lead: !trips,
    },
  ].filter(Boolean) as {
    key: string;
    service: PublicService;
    href: string;
    image: string;
    position: string;
    eyebrow: string;
    title: string;
    titleEm: string;
    line: string;
    action: string;
    icon: typeof Plane;
    lead: boolean;
  }[];
  const more = alsoArranged.filter((m) => publications[m.service] !== "HIDDEN");
  if (doors.length === 0 && more.length === 0) return null;

  return (
    <section id="services" className="on-dark relative scroll-mt-20 overflow-hidden bg-forest-950 pb-16 pt-4 sm:pb-20">
      <div aria-hidden className="contours-light absolute inset-0 opacity-[0.04]" />
      <Container wide className="relative">
        <ul className={cn("grid gap-4 lg:gap-5", doors.length > 1 && "md:grid-cols-2")}>
          {doors.map(({ key, icon: Icon, ...d }) => (
            <li key={key}>
              <Link
                href={d.href}
                data-service={d.service}
                data-placement="HOME_SERVICES"
                className="group relative flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-[var(--radius-panel)] bg-forest-900 p-6 text-white ring-1 ring-white/10 sm:min-h-[26rem] sm:p-9 lg:min-h-[30rem]"
              >
                <Image
                  src={d.image}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-105"
                  style={{ objectPosition: d.position }}
                />
                <span aria-hidden className="scrim-deep absolute inset-0" />
                <span className="relative inline-flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.16em] text-sun-300">
                  <Icon className="size-3.5" aria-hidden />
                  {d.eyebrow}
                </span>
                <span className="on-media relative mt-3 font-display text-[2rem] leading-[1.04] sm:text-[2.6rem]">
                  {d.title} <em className="text-sun-400">{d.titleEm}</em>
                </span>
                <span className="relative mt-3 max-w-md text-[1.0625rem] leading-relaxed text-white/88">
                  {d.line}
                </span>
                <span
                  className={cn(
                    "relative mt-6 inline-flex h-12 w-fit items-center gap-2 rounded-full px-6 text-sm font-semibold transition-colors duration-300",
                    d.lead
                      ? "bg-sun-500 text-forest-950 group-hover:bg-sun-300"
                      : "bg-white text-forest-950 group-hover:bg-sun-500",
                  )}
                >
                  {d.action}
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {more.length > 0 ? (
          <nav aria-label="Also arranged by our desk" className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <span className="text-2xs font-bold uppercase tracking-[0.2em] text-white/55">Also arranged</span>
            {more.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                data-service={m.service}
                data-placement="HOME_SERVICES"
                className="inline-flex items-center gap-1 font-semibold text-white/85 transition-colors hover:text-sun-300"
              >
                {m.label}
                <ArrowUpRight className="size-3.5 text-white/45" aria-hidden />
              </Link>
            ))}
          </nav>
        ) : null}
      </Container>
    </section>
  );
}

/* ============================================================ Flight fares */

/**
 * Where people fly from Kigali, as boarding-pass cards: the country's flag,
 * the city, the route and the distance (great-circle, from the airports'
 * coordinates). Real recent fares replace the distance when the fare check
 * has them. Each card opens that route's page. Never shows an invented price.
 */
const FEATURED_ROUTES = ["NBO", "EBB", "DAR", "ADD", "JNB", "DXB", "BRU", "LHR"];

/** Great-circle distance from Kigali, rounded to 10 km. */
function kmFromKigali(place: FlightDestination) {
  if (place.lat === undefined || place.lon === undefined) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const [lat1, lon1, lat2, lon2] = [KIGALI.lat, KIGALI.lon, place.lat, place.lon].map(rad);
  const h = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
  return Math.round((2 * 6371 * Math.asin(Math.sqrt(h))) / 10) * 10;
}

function FlightFares({ board, publications }: { board: FareBoard; publications: Publications }) {
  const { flightAction } = offer(publications);
  const fares = [...board.cheap, ...board.deals];
  const codes = [...new Set([...board.popular.map((p) => p.place.code), ...FEATURED_ROUTES])].slice(0, 8);
  const routes = codes
    .map((code) => allDestinations.find((d) => d.code === code))
    .filter((d): d is FlightDestination => !!d)
    .map((place) => {
      const fare = fares.filter((f) => f.place.code === place.code)[0];
      return { place, fare, km: kmFromKigali(place) };
    });
  if (routes.length === 0) return null;

  return (
    <section className="on-dark relative overflow-hidden bg-[#061a13] py-20 sm:py-24">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: "radial-gradient(45% 60% at 85% 20%, rgb(47 128 96 / 0.3), transparent 70%), radial-gradient(40% 50% at 0% 100%, rgb(248 195 0 / 0.06), transparent 70%)" }}
      />
      <Container wide className="relative">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Eyebrow className="text-sun-300">Air tickets from Kigali</Eyebrow>
            <h2 className="mt-3 text-display-sm text-white">
              Fly anywhere, <em className="text-sun-400">ticketed in Kigali</em>
            </h2>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-white/75">
              The routes our travellers book most. Our desk compares the airlines for your dates and stays with your
              ticket until you land.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href="/flights" variant="accent" data-service="FLIGHT" data-placement="HOME_FARES">
              <Plane className="size-4" aria-hidden />
              {flightAction}
            </Button>
            <Button
              href="/flights#routes"
              variant="outline"
              className="border-white/30 text-white hover:border-bone-50 hover:bg-bone-50 hover:text-forest-950"
            >
              All routes
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>

        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 lg:gap-4">
          {routes.map(({ place, fare, km }) => (
            <li key={place.code}>
              <Link
                href={fare ? `/flights?from=KGL&to=${place.code}&depart=${fare.date}#flight-request` : `/flights/to/${place.code.toLowerCase()}`}
                data-service="FLIGHT"
                data-placement="HOME_FARES"
                className="group relative flex h-full flex-col overflow-hidden rounded-[1.25rem] bg-white/[0.06] p-5 ring-1 ring-white/10 backdrop-blur-sm transition duration-300 [transition-timing-function:var(--ease-out-expo)] hover:-translate-y-1 hover:bg-white/[0.1] hover:ring-sun-400/50"
              >
                <span className="flex items-center gap-3">
                  <Image
                    src={`/media/flags/${place.country.toLowerCase()}.svg`}
                    alt=""
                    width={40}
                    height={40}
                    unoptimized
                    className="size-10 shrink-0 rounded-full object-cover ring-2 ring-white/20"
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-display text-xl leading-tight text-white">{place.city}</span>
                    <span className="block truncate text-xs text-white/60">{countryName(place.country)}</span>
                  </span>
                </span>

                {/* The route, as on a boarding pass. */}
                <span aria-hidden className="mt-5 flex items-center gap-2 text-[0.8125rem] font-semibold tracking-[0.08em] text-white/85">
                  KGL
                  <span className="relative flex flex-1 items-center">
                    <span className="h-px w-full border-t border-dashed border-white/30" />
                    <Plane className="absolute left-1/2 size-4 -translate-x-1/2 rotate-45 fill-sun-400 text-sun-400 transition-transform duration-500 group-hover:translate-x-[calc(-50%+12px)]" />
                  </span>
                  {place.code}
                </span>

                <span className="mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
                  {fare ? (
                    <span>
                      <span className="block text-2xs font-semibold uppercase tracking-[0.12em] text-white/55">
                        From · {new Date(`${fare.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}
                      </span>
                      <span className="tnum font-display text-xl text-sun-300">{fare.price}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-white/60">
                      {km ? <span className="tnum">{km.toLocaleString("en-GB")} km from Kigali</span> : "Fares checked for your dates"}
                    </span>
                  )}
                  <ArrowUpRight className="size-4 shrink-0 text-white/50 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sun-300" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {fares.length ? (
          <p className="mt-5 text-xs text-white/50">
            Fares are one adult, economy, recently found by our fare check. Airlines change fares often; the price is confirmed before you pay.
          </p>
        ) : null}
      </Container>
    </section>
  );
}

/* ================================================================ Journeys */

/** The ways to travel, as four tall frames: three collections and the safaris. */
function Journeys() {
  const frames = [
    ...collections.map((c) => ({
      href: `/experiences/${c.slug}`,
      eyebrow: c.eyebrow,
      name: c.name,
      blurb: c.blurb,
      image: c.image,
      position: c.imagePosition,
    })),
    {
      href: "/tours",
      eyebrow: "Tours & safaris",
      name: "Into the parks",
      blurb: "Gorillas, chimpanzees and the Big Five",
      image: journeyImages.safari,
      position: "center 40%",
    },
  ];
  return (
    <section className="overflow-hidden py-20 sm:py-28">
      <Container wide>
        <SectionHead
          eyebrow="Tours & Experiences"
          title={
            <>
              Choose your <em>kind of journey</em>
            </>
          }
          lede="Private or shared, a day or a fortnight. Each one is planned for your dates and confirmed in a written quote."
          action={
            <Button href="/experiences" variant="outline">
              All experiences
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          }
        />

        <ul className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-14 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0">
          {frames.map((frame, i) => (
            <li
              key={frame.href}
              className={cn(
                "w-[76vw] max-w-[21rem] shrink-0 snap-center lg:w-auto lg:max-w-none",
                // Alternate frames sit a little lower, so the row reads as hung by hand.
                i % 2 === 1 && "lg:mt-10",
              )}
            >
              <Link
                href={frame.href}
                className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[var(--radius-panel)] bg-forest-950 p-6 text-white"
              >
                <Image
                  src={frame.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, 76vw"
                  className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-105"
                  style={frame.position ? { objectPosition: frame.position } : undefined}
                />
                <span aria-hidden className="scrim-b absolute inset-0" />
                <span
                  aria-hidden
                  className="absolute right-5 top-5 grid size-10 place-items-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-md transition-colors duration-500 group-hover:bg-sun-500 group-hover:text-forest-950"
                >
                  <ArrowUpRight className="size-4" />
                </span>
                <span className="relative text-2xs font-semibold uppercase tracking-[0.16em] text-sun-300">
                  {frame.eyebrow}
                </span>
                <span className="on-media relative mt-2 font-display text-[1.875rem] leading-[1.05]">
                  {frame.name}
                </span>
                <span className="relative mt-2 text-[0.9375rem] leading-snug text-white/85">
                  {frame.blurb}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* =============================================================== Occasions */

const occasions = [
  {
    service: "EVENT" as const,
    href: "/weddings",
    eyebrow: "Weddings & events",
    title: "Your wedding,",
    titleEm: "held in the hills.",
    body: "We reserve the venue for your date, bring your guests to it and plan the honeymoon that follows.",
    cta: "Check a date",
    image: journeyImages.weddings,
    position: "center 60%",
  },
  {
    service: "GROUP" as const,
    href: "/groups",
    eyebrow: "Groups & schools",
    title: "Travel together,",
    titleEm: "planned as one.",
    body: "School trips, teams and associations: one brief, one quote and a journey for everyone on it.",
    cta: "Plan a group trip",
    image: journeyImages.groups,
    position: "center 45%",
  },
];

/** The two occasions people travel for together. Each hides with its service. */
function Occasions({ publications }: { publications: Publications }) {
  const shown = occasions.filter((o) => publications[o.service] !== "HIDDEN");
  if (shown.length === 0) return null;
  return (
    <section className="py-20 sm:py-28">
      <Container wide>
        <SectionHead
          eyebrow="For the days that matter"
          title={
            <>
              When everyone <em>travels together</em>
            </>
          }
          lede="A marriage, a class, a team. The same desk plans the journey for all of them."
        />
        <ul className={cn("mt-10 grid gap-4 lg:mt-14 lg:gap-5", shown.length > 1 && "lg:grid-cols-2")}>
          {shown.map((o) => (
            <li key={o.href}>
              <Link
                href={o.href}
                data-service={o.service}
                data-placement="HOME_SERVICES"
                className="group relative flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-[var(--radius-panel)] bg-forest-950 p-7 text-white sm:min-h-[32rem] sm:p-10"
              >
                <Image
                  src={o.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-105"
                  style={{ objectPosition: o.position }}
                />
                <span aria-hidden className="scrim-deep absolute inset-0" />
                <span className="relative text-2xs font-semibold uppercase tracking-[0.16em] text-sun-300">
                  {o.eyebrow}
                </span>
                <span className="on-media relative mt-3 font-display text-[2.25rem] leading-[1.02] sm:text-5xl">
                  {o.title} <em className="text-sun-400">{o.titleEm}</em>
                </span>
                <span className="relative mt-4 max-w-md text-[1.0625rem] leading-relaxed text-white/88">
                  {o.body}
                </span>
                <span className="relative mt-7 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-forest-950 transition-colors duration-300 group-hover:bg-sun-500">
                  {o.cta}
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ============================================================== HowItWorks */

const steps = [
  ["Tell us your plans", "Share dates, preferences and how we can reach you."],
  ["Review a written quote", "Check the total, service fee, validity and supplier conditions."],
  ["Accept and arrange payment", "Use approved instructions. Finance verifies funds before supplier processing."],
  ["Receive confirmation", "Supplier checks and confirmed references complete the arrangement."],
] as const;

function HowItWorks({ publications }: { publications: Publications }) {
  const { flight, trips, flightAction, tripAction } = offer(publications);
  return (
    <section className="border-b border-[var(--line)] bg-bone-100 py-20 sm:py-28">
      <Container
        wide
        className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-20"
      >
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-3 text-display-sm">
            Clear steps <em>before you commit</em>
          </h2>
          <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
            {flight
              ? "Whether it is a week on safari or the flight that gets you here, the same travel desk checks every detail and puts it in writing first."
              : "One travel desk checks every detail of your journey and puts it in writing first."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {trips ? (
              <Button href="/experiences" variant="primary" data-service="TRIP" data-placement="HOME_SERVICES">
                <Compass className="size-4" aria-hidden />
                {tripAction}
              </Button>
            ) : null}
            {flight ? (
              <Button
                href="/flights"
                variant={trips ? "outline" : "primary"}
                data-service="FLIGHT"
                data-placement="HOME_SERVICES"
              >
                <Plane className="size-4" aria-hidden />
                {flightAction}
              </Button>
            ) : null}
            <Button href="/how-it-works" variant="quiet">
              The full process
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>

        <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {steps.map(([title, body], i) => (
            <li key={title} className="border-t border-[var(--line-strong)] pt-6">
              <span
                aria-hidden
                className="display-italic tnum font-display text-2xl text-clay-600"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-2xl">{title}</h3>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">
                {body}
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ============================================================ Destinations */

function Destinations({ destinations }: { destinations: Destination[] }) {
  return (
    <section className="overflow-hidden py-20 sm:py-28">
      <Container wide>
        <SectionHead
          eyebrow="Destinations"
          title="Rwanda's parks and places"
          lede="From the gorilla slopes of Volcanoes National Park to Nyungwe's canopy, Akagera's savannah and Kigali's hills."
          action={
            <Button href="/tours" variant="outline">
              All destinations
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          }
        />

        {/* A swipe rail on phones; on desktop one row where the panel under the pointer widens. */}
        <ul className="dest-rail no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-14 lg:h-[34rem] lg:gap-3 lg:overflow-visible lg:px-0">
          {destinations.map((d, i) => (
            <li
              key={d.slug}
              className="h-[27rem] w-[78vw] max-w-[22rem] shrink-0 snap-center lg:h-auto lg:w-auto lg:max-w-none lg:shrink"
            >
              <DestinationPanel destination={d} index={i} className="h-full" />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* =========================================================== FeaturedTours */

// Approved, published offers only. With none, the section stays off the page.
function FeaturedTours({ tours }: { tours: CatalogueTour[] }) {
  if (tours.length === 0) return null;
  return (
    <section className="relative overflow-hidden bg-bone-100 py-20 sm:py-28">
      <div aria-hidden className="contours absolute inset-0 opacity-[0.035]" />
      <Container wide className="relative">
        <SectionHead
          eyebrow="Tours & Safaris"
          title={
            <>
              Itineraries to start <em>a conversation</em>
            </>
          }
          lede="Review the offer details, then ask for a quote for your dates."
          action={
            <Button href="/tours" variant="primary">
              Browse all safaris
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          }
        />

        {/* Swipe rail on phones, so three trips don't cost three screens of scrolling. */}
        <div className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-14 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
          {tours.slice(0, 3).map((tour, i) => (
            <TourCard
              key={tour.slug}
              tour={tour}
              priority={i === 0}
              className="w-[84vw] max-w-[22rem] shrink-0 snap-center sm:w-[44vw] lg:w-auto lg:max-w-none"
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* =================================================================== Stays */

function Stays({ hotels }: { hotels: CatalogueHotel[] }) {
  if (hotels.length === 0) return null;
  return (
    <section className="py-20 sm:py-28">
      <Container
        wide
        className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-20"
      >
        {/* The heading holds still while the list scrolls past it. */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHead
            eyebrow="Hotels & Concierge"
            title="Somewhere good to land"
            lede="Lodges, lakeside stays and city suites, with the travel desk behind every enquiry."
          />
          <Button href="/hotels" variant="outline" className="mt-8">
            See all stays
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>

        <div className="flex flex-col gap-5">
          {hotels.slice(0, 3).map((hotel) => (
            <HotelCard key={hotel.slug} hotel={hotel} />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* =================================================================== Fleet */

function Fleet({ vehicles }: { vehicles: CatalogueVehicle[] }) {
  if (vehicles.length === 0) return null;
  return (
    <section className="border-t border-[var(--line)] bg-bone-100 py-20 sm:py-28">
      <Container wide>
        <SectionHead
          eyebrow="Car Hire"
          title="A vehicle that suits the road"
          lede="Self-drive or chauffeured, from compact city SUVs to safari-rigged 4x4s."
          action={
            <Button href="/cars" variant="outline">
              See the full fleet
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          }
        />
        <div className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:mt-14 lg:grid-cols-4 lg:gap-6">
          {vehicles.slice(0, 4).map((v) => (
            <VehicleCard
              key={v.slug}
              vehicle={v}
              className="w-[78vw] max-w-[20rem] shrink-0 snap-center sm:w-auto sm:max-w-none"
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ============================================================ Testimonials */

// Published reviews only. Until there are some, the section stays off the page rather than showing invented quotes.
function Testimonials({
  rating,
  reviews,
}: {
  rating: { value: number | null; count: number };
  reviews: PublicReview[];
}) {
  if (reviews.length === 0 || rating.value === null) return null;

  return (
    <section className="border-y border-[var(--line)] bg-bone-100 py-20 sm:py-28">
      <Container wide>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow>Reviews</Eyebrow>
            <h2 className="mt-3 text-display-sm">What travellers told us</h2>
          </div>
          <Rating value={rating.value} count={rating.count} className="text-base" />
        </div>

        <div className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-3 lg:gap-6">
          {reviews.map((r) => (
            <figure
              key={r.id}
              className="flex flex-col rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-7"
            >
              <Rating value={r.rating} />
              <blockquote className="mt-5 flex-1 font-display text-xl leading-snug text-[var(--ink)]">
                {r.comment}
              </blockquote>
              <figcaption className="mt-6 border-t border-[var(--line)] pt-5">
                <p className="font-medium">{r.authorName}</p>
                <p className="mt-0.5 text-sm text-[var(--ink-faint)]">{r.subject}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <Button href="/reviews" variant="quiet" className="mt-8">
          Read all reviews
          <ArrowRight className="size-4" aria-hidden />
        </Button>
      </Container>
    </section>
  );
}

/* =============================================================== Questions */

const questions = [
  [
    "Does an enquiry reserve a flight or service?",
    "No. We check options first. A written quote states its validity and any supplier conditions; confirmation follows acceptance, payment verification and supplier checks.",
  ],
  [
    "What is included in the price?",
    "Your quote separates supplier charges and our service fee, with taxes, exclusions and payment deadlines stated for your arrangement.",
  ],
  [
    "Can I change or cancel?",
    "Contact the travel desk with your reference. Changes, cancellation charges and refund eligibility depend on the terms of your accepted quote and the supplier.",
  ],
  [
    "How do I get help after confirmation?",
    "Use the contact details on the Support page and include your reference. The team records an owner and next action for your case.",
  ],
] as const;

function Questions() {
  return (
    <section className="py-20 sm:py-28">
      <Container
        wide
        className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-20"
      >
        <div>
          <Eyebrow>Before you enquire</Eyebrow>
          <h2 className="mt-3 text-display-sm">Questions, answered</h2>
          <ul className="mt-8 space-y-3 text-[0.9375rem] font-medium">
            {[
              ["Support & changes", "/support"],
              ["Cancellation terms", "/legal/cancellation"],
              ["Privacy notice", "/legal/privacy"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="inline-flex items-center gap-2 underline decoration-[var(--line-strong)] underline-offset-4 transition-colors hover:decoration-forest-700"
                >
                  {label}
                  <ArrowUpRight className="size-3.5 text-forest-700" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <FaqList items={questions} />
      </Container>
    </section>
  );
}

/* ============================================================= ClosingCall */

function ClosingCall({ publications }: { publications: Publications }) {
  const { flight, trips, flightAction, tripAction } = offer(publications);
  return (
    <section className="on-dark relative overflow-hidden bg-forest-950 py-20 sm:py-28">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(55% 90% at 85% 10%, rgb(47 128 96 / 0.5), transparent 70%)",
        }}
      />
      <div aria-hidden className="contours-light absolute inset-0 opacity-[0.05]" />
      <Container wide className="relative">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Eyebrow className="text-sun-300">Ready when you are</Eyebrow>
            <h2 className="mt-3 text-display-sm text-white">
              Tell us where you are going. <em className="text-sun-400">We will take it from there.</em>
            </h2>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            {trips || !flight ? (
              <Button
                href={trips ? "/experiences" : "/enquire"}
                variant="accent"
                size="lg"
                data-service={trips ? "TRIP" : undefined}
                data-placement="HOME_SERVICES"
              >
                <Compass className="size-4" aria-hidden />
                {trips ? tripAction : "Plan your journey"}
              </Button>
            ) : null}
            {flight ? (
              <Button
                href="/flights"
                variant={trips ? "outline" : "accent"}
                size="lg"
                data-service="FLIGHT"
                data-placement="HOME_SERVICES"
                className={cn(trips && "border-white/40 text-white hover:border-bone-50 hover:bg-bone-50 hover:text-forest-950")}
              >
                <Plane className="size-4" aria-hidden />
                {flightAction}
              </Button>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}

/** Phones: the two products, trips first, stay a thumb away once the hero has scrolled off. */
function ProductBar({ publications }: { publications: Publications }) {
  const { flight, trips, flightShort, tripShort } = offer(publications);
  if (!flight && !trips) return null;
  return <ProductBarClient trip={trips ? tripShort : null} flight={flight ? flightShort : null} />;
}

/** Who we are, for search engines: the business, its contacts and the country it serves. */
function organisationLd(site: Awaited<ReturnType<typeof getSite>>) {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: site.name,
    legalName: site.legalName,
    description: site.description,
    url: siteMeta.url,
    logo: `${siteMeta.url}/icon.png`,
    image: `${siteMeta.url}/opengraph-image.png`,
    email: site.contact.email || undefined,
    telephone: site.contact.phone || undefined,
    address: { "@type": "PostalAddress", addressLocality: "Kigali", addressCountry: "RW" },
    areaServed: { "@type": "Country", name: "Rwanda" },
    sameAs: site.socials.map((link) => link.url),
  };
}
