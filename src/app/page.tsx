import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass, Plane } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { TourCard } from "@/components/cards/listing-cards";
import { Button } from "@/components/ui/button";
import { Container, SectionHead } from "@/components/ui/primitives";
import { listTours, type CatalogueTour } from "@/lib/catalogue";
import { journeyImages, TEMBERA } from "@/lib/journeys";
import type { PublicService, Publications } from "@/lib/launch-rules";
import { getFareBoard, type FareBoard } from "@/lib/fare-board";
import { offer } from "@/lib/offer";
import { allDestinations, KIGALI, routePath, type Destination as FlightDestination } from "@/lib/flight-destinations";
import { countryName } from "@/lib/flight-geography";
import { platformRating } from "@/lib/reviews";
import { publicListings } from "@/lib/public-listings";
import { stayLink } from "@/lib/stays";
import { FilmHero } from "@/components/home/film-hero";
import { ParksBand } from "@/components/journey/park-cards";
import { ProofBand } from "@/components/home/proof-band";
import { RouteMap, type MapRoute } from "@/components/home/route-map";
import { ProductBar as ProductBarClient } from "@/components/home/product-bar";
import { getSite } from "@/lib/settings";
import { flightsSoldOnline } from "@/lib/flight-shop";
import { withSharing } from "@/lib/seo";
import { homeTitle } from "@/lib/titles";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

// Listings come from the database. Edits refresh this at once; this is only the safety net.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { name, description } = await getSite();
  return withSharing({
    title: { absolute: homeTitle(name) },
    description,
    alternates: { canonical: "/" },
  });
}

