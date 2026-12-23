import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, Mountain, Users } from "lucide-react";
import { Media } from "@/components/ui/media";
import { Rating } from "@/components/ui/primitives";
import type { CatalogueHotel, CatalogueTour, CatalogueVehicle } from "@/lib/catalogue";
import type { Destination } from "@/lib/content";
import { destinationFocus, destinationImages } from "@/lib/images";
import { ResidencyPrice } from "@/components/booking/residency-price";
import { LocalPrice } from "@/components/currency/local-price";
import { toMajor } from "@/lib/currency/display";
import { cn, DEFAULT_CURRENCY, formatMoney } from "@/lib/utils";

/* --------------------------------------------------------------- Price tag */

/** A guide "from" price, one line. The written quote or checkout confirms the final figure. */
function PriceFrom({ amount, unit, currency = DEFAULT_CURRENCY }: { amount: number; unit: string; currency?: string }) {
  if (!amount) return <p className="mt-1.5 text-sm text-[var(--ink-muted)]">Price on request</p>;
  return (
    <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
      From{" "}
      <LocalPrice
        amount={toMajor(amount, currency)}
        currency={currency}
        label={formatMoney(amount, currency)}
        className="tnum font-semibold text-[var(--ink)]"
      />{" "}
      {unit}
    </p>
  );
}

// Real review averages only. A listing nobody has reviewed says so instead of showing a number.
export function ListingRating({ rating, reviews }: { rating: number | null; reviews: number }) {
  if (rating === null) return null;
  return <Rating value={rating} count={reviews} />;
}

/* ---------------------------------------------------------- Listing tiles */

/*
 * Every bookable thing is shown the same way: the photograph does the work,
 * and three short lines under it say what it is, where, and from what price.
 * No box, border or shadow around the tile; the photo is the shape. On hover
 * or keyboard focus only the photo answers (a slow zoom), so a page of tiles
 * stays calm.
 */

const tileTitle = "font-display text-[1.1875rem] leading-snug text-[var(--ink)] transition-colors group-hover:text-forest-800";
const tileMeta = "mt-0.5 truncate text-sm text-[var(--ink-muted)]";
const tilePill = "tnum rounded-full bg-white/95 px-2.5 py-1 text-2xs font-semibold text-forest-950 shadow-[0_1px_2px_rgb(8_20_15/0.18)]";

function TilePhoto({
  seed,
  src,
  alt,
  priority,
  sizes,
  children,
}: {
  seed: string;
  src?: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  children?: React.ReactNode;
}) {
  return (
    <Media
      seed={seed}
      src={src}
      alt={alt}
      priority={priority}
      sizes={sizes ?? "(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"}
      className="aspect-[4/3] rounded-[1.125rem] ring-1 ring-black/5 group-has-[a:focus-visible]:ring-2 group-has-[a:focus-visible]:ring-forest-700"
    >
      {children}
    </Media>
  );
}

function TourFrom({ tour }: { tour: CatalogueTour }) {
  return (
    <ResidencyPrice
      rates={tour}
      currency={tour.currency}
      fallback={tour.collection === "TEMBERA" ? "CITIZEN" : undefined}
      className="font-semibold text-[var(--ink)]"
    />
  );
}

const daysOf = (tour: CatalogueTour) => `${tour.durationDays} ${tour.durationDays === 1 ? "day" : "days"}`;

/** The trip a list leads with: its photograph at full size, its name large. */
export function TourLead({ tour, className }: { tour: CatalogueTour; className?: string }) {
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="photo-open relative min-h-[26rem] flex-1 overflow-hidden bg-bone-200">
        {tour.image ? <Image src={tour.image} alt={`${tour.name} in ${tour.destination}`} fill sizes="(min-width: 1024px) 56vw, 100vw" className="object-cover" /> : null}
      </div>
      <h3 className="mt-6 font-display text-[clamp(2rem,1.4rem+1.6vw,3rem)] font-light leading-[1] tracking-[-0.025em]">
        <Link href={`/tours/${tour.slug}`} className="underline-offset-[0.16em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none focus-visible:underline">
          {tour.name}
        </Link>
      </h3>
      <p className="mt-3 max-w-xl text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
        {daysOf(tour)}. {tour.activities.slice(0, 4).join(", ")}.
      </p>
      <p className="mt-2 text-[1.0625rem] text-[var(--ink-muted)]">
        From <TourFrom tour={tour} /> per person
      </p>
    </article>
  );
}

