import Image from "next/image";
import Link from "next/link";
import { LionBand } from "@/components/journey/lion-band";
import { ArrowRight, ArrowUpRight, Compass, Plane } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { TourCard, TourLead, TourRow } from "@/components/cards/listing-cards";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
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
import { ProofBand } from "@/components/home/proof-band";
import { HomeSearch } from "@/components/home/home-search";
import { LitStatement } from "@/components/home/lit-statement";
import { RwandaOpening, type OpeningPlace } from "@/components/home/rwanda-opening";
import { TemberaBand } from "@/components/journey/tembera-band";
import { GUIDES, guidePath, resolveGuide } from "@/lib/guides";
import { ImigongoRelief } from "@/components/brand/imigongo-relief";
import { ArtTile } from "@/components/art/art-tile";
import { ART_NAME, ART_PATH, type ArtPieceView } from "@/lib/art";
import { listArt } from "@/lib/art-store";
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
  const [site, tours, rating, listings, fares, flightsOnline, art] = await Promise.all([
    getSite(),
    listTours(),
    platformRating(),
    publicListings(),
    // Recent fares from Kigali for the fares band. Returns an empty board on any failure.
    getFareBoard(),
    flightsSoldOnline(),
    listArt().catch((): ArtPieceView[] => []),
  ]);
  const { publications } = site;
  const live = { flightsOnline };
  const flight = publications.FLIGHT !== "HIDDEN";
  const trips = publications.TRIP !== "HIDDEN";

  return (
    <PageShell overHero>
      {/* The film and the search, the two doors, the facts, RWANDA opening onto six places, ways to travel,
          trips with prices, Tembera i Wacu, what to read first, where people fly, and Rwandan art. */}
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
      {trips && (
        <>
          <Statement />
          <RwandaOpening places={PLACES} intro={{ image: "/media/photos/rwanda-sunrise.jpg", position: "62% center" }} />
        </>
      )}
      {trips && <Experiences />}
      {trips && <LionBand />}
      {trips && <FeaturedTours tours={tours} />}
      {trips && <TemberaBand />}
      <ReadFirst />
      {flight && <FlightFares board={fares} publications={publications} live={live} />}
      <ArtStory pieces={art} />
      <ProductBar publications={publications} live={live} />
    </PageShell>
  );
}

/* ==================================================================== Hero */