export default async function HomePage() {
  const [site, tours, rating, listings, fares, flightsOnline] = await Promise.all([
    getSite(),
    listTours(),
    platformRating(),
    publicListings(),
    // Recent fares from Kigali for the fares band. Returns an empty board on any failure.
    getFareBoard(),
    flightsSoldOnline(),
  ]);
  const { publications } = site;
  const live = { flightsOnline };
  const flight = publications.FLIGHT !== "HIDDEN";
  const trips = publications.TRIP !== "HIDDEN";

  return (
    <PageShell overHero welcome="full">
      {/* The film, the two doors, one row of trips, where people fly, then the four parks. */}
      <Hero
        title={site.heroTitle}
        subtitle={site.heroSubtitle}
        publications={publications}
        live={live}
        video={site.heroVideo}
        rating={rating}
      />
      <Products publications={publications} live={live} hasStays={listings.stays} />
      <ProofBand site={site} />
      {trips && <FeaturedTours tours={tours} />}
      {flight && <FlightFares board={fares} publications={publications} live={live} />}
      {trips && (
        <>
          {/* The route map is near-black. The Imigongo seam is the joint before the parks. */}
          {flight ? <div aria-hidden className="imigongo-band" /> : null}
          <ParksBand tone="home" />
        </>
      )}
      <ProductBar publications={publications} live={live} />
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
  live,
  video,
  rating,
}: {
  title: string;
  subtitle: string;
  publications: Publications;
  live: Live;
  /** Admin → Settings: play the silent loop, or show the still only. */
  video: boolean;
  rating: { value: number | null; count: number };
}) {
  const { flight, trips, flightAction, tripAction } = offer(publications, live);
  return (
    <FilmHero video={video} next="services" className="-mt-[4.5rem] lg:-mt-24">
      <div className="flex max-w-4xl flex-col items-center text-center">
        <h1 className="on-media text-display-lg text-white">
          <span className="reveal-line">
            <span className="pb-[0.14em] [animation-delay:200ms]">{title}</span>
          </span>{" "}
          <span className="reveal-line">
            <em className="pb-[0.1em] text-[0.56em] leading-[1.05] text-sun-100 [animation-delay:320ms]">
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
  { label: "Hotels", href: "/hotels", service: "STAY" }, // an enquiry link while no stays are listed
  { label: "Airport transfers", href: "/transfers", service: "TRANSPORT" },
  { label: "Events & Business", href: "/events-business", service: "EVENT" },
  { label: "Groups & Schools", href: "/groups", service: "GROUP" },
];

type Live = { flightsOnline: boolean };

function Products({ publications, live, hasStays }: { publications: Publications; live: Live; hasStays: boolean }) {
  const { flight, trips, flightAction, tripAction, tripDirect, flightDirect } = offer(publications, live);
  const doors = [
    trips && {
      key: "trip",
      service: "TRIP",
      href: "/experiences",
      // Not the gorilla again: the hero is already the gorilla film.
      image: journeyImages.kivu,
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
      // Ticketing is only claimed once flights are bought online; until then the desk quotes.
      titleEm: flightDirect ? "ticketed in Kigali" : "quoted in Kigali",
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
  const more = alsoArranged.filter((m) => publications[m.service] !== "HIDDEN").map((m) => stayLink(m, hasStays));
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
                  {d.title} <em className="text-sun-100">{d.titleEm}</em>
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
 * Where people fly from Kigali, as an airline route map (RouteMap): each city
 * placed by its real bearing and distance from Kigali, with its flag. A real
 * recent fare shows when the fare check has one; nothing is ever invented.
 * Spread round the compass so no two labels collide: east and south Africa,
 * the Gulf, Europe, West Africa.
 */
const FEATURED_ROUTES = ["NBO", "EBB", "DAR", "ADD", "JNB", "DXB", "IST", "BRU", "LOS"];

/** Distance (km, great-circle, rounded to 10) and bearing (degrees from north) from Kigali. */
function fromKigali(place: FlightDestination) {
  if (place.lat === undefined || place.lon === undefined) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const [p1, l1, p2, l2] = [KIGALI.lat, KIGALI.lon, place.lat, place.lon].map(rad);
  const dl = l2 - l1;
  const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  const km = Math.round((2 * 6371 * Math.asin(Math.sqrt(h))) / 10) * 10;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return { km, bearing };
}

function FlightFares({ board, publications, live }: { board: FareBoard; publications: Publications; live: Live }) {
  const { flightAction } = offer(publications, live);
  const fares = [...board.cheap, ...board.deals];
  const routes: MapRoute[] = FEATURED_ROUTES.flatMap((code) => {
    const place = allDestinations.find((d) => d.code === code);
    const geo = place && fromKigali(place);
    if (!place || !geo) return [];
    const fare = fares.find((f) => f.place.code === code);
    return [
      {
        code,
        city: place.city,
        country: place.country,
        countryName: countryName(place.country),
        ...geo,
        href: fare ? `/flights?from=KGL&to=${code}&depart=${fare.date}#flight-request` : routePath(place),
        fare: fare?.price,
      },
    ];
  });
  if (routes.length === 0) return null;

  return (
    <section className="on-dark overflow-hidden bg-[#061a13] py-16 sm:py-24">
      <Container wide>
        <RouteMap
          routes={routes}
          flightAction={flightAction}
          intro={
            <>
              <h2 className="text-display-sm text-white">Where people fly from Kigali</h2>
              <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-white/70">
                Point at a city to see the route. Our desk compares the airlines for your dates and looks
                after the ticket until you land.
              </p>
            </>
          }
        />
      </Container>
    </section>
  );
}

/* =========================================================== FeaturedTours */

// Approved, published offers only. With none, the section stays off the page.
function FeaturedTours({ tours }: { tours: CatalogueTour[] }) {
  // One trip per series and per photograph, so the row shows four different
  // trips rather than one trip in four sizes.
  const seen = new Set<string>();
  const picks = tours
    .filter((t) => t.collection !== "TEMBERA")
    .filter((t) => {
      const keys = [t.series ?? t.slug, t.image ?? t.slug];
      if (keys.some((k) => seen.has(k))) return false;
      keys.forEach((k) => seen.add(k));
      return true;
    })
    .slice(0, 4);
  if (picks.length === 0) return null;
  return (
    <section className="py-20 sm:py-24">
      <Container wide>
        <SectionHead
          eyebrow="Tours & Safaris"
          title="Trips people choose most"
          lede="Set plans with a guide price. Ask for your dates and we confirm everything in writing."
          action={
            <Button href="/tours" variant="outline">
              See every trip
            </Button>
          }
        />
        {/* Swipe rail on phones, so four trips don't cost four screens of scrolling. */}
        <div className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-12 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0">
          {picks.map((tour, i) => (
            <TourCard
              key={tour.slug}
              tour={tour}
              priority={i === 0}
              className="w-[72vw] max-w-[19rem] shrink-0 snap-start sm:w-[40vw] lg:w-auto lg:max-w-none"
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

/** Phones: the two products, trips first, stay a thumb away once the hero has scrolled off. */
function ProductBar({ publications, live }: { publications: Publications; live: Live }) {
  const { flight, trips, flightShort, tripShort } = offer(publications, live);
  if (!flight && !trips) return null;
  return <ProductBarClient trip={trips ? tripShort : null} flight={flight ? flightShort : null} />;
}