/** A trip as one line of a list: photograph on the left, what it holds and costs on the right. */
export function TourRow({ tour }: { tour: CatalogueTour }) {
  return (
    <article className="group relative grid flex-1 grid-cols-[minmax(0,11fr)_minmax(0,13fr)] gap-6 border-t border-[var(--line)] py-6 first:border-t-0 first:pt-0 last:pb-0">
      <div className="relative min-h-[11rem] overflow-hidden bg-bone-200">
        {tour.image ? <Image src={tour.image} alt={`${tour.name} in ${tour.destination}`} fill sizes="20vw" className="object-cover" /> : null}
      </div>
      <div className="self-center">
        <h3 className="font-display text-[1.625rem] font-light leading-[1.08] tracking-[-0.015em]">
          <Link href={`/tours/${tour.slug}`} className="underline-offset-[0.16em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none focus-visible:underline">
            {tour.name}
          </Link>
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
          {daysOf(tour)}. {tour.activities.slice(0, 2).join(", ")}.
        </p>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          From <TourFrom tour={tour} /> per person
        </p>
      </div>
    </article>
  );
}

export function TourCard({
  tour,
  versions = [],
  className,
  priority,
}: {
  tour: CatalogueTour;
  /** The same trip in other styles (src/lib/tour-versions.ts), this one included, cheapest first. */
  versions?: CatalogueTour[];
  className?: string;
  priority?: boolean;
}) {
  const styled = versions.length > 1;
  return (
    <article className={cn("group relative", className)}>
      <TilePhoto seed={tour.slug} src={tour.image} alt={`${tour.name} in ${tour.destination}`} priority={priority}>
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className={tilePill}>
            {tour.durationDays} {tour.durationDays === 1 ? "day" : "days"}
          </span>
          {styled ? (
            <span className="rounded-full bg-forest-950/80 px-2.5 py-1 text-2xs font-semibold text-sun-300 backdrop-blur">
              {versions.length} styles
            </span>
          ) : tour.tier === "Premium" ? (
            <span className="rounded-full bg-forest-950/80 px-2.5 py-1 text-2xs font-semibold text-sun-300 backdrop-blur">
              Premium
            </span>
          ) : null}
        </div>
      </TilePhoto>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={tileTitle}>
            <Link href={`/tours/${tour.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {tour.name}
            </Link>
          </h3>
          <p className={tileMeta}>{tour.destination}</p>
        </div>
        <ListingRating rating={tour.rating} reviews={tour.reviews} />
      </div>
      {/* What the days hold, before what they cost. */}
      {tour.activities.length ? (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--ink)]">{tour.activities.slice(0, 3).join(", ")}</p>
      ) : null}
      {/* The visitor's own residency rate: overseas visitors are never shown the citizen price. */}
      {styled ? (
        <ul className="relative z-10 mt-1.5 space-y-0.5 text-sm text-[var(--ink-muted)]">
          {versions.map((v) => (
            <li key={v.slug}>
              <Link href={`/tours/${v.slug}`} className="hover:underline">
                {v.tier ?? `${v.durationDays} days`} from <TourFrom tour={v} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          From <TourFrom tour={tour} /> per person
        </p>
      )}
    </article>
  );
}

/* -------------------------------------------------------------- Hotel tile */

export function HotelCard({
  hotel,
  className,
}: {
  hotel: CatalogueHotel;
  className?: string;
}) {
  return (
    <article className={cn("group relative", className)}>
      <TilePhoto seed={hotel.slug} src={hotel.image} alt={hotel.name}>
        {hotel.stars ? (
          <span className={cn(tilePill, "absolute left-3 top-3 text-sun-700")} aria-label={`${hotel.stars} star`}>
            {"★".repeat(hotel.stars)}
          </span>
        ) : null}
      </TilePhoto>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={tileTitle}>
            <Link href={`/hotels/${hotel.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {hotel.name}
            </Link>
          </h3>
          <p className={tileMeta}>{hotel.location}</p>
        </div>
        <ListingRating rating={hotel.rating} reviews={hotel.reviews} />
      </div>
      <PriceFrom amount={hotel.priceFrom} unit="per night" currency={hotel.currency} />
    </article>
  );
}

/* ------------------------------------------------------------ Vehicle tile */

export function VehicleCard({
  vehicle,
  className,
}: {
  vehicle: CatalogueVehicle;
  className?: string;
}) {
  return (
    <article className={cn("group relative", className)}>
      <TilePhoto seed={vehicle.slug} src={vehicle.image} alt={`${vehicle.make} ${vehicle.model}`}>
        <span className={cn(tilePill, "absolute left-3 top-3")}>{vehicle.category}</span>
      </TilePhoto>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={tileTitle}>
            <Link href={`/cars/${vehicle.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {vehicle.make} {vehicle.model}
            </Link>
          </h3>
          <p className={cn(tileMeta, "inline-flex items-center gap-1.5")}>
            <Users className="size-3.5" aria-hidden />
            {vehicle.seats} seats, {vehicle.transmission.toLowerCase()}, {vehicle.fuel.toLowerCase()}
          </p>
        </div>
        <ListingRating rating={vehicle.rating} reviews={vehicle.reviews} />
      </div>
      <PriceFrom amount={vehicle.pricePerDay} unit="per day" currency={vehicle.currency} />
    </article>
  );
}

/* ------------------------------------------------------- Destination panel */

/**
 * A tall photographic panel for the homepage rail. On desktop the rail's CSS
 * (.dest-rail) widens whichever panel is under the pointer, and the container
 * queries below reveal the blurb once a panel is wide enough to hold it — so
 * the text never wraps into a column it has no room in. On phones the panels
 * are a swipe rail and always show everything.
 */
export function DestinationPanel({
  destination,
  index,
  className,
}: {
  destination: Destination;
  index: number;
  className?: string;
}) {
  const hasCounts = destination.stays + destination.tours > 0;
  return (
    <Link
      href="/tours"
      className={cn(
        "group @container relative block min-w-0 overflow-hidden rounded-[var(--radius-card)] bg-forest-950 focus-visible:outline-offset-4",
        className,
      )}
    >
      <Media
        seed={destination.slug}
        src={destinationImages[destination.slug]}
        position={destinationFocus[destination.slug]}
        alt={`${destination.name}, ${destination.region}`}
        sizes="(max-width: 1024px) 80vw, 40vw"
        className="absolute inset-0"
      />
      <div aria-hidden className="scrim-t absolute inset-x-0 top-0 h-28" />

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4 text-white sm:p-5">
        <span className="tnum text-xs font-semibold opacity-80">{String(index + 1).padStart(2, "0")}</span>
        {destination.elevation ? (
          <span className="tnum inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/14 px-2.5 py-1 text-2xs font-semibold backdrop-blur-md ring-1 ring-white/25">
            <Mountain className="size-3" aria-hidden />
            <span className="sr-only">Altitude: </span>
            {destination.elevation}
          </span>
        ) : null}
      </div>

      <div className="on-media absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
        <p className="hidden text-2xs font-semibold uppercase tracking-[0.12em] text-sun-300 @[12rem]:block">{destination.region}</p>
        <h3 className="mt-1.5 text-[1.625rem] leading-[1.05] @[17rem]:text-4xl">{destination.name}</h3>
        <div className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-500 [transition-timing-function:var(--ease-out-expo)] @[17rem]:grid-rows-[1fr] @[17rem]:opacity-100">
          <div className="overflow-hidden">
            <p className="mt-3 max-w-sm text-[0.9375rem] leading-relaxed text-white/85">{destination.blurb}</p>
            <p className="mt-4 flex items-center gap-3 text-sm font-semibold">
              <span className="inline-flex items-center gap-1.5">
                Explore
                <ArrowUpRight className="size-4 text-sun-400" aria-hidden />
              </span>
              {hasCounts ? (
                <span className="tnum font-normal text-white/70">
                  {[
                    destination.tours > 0 ? `${destination.tours} ${destination.tours === 1 ? "tour" : "tours"}` : null,
                    destination.stays > 0 ? `${destination.stays} ${destination.stays === 1 ? "stay" : "stays"}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              ) : null}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}

export { Clock };