/**
 * The hero is the Rwanda film in HD, full-bleed behind the type, framed by
 * Imigongo corners, with a sound button in the corner. Deliberately few
 * words: the headline, one sentence, the search (trips first, air tickets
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
  const { flight, trips, flightAction } = offer(publications, live);
  return (
    <FilmHero video={video} next="services" layout="editorial" className="-mt-[4.5rem] lg:-mt-24">
      <div className="max-w-7xl">
        <h1 className="on-media font-display text-[clamp(3.25rem,1.8rem+5.6vw,7.25rem)] font-light leading-[0.96] tracking-[-0.015em] text-white">
          <span className="reveal-line">
            <span className="pb-[0.12em] [animation-delay:200ms]">{title}</span>
          </span>{" "}
          <span className="reveal-line">
            <span className="pb-[0.12em] [animation-delay:320ms]">{subtitle}</span>
          </span>
        </h1>

        <p className="on-media anim-rise mt-4 max-w-xl text-base leading-normal text-white [animation-delay:460ms] sm:text-lg">
          Discover extraordinary landscapes, remarkable wildlife and unforgettable experiences across the Land of a Thousand Hills.
        </p>

        {/* The search, trips first, as travel and airline sites dock it in their hero. */}
        <div className="anim-rise mt-7 [animation-delay:560ms] sm:mt-9">
          <HomeSearch
            trips={trips}
            flights={flight}
            flightAction={flightAction}
            places={allDestinations.map((d) => ({ code: d.code, city: d.city, country: d.country }))}
          />
        </div>

        {rating.value !== null && rating.count >= 5 ? (
          <Link
            href="/reviews"
            className="on-media anim-rise mt-7 inline-flex items-center gap-1.5 text-sm text-white/85 underline-offset-4 [animation-delay:680ms] hover:underline"
          >
            <span aria-hidden className="text-sun-400">★</span>
            <span className="tnum font-semibold text-white">{rating.value.toFixed(1)}</span>
            <span>from {rating.count} travellers</span>
          </Link>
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
  const { flight, trips, flightAction, tripDirect, flightDirect } = offer(publications, live);
  const doors = [
    trips && {
      key: "trip",
      service: "TRIP",
      href: "/experiences",
      // Not the gorilla again: the hero is already the gorilla film.
      image: "/media/photos/nyungwe-tea-road.jpg",
      position: "center 35%",
      eyebrow: "Trips & safaris",
      title: "Rwanda,",
      titleEm: "planned for you",
      line: tripDirect
        ? "Gorillas, safaris and Lake Kivu. Book a set trip or have one built around your dates."
        : "Gorillas, safaris and Lake Kivu, planned around your dates and confirmed in writing.",
      action: "Find trips",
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
    <section id="services" className="scroll-mt-20">
      {/* Two doors, flush and edge to edge, as tall as the screen allows. */}
      <ul className={cn("grid gap-px bg-[var(--paper)]", doors.length > 1 && "md:grid-cols-2")}>
        {doors.map(({ key, icon: Icon, ...d }) => (
          <li key={key}>
            <Link
              href={d.href}
              data-service={d.service}
              data-placement="HOME_SERVICES"
              className="group relative flex min-h-[28rem] flex-col justify-end overflow-hidden bg-forest-950 p-6 text-white sm:min-h-[34rem] sm:p-10 lg:min-h-[min(78vh,46rem)] lg:p-14"
            >
              <Image
                src={d.image}
                alt=""
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-[2s] ease-out group-hover:scale-[1.03]"
                style={{ objectPosition: d.position }}
              />
              <span aria-hidden className="scrim-deep absolute inset-0" />
              <span className="relative inline-flex items-center gap-2 text-sm font-semibold text-white/85">
                <Icon className="size-4" aria-hidden />
                {d.eyebrow}
              </span>
              <span className="on-media relative mt-3 max-w-[14ch] font-display text-[clamp(2.5rem,1.4rem+3.4vw,4.5rem)] font-light leading-[0.98] tracking-[-0.015em]">
                {d.title} {d.titleEm}
              </span>
              <span className="relative mt-4 max-w-md text-[1.0625rem] leading-relaxed text-white/88">{d.line}</span>
              <span
                className={cn(
                  "relative mt-7 inline-flex h-12 w-fit items-center gap-2 rounded-[2px] px-6 text-sm font-semibold transition-colors duration-300",
                  d.lead ? "bg-sun-500 text-forest-950 group-hover:bg-sun-300" : "bg-white text-forest-950 group-hover:bg-sun-500",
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
        <Container wide>
          <nav aria-label="Also arranged by our desk" className="flex flex-wrap items-center gap-x-7 gap-y-3 border-b border-[var(--line)] py-6 text-sm">
            <span className="font-semibold text-[var(--ink)]">Also arranged</span>
            {more.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                data-service={m.service}
                data-placement="HOME_SERVICES"
                className="inline-flex items-center gap-1 text-[var(--ink-muted)] transition-colors hover:text-forest-800"
              >
                {m.label}
                <ArrowUpRight className="size-3.5 opacity-60" aria-hidden />
              </Link>
            ))}
          </nav>
        </Container>
      ) : null}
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
    <section className="on-dark overflow-hidden bg-[#102820] py-16 sm:py-24">
      <Container wide>
        <RouteMap
          routes={routes}
          flightAction={flightAction}
          intro={
            <>
              <h2 className="font-display text-[clamp(2.5rem,1.6rem+3vw,4.25rem)] font-light leading-[0.98] tracking-[-0.015em] text-white">Where people fly from Kigali</h2>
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
  // The trip that crosses the most of the country leads; the others sit beside it.
  const lead = [...picks].sort((a, b) => b.parks.length - a.parks.length || b.durationDays - a.durationDays)[0];
  return (
    <section className="pb-24 pt-20 sm:pb-28 sm:pt-28">
      <Container wide>
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <h2 className="font-display text-[clamp(2.5rem,1.6rem+3vw,4.25rem)] font-light leading-[0.98] tracking-[-0.015em]">
            Signature journeys
          </h2>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between lg:justify-end lg:gap-8">
            <p className="max-w-sm text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
              Set plans with a guide price. Ask for your dates and we confirm everything in writing.
            </p>
            <Button href="/tours" variant="outline" className="shrink-0">
              See every trip
            </Button>
          </div>
        </div>
        {/* Wide screens: one trip large, three beside it. */}
        <div className="mt-16 hidden gap-16 lg:grid lg:grid-cols-[13fr_11fr]">
          <TourLead tour={lead} />
          <div className="flex flex-col">
            {picks
              .filter((tour) => tour !== lead)
              .map((tour) => (
                <TourRow key={tour.slug} tour={tour} />
              ))}
          </div>
        </div>
        {/* Swipe rail on phones, so four trips don't cost four screens of scrolling. */}
        <div className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:hidden">
          {picks.map((tour, i) => (
            <TourCard
              key={tour.slug}
              tour={tour}
              priority={i === 0}
              className="w-[72vw] max-w-[19rem] shrink-0 snap-start sm:w-[40vw]"
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

/** Phones: the two products, trips first, stay a thumb away once the hero has scrolled off. */
function ProductBar({ publications, live }: { publications: Publications; live: Live }) {
  const { flight, trips, flightShort } = offer(publications, live);
  if (!flight && !trips) return null;
  return <ProductBarClient trip={trips ? "Find trips" : null} flight={flight ? flightShort : null} />;
}


/* ================================================================== Places */

/** The six answers to "Where do you want to go?" (RwandaOpening). Each opens the place's own page. */
const PLACES: OpeningPlace[] = [
  {
    name: "Volcanoes",
    what: "Mountain gorillas",
    line: "An hour with a gorilla family in the bamboo of the Virungas.",
    href: "/national-parks/volcanoes",
    image: "/media/photos/gorilla-bamboo.jpg",
    position: "60% 25%",
  },
  {
    name: "Nyungwe",
    what: "Chimpanzees and the canopy walk",
    line: "Ancient rainforest, with a walkway strung between the treetops.",
    href: "/national-parks/nyungwe",
    image: "/media/photos/nyungwe-road.jpg",
    position: "center 60%",
  },
  {
    name: "Akagera",
    what: "The Big Five on the savannah",
    line: "Game drives through grassland and lakes on the Tanzanian border.",
    href: "/national-parks/akagera",
    image: "/media/photos/akagera-giraffe.jpg",
    position: "68% center",
  },
  {
    name: "Lake Kivu",
    what: "Lakeshore towns and islands",
    line: "Slow days beside one of Africa's Great Lakes.",
    href: "/destinations/lake-kivu",
    image: "/media/photos/lake-kivu-karongi.jpg",
    position: "70% center",
  },
  {
    name: "Kigali",
    what: "The capital on the hills",
    line: "Memorial, galleries, markets and coffee, before or after the parks.",
    href: "/destinations/kigali",
    image: "/media/photos/kigali-convention-centre.jpg",
    position: "center",
  },
  {
    name: "Nyanza",
    what: "The King's Palace",
    line: "A thatched royal house and the long-horned Inyambo cattle.",
    href: "/destinations/nyanza",
    image: "/media/photos/nyanza-palace-gate.jpg",
    position: "center 55%",
  },
];

/* ============================================================= Experiences */

/**
 * Ways to travel, as a spread rather than a grid: four photographs at four
 * sizes, set off from each other. What people come to see is listed under it
 * as words, because the section above has just shown the places.
 */
const WAYS = [
  { name: "Private and luxury", line: "Your own guide and vehicle, and days that move at your pace.", href: "/experiences/private-luxury", image: journeyImages.privateLuxury, frame: "md:col-span-7", ratio: "aspect-[4/3] lg:aspect-[7/5]", sizes: "(min-width: 768px) 58vw, 100vw" },
  { name: "Honeymoons", line: "A lake, a private boat and no early alarm.", href: "/experiences/honeymoon", image: journeyImages.honeymoon, frame: "md:col-span-4 md:col-start-9 md:mt-48", ratio: "aspect-[4/5]", sizes: "(min-width: 768px) 34vw, 100vw" },
  { name: "Rwandan culture", line: "Intore dance, the King's Palace and the work of weavers.", href: "/destinations/nyanza", image: "/media/photos/nyanza-inyambo.jpg", frame: "md:col-span-4 md:col-start-2 md:-mt-24", ratio: "aspect-[4/5]", sizes: "(min-width: 768px) 34vw, 100vw" },
  { name: "Kigali in a day", line: "The memorial, the markets and the view from the ridges.", href: "/experiences/kigali-city-tour", image: journeyImages.cityTour, frame: "md:col-span-6 md:col-start-7 md:mt-20", ratio: "aspect-[4/3]", sizes: "(min-width: 768px) 50vw, 100vw" },
];

const SIGHTS = [
  { label: "Gorilla trekking", href: "/national-parks/volcanoes" },
  { label: "Big Five game drives", href: "/national-parks/akagera" },
  { label: "Chimpanzees and the canopy walk", href: "/national-parks/nyungwe" },
  { label: "Days on Lake Kivu", href: "/destinations/lake-kivu" },
];

function Experiences() {
  return (
    <section aria-labelledby="ways-title" className="py-24 sm:py-36">
      <Container wide>
        <h2 id="ways-title" className="max-w-[14ch] text-[clamp(2.75rem,1.6rem+4.2vw,5.5rem)] leading-[0.98]">
          Ways to see it
        </h2>
        <ul className="mt-12 grid gap-x-6 gap-y-14 sm:mt-16 md:grid-cols-12 lg:gap-x-10">
          {WAYS.map((way) => (
            <li key={way.href} className={cn("group relative", way.frame)}>
              <div className={cn("photo-open relative overflow-hidden bg-bone-200", way.ratio)}>
                <Image src={way.image} alt="" fill sizes={way.sizes} className="object-cover transition-transform duration-[2s] ease-out group-hover:scale-[1.03]" />
              </div>
              <h3 className="mt-5 text-[clamp(1.875rem,1.4rem+1.2vw,2.75rem)] leading-[1.02]">
                <Link href={way.href} className="underline-offset-[0.16em] after:absolute after:inset-0 focus-visible:underline focus-visible:outline-none group-hover:underline">
                  {way.name}
                </Link>
              </h3>
              <p className="mt-2 max-w-md leading-relaxed text-[var(--ink-muted)]">{way.line}</p>
            </li>
          ))}
        </ul>
        <nav aria-label="What to see" className="mt-20 grid border-t border-[var(--line-strong)] sm:mt-28 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-4">
          {SIGHTS.map((sight) => (
            <Link key={sight.href} href={sight.href} className="group flex min-h-16 items-center justify-between gap-4 border-b border-[var(--line)] py-4 text-[1.0625rem] font-medium text-forest-950">
              <span className="underline-offset-4 group-hover:underline">{sight.label}</span>
              <ArrowRight className="size-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
            </Link>
          ))}
        </nav>
      </Container>
    </section>
  );
}

/* ============================================================== Read first */

/** Three guides that answer what people ask before they write to us. */
const FIRST_READS = ["how-many-days-in-rwanda", "best-time-to-visit-rwanda", "rwanda-trip-cost"];

function ReadFirst() {
  const guides = FIRST_READS.flatMap((slug) => GUIDES.filter((g) => g.slug === slug)).filter((g) => resolveGuide(g, new Date()).facts.length > 0);
  if (guides.length === 0) return null;
  return (
    <section aria-labelledby="read-title" className="grid border-b border-[var(--line)] lg:grid-cols-2">
      <div className="photo-open relative min-h-[20rem] overflow-hidden bg-bone-200 sm:min-h-[28rem]">
        <Image src="/media/photos/film-tea-fields.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="px-5 py-16 sm:px-8 sm:py-20 lg:px-16 lg:py-24 xl:px-24">
        <h2 id="read-title" className="text-[clamp(2.25rem,1.6rem+2.2vw,3.5rem)] leading-[1]">Before you plan</h2>
        <ul className="mt-8">
          {guides.map((guide) => (
            <li key={guide.slug} className="group relative border-t border-[var(--line-strong)] py-6">
              <h3 className="text-[1.625rem] leading-[1.1]">
                <Link href={guidePath(guide)} className="underline-offset-[0.16em] after:absolute after:inset-0 focus-visible:underline focus-visible:outline-none group-hover:underline">
                  {guide.title}
                </Link>
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-muted)]">{guide.description}</p>
            </li>
          ))}
        </ul>
        <Button href="/guides" variant="outline" className="mt-4">All travel guides</Button>
      </div>
    </section>
  );
}

/** What we believe, in one breath, before the page opens. */
function Statement() {
  return (
    <section aria-label="Why Rwanda, and why with us" className="pb-16 pt-20 sm:pb-24 sm:pt-32">
      <Container wide>
        <LitStatement className="max-w-[22ch] font-display text-[clamp(2.125rem,1.2rem+4vw,5rem)] font-light leading-[1.04] tracking-[-0.015em] sm:max-w-[24ch]">
          Rwanda is small enough to cross in a day and too good to rush. We live here, so we plan it the way we would for our own family.
        </LitStatement>
      </Container>
    </section>
  );
}

/* ===================================================================== Art */

/**
 * Rwandan art, shown the way a gallery shows it: a little of it, on clear
 * space. Once pieces are posted (Admin → Art Gallery) three of them hang here
 * and lead to the Thrill Art Gallery; until then one Imigongo panel does.
 */
function ArtStory({ pieces }: { pieces: ArtPieceView[] }) {
  const shown = pieces.filter((p) => p.status !== "SOLD").slice(0, 3);
  const open = shown.length > 0;
  return (
    <section aria-labelledby="art-title" className="py-20 sm:py-28">
      <Container wide className={cn("grid gap-12 lg:items-center lg:gap-20", open ? "lg:grid-cols-[4fr_7fr]" : "lg:grid-cols-2")}>
        <div>
          <h2 id="art-title" className="font-display text-[clamp(2.25rem,1.6rem+2.2vw,3.5rem)] font-light leading-[1] tracking-[-0.015em]">
            {open ? ART_NAME : "Imigongo, the art of Nyakarambi"}
          </h2>
          <p className="mt-6 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
            {open
              ? "Imigongo, imitako, baskets and more: Rwandan work to take home or have at home before you ever visit."
              : "In eastern Rwanda, artists shape cow dung and ash into ridges by hand, then paint them with black, white and red earth."}
          </p>
          <Button href={open ? ART_PATH : "/experiences"} variant="outline" className="mt-8">
            {open ? "Visit the gallery" : "See every way to travel"}
          </Button>
        </div>
        {open ? (
          <ul className={cn("grid gap-4 sm:gap-6", shown.length > 1 ? "grid-cols-2 sm:grid-cols-3" : "max-w-xs")}>
            {shown.map((piece, i) => (
              <li key={piece.slug} className={cn(i === 2 && "max-sm:hidden")}>
                <ArtTile piece={piece} />
              </li>
            ))}
          </ul>
        ) : (
          <ImigongoRelief className="w-full max-w-[19rem] sm:max-w-[25rem] lg:justify-self-center" />
        )}
      </Container>
    </section>
  );
}
