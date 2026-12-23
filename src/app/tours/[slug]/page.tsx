import { Money } from "@/components/currency/local-price";
import { TEMBERA_WHO } from "@/lib/tembera";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Clock3, MapPin, ShieldCheck, Users, X } from "lucide-react";
import { ListingGallery } from "@/components/ui/listing-gallery";
import { PageShell, Breadcrumbs } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { BookingPanel } from "@/components/booking/booking-panel";
import { TourPriceBar } from "@/components/booking/tour-price-bar";
import { SaveShareTrip } from "@/components/booking/save-share-trip";
import { CurrencyNote } from "@/components/currency/currency-note";
import { TourCard } from "@/components/cards/listing-cards";
import {
  Badge,
  Container,
  Eyebrow,
  Rating,
  SectionHead,
} from "@/components/ui/primitives";
import { getTour, listTours } from "@/lib/catalogue";
import { upcomingDepartures } from "@/lib/departures";
import {
  RESIDENCY_HINTS,
  RESIDENCY_LABELS,
  allRates,
  hasTieredPricing,
} from "@/lib/residency";
import { getSiteSettings } from "@/lib/settings";
import Link from "next/link";
import { ResidencyPrice } from "@/components/booking/residency-price";
import { TrustStrip } from "@/components/booking/trust-strip";
import { cn } from "@/lib/utils";

import { getSite } from "@/lib/settings";
import { pageMetadata } from "@/lib/seo";
import { site as siteMeta } from "@/lib/site";
import { tourGate } from "@/lib/tour-gate";
import { clipForTrip } from "@/lib/trip-clips";
import { TripClip } from "@/components/booking/trip-clip";

// Prebuild the pages that exist now; any listing added later renders on its first visit.
export const revalidate = 300;

export async function generateStaticParams() {
  try {
    return (await listTours()).map((x) => ({ slug: x.slug }));
  } catch {
    // An unreachable database at build time should not fail the deploy.
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const site = await getSite();
  const { slug } = await params;
  const tour = await getTour(slug);
  if (!tour) return { title: "Tour not found" };

  const gate = tourGate(tour, site.trust.licence);
  const nights = tour.durationDays > 1 ? `${tour.durationDays} days` : "1 day";
  return pageMetadata({
    title: `${/\bfrom Kigali\b/i.test(tour.name) ? tour.name : `${tour.name} from Kigali`} · ${nights} | ${site.name}`,
    absolute: true,
    description: tour.summary,
    path: `/tours/${tour.slug}`,
    photo: "volcanoes",
    kicker: tour.destination,
    type: "article",
    index: gate.index,
  });
}

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const site = await getSite();
  const { slug } = await params;
  const tour = await getTour(slug);
  if (!tour) notFound();

  const itinerary = tour.itinerary.split(/\n+/).filter(Boolean).map((body,i)=>({day:i+1,title:`Day ${i+1}`,body}));
  const { depositPercent } = await getSiteSettings();
  const all = await listTours();
  const related = all.filter((t) => t.slug !== tour.slug && (!tour.series || t.series !== tour.series)).slice(0, 3);
  // Its other lengths and styles, shortest first, Comfort before Premium.
  const siblings = tour.series
    ? all
        .filter((t) => t.series === tour.series)
        .sort((a, b) => a.durationDays - b.durationDays || (a.tier ?? "").localeCompare(b.tier ?? ""))
    : [];
  // Two versions with the same length and style can only be told apart by name.
  const named = new Set(siblings.map((t) => `${t.durationDays}-${t.tier}`)).size < siblings.length;
  // Dated editions: the only days this tour can be booked, with live seat counts.
  const departures = tour.fixedDepartures ? await upcomingDepartures(tour) : undefined;
  const bookable = site.publications.TRIP === "DIRECT" && !tour.enquiryOnly;
  // Tembera i Wacu is sold to Rwandans first: their rate until a visitor chooses another.
  const tembera = tour.collection === "TEMBERA";
  const clip = clipForTrip(tour.slug);

  /* Step 19: structured data so this page can win a rich result. */
  // Offers only in a currency the page may show (brief §2), one per residency rate.
  const priceShown = tour.currency === "RWF" || !!site.trust.licence;
  const rates = [
    { label: "Rwandan and EAC citizens", minor: tour.priceMinor },
    ...(tour.priceResidentMinor ? [{ label: "Residents of Rwanda", minor: tour.priceResidentMinor }] : []),
    ...(tour.priceNonResidentMinor ? [{ label: "Visitors", minor: tour.priceNonResidentMinor }] : []),
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.name,
    description: tour.summary,
    url: new URL(`/tours/${tour.slug}`, siteMeta.url).toString(),
    ...(tour.images.length ? { image: tour.images.slice(0, 4).map((src) => new URL(src, siteMeta.url).toString()) } : {}),
    itinerary: {
      "@type": "ItemList",
      numberOfItems: itinerary.length,
      itemListElement: itinerary.map((day) => ({
        "@type": "ListItem",
        position: day.day,
        item: { "@type": "TouristAttraction", name: `Day ${day.day}`, description: day.body },
      })),
    },
    ...(priceShown
      ? {
          offers: rates.map((rate) => ({
            "@type": "Offer",
            name: rate.label,
            price: (rate.minor / (tour.currency === "RWF" ? 1 : 100)).toFixed(tour.currency === "RWF" ? 0 : 2),
            priceCurrency: tour.currency,
            availability: "https://schema.org/InStock",
            url: new URL(`/tours/${tour.slug}`, siteMeta.url).toString(),
          })),
        }
      : {}),
    provider: {
      "@type": "TravelAgency",
      name: site.legalName,
      telephone: site.contact.phone,
      url: siteMeta.url,
    },
    // Only real reviews: Google penalises structured ratings a page cannot back up.
    ...(tour.rating !== null && tour.reviews > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: tour.rating, reviewCount: tour.reviews } }
      : {}),
  };

  return (
    <PageShell>
      <JsonLd data={jsonLd} />

      {/* ---------------------------------------------------------- Header */}
      <Container wide className="pt-8 sm:pt-10">
        <Breadcrumbs
          items={[
            { label: "Tours & Safaris", href: "/tours" },
            { label: tour.name },
          ]}
          className="mb-6 text-[var(--ink-muted)]"
        />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-3 text-sm font-semibold text-[var(--ink-muted)]">
              {tour.badge ? <Badge tone="sun">{tour.badge}</Badge> : null}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 text-forest-700" aria-hidden />
                {tour.destination}
              </span>
            </p>
            <h1 className="mt-3 max-w-4xl text-[clamp(2.75rem,1.4rem+4.6vw,5.5rem)] leading-[0.95]">{tour.name}</h1>
          </div>
          <SaveShareTrip slug={tour.slug} name={tour.name} tone="light" className="shrink-0" />
        </div>
        <ListingGallery
          seed={tour.slug}
          images={tour.images}
          alt={`${tour.name}, ${tour.destination}`}
          layout="bento"
          className="mt-8 h-[22rem] sm:h-[min(64vh,36rem)]"
        />
        {/* The facts a traveller compares first, in one flush row. */}
        <dl className="mt-1 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] bg-[var(--line)] sm:grid-cols-4">
          {[
            { k: "Length", v: `${tour.durationDays} ${tour.durationDays === 1 ? "day" : "days"}${tour.nights > 0 ? `, ${tour.nights} ${tour.nights === 1 ? "night" : "nights"}` : ""}`, icon: Clock3 },
            { k: "Group", v: `Up to ${tour.maxParticipants}`, icon: Users },
            { k: "Starts", v: tour.pickupInfo ? "Kigali pickup" : "From Kigali", icon: MapPin },
          ].map(({ k, v, icon: Icon }) => (
            <div key={k} className="bg-white px-5 py-4">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                <Icon className="size-3.5 text-forest-700" aria-hidden />
                {k}
              </dt>
              <dd className="mt-1 font-semibold text-[var(--ink)]">{v}</dd>
            </div>
          ))}
          <div className="bg-white px-5 py-4">
            <dt className="text-xs font-semibold text-[var(--ink-muted)]">From, per person</dt>
            <dd className="mt-1 text-lg font-semibold text-[var(--ink)]">
              <ResidencyPrice rates={tour} currency={tour.currency} fallback={tembera ? "CITIZEN" : undefined} />
            </dd>
          </div>
          {tour.rating !== null ? (
            <div className="col-span-2 bg-white px-5 py-3 sm:col-span-4">
              <Rating value={tour.rating} count={tour.reviews} />
            </div>
          ) : null}
        </dl>
      </Container>

      {/* ------------------------------------------------------------ Body */}
      <Container wide className="grid gap-14 pb-16 pt-12 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
        <div className="min-w-0">
          {/* The same trip in other lengths and styles: clients pick from a menu, not a blank form. */}
          {siblings.length > 1 ? (
            <nav aria-label="Other lengths and styles of this trip" className="mb-8">
              <p className="text-sm font-semibold text-[var(--ink-muted)]">
                Choose your version
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {siblings.map((t) => {
                  const current = t.slug === tour.slug;
                  return (
                    <li key={t.slug}>
                      <Link
                        href={`/tours/${t.slug}`}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "inline-flex flex-col rounded-2xl border px-4 py-2.5 text-sm transition",
                          current
                            ? "border-forest-800 bg-forest-800 text-white"
                            : "border-[var(--line-strong)] hover:border-forest-700",
                        )}
                      >
                        <span className="font-semibold">
                          {/* Editions of one campaign are told apart by name; one trip's versions by length and style. */}
                          {named ? `${t.name.split(": ").at(-1)} · ` : ""}
                          {t.durationDays} {t.durationDays === 1 ? "day" : "days"}
                          {t.tier ? ` · ${t.tier}` : ""}
                        </span>
                        <span className={cn("text-xs", current ? "text-white/75" : "text-[var(--ink-faint)]")}>
                          from <ResidencyPrice rates={t} currency={t.currency} fallback={tembera ? "CITIZEN" : undefined} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}

          <p className="text-lg leading-relaxed text-[var(--ink-muted)]">
            {tour.summary}
          </p>
          {tour.pickupInfo ? (
            <p className="mt-4 flex items-start gap-2 text-sm text-[var(--ink-muted)]">
              <MapPin className="mt-0.5 size-4 shrink-0 text-clay-600" />
              <span>{tour.pickupInfo}</span>
            </p>
          ) : null}

          <ul className="mt-8 flex flex-wrap gap-2">
            {tour.activities.map((a) => (
              <li
                key={a}
                className="rounded-full border border-[var(--line-strong)] px-4 py-1.5 text-sm text-[var(--ink-muted)]"
              >
                {a}
              </li>
            ))}
          </ul>

          {clip ? (
            <section className="mt-14 flex flex-col-reverse gap-6 border-y border-[var(--line)] py-8 sm:flex-row sm:items-center sm:gap-10">
              <TripClip reel={clip} />
              <div>
                <Eyebrow>Filmed on our trips</Eyebrow>
                <h2 className="mt-3 text-3xl sm:text-4xl">{clip.title}</h2>
                <p className="mt-2 text-sm text-[var(--ink-faint)]">{clip.place}</p>
                <p className="mt-4 max-w-sm text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">
                  Real footage from a Thrill Rwanda trip, not stock: what you will see on this one.
                </p>
              </div>
            </section>
          ) : null}

          {tembera ? (
            <section className="mt-16">
              <Eyebrow>Tembera i Wacu</Eyebrow>
              <h2 className="mt-5 text-3xl">One fixed price, <Money minor={tour.priceMinor} currency={tour.currency} /> per person</h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
                Everything on the plan is included. This trip is for {TEMBERA_WHO}: bring your national ID or residence permit,
                which the guide checks on the day. Visiting from abroad?{" "}
                <Link href="/experiences/private-luxury" className="font-semibold text-forest-800 hover:underline">Our private tours</Link> are
                planned around your dates.
              </p>
            </section>
          ) : null}

          {/* Rates show in quote mode too, as guide prices: a client decides on a price, not a promise of one. */}
          {hasTieredPricing(tour) ? (
            <section className="mt-16">
              <Eyebrow>Rates</Eyebrow>
              <h2 className="mt-5 text-3xl">
                {bookable ? "What it costs, per person" : "Guide price, per person"}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
                Park fees differ by residency, so the price does too. Bring an ID or passport that
                matches — the operator checks it on the day.
                {bookable ? null : " Your written quote confirms the final price for your dates."}
              </p>
              <dl className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-[var(--line)] ring-1 ring-[var(--line)] sm:grid-cols-3">
                {allRates(tour).map(({ residency, perPersonMinor }) => (
                  <div key={residency} className="bg-white p-6">
                    <dt className="text-sm font-semibold text-[var(--ink-muted)]">
                      {RESIDENCY_LABELS[residency]}
                    </dt>
                    <dd className="tnum mt-2 font-display text-[2.25rem] font-light leading-none tracking-[-0.02em]">
                      <Money minor={perPersonMinor} currency={tour.currency} />
                    </dd>
                    <dd className="mt-1.5 text-2xs leading-relaxed text-[var(--ink-muted)]">
                      {RESIDENCY_HINTS[residency]}
                    </dd>
                  </div>
                ))}
              </dl>
              <CurrencyNote charge={tour.currency} className="mt-3 text-[var(--ink-muted)]" />
              {tour.priceChildMinor || tour.singleSupplementMinor || tour.instalments > 1 ? (
                <ul className="mt-5 space-y-1.5 text-sm text-[var(--ink-muted)]">
                  {tour.priceChildMinor ? (
                    <li>Children under 12: <Money minor={tour.priceChildMinor} currency={tour.currency} /> each.</li>
                  ) : null}
                  {tour.singleSupplementMinor ? (
                    <li>
                      Prices are per person sharing a room. A room alone adds{" "}
                      <Money minor={tour.singleSupplementMinor} currency={tour.currency} />.
                    </li>
                  ) : null}
                  {tour.instalments > 1 ? (
                    <li>
                      Book with {tour.depositPercent ?? depositPercent}% now and pay the rest in up to{" "}
                      {tour.instalments} parts by mobile money or card, the last 14 days before you travel.
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </section>
          ) : null}

          <section className="mt-10"><h2 className="text-2xl">Who this trip suits</h2><p className="mt-3 whitespace-pre-wrap">{tour.suitability}</p></section>
          {itinerary.length ? (
            <section className="mt-16">
              <Eyebrow>Itinerary</Eyebrow>
              <h2 className="mt-5 text-3xl">Day by day</h2>
              <ol className="mt-8 space-y-0">
                {itinerary.map((day, i) => (
                  <li
                    key={day.day}
                    className="relative flex gap-6 pb-10 last:pb-0"
                  >
                    {/* connector line */}
                    {i < itinerary.length - 1 && (
                      <span
                        aria-hidden
                        className="absolute left-[1.4375rem] top-12 h-[calc(100%-2.5rem)] w-px bg-[var(--line-strong)]"
                      />
                    )}
                    <span className="tnum relative z-10 grid size-12 shrink-0 place-items-center rounded-full border border-[var(--line-strong)] bg-[var(--paper-raised)] font-display text-lg font-semibold">
                      {day.day}
                    </span>
                    <div className="min-w-0 pt-1.5">
                      <h3 className="text-xl">{day.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                        {day.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <section className="mt-16 grid gap-10 sm:grid-cols-2">
            <div>
              <h3 className="text-xl">What&rsquo;s included</h3>
              <ul className="mt-5 space-y-3">
                {tour.inclusions.map((item) => (
                  <li key={item} className="flex gap-3 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-forest-600" />
                    <span className="text-[var(--ink-muted)]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xl">Not included</h3>
              <ul className="mt-5 space-y-3">
                {tour.exclusions.map((item) => (
                  <li key={item} className="flex gap-3 text-sm">
                    <X className="mt-0.5 size-4 shrink-0 text-[var(--ink-faint)]" />
                    <span className="text-[var(--ink-muted)]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="mt-16 border-t border-[var(--ink)] pt-7">
            <h3 className="flex items-center gap-2.5 text-lg">
              <ShieldCheck className="size-5 text-clay-700" />
              Operated by {tour.provider}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              Your written quote identifies the operator, applicable conditions and payment schedule. Availability and confirmation follow the checks for your arrangement.
            </p>
          </section>

          {/* The questions people ask before they send a request, answered where they ask them. */}
          <section className="mt-10 border-t border-[var(--line)] pt-7">
            <h3 className="text-lg">{bookable ? "Before you book" : "Before you ask"}</h3>
            <dl className="mt-4 space-y-4 text-sm leading-relaxed">
              <div>
                <dt className="font-semibold">What happens next</dt>
                <dd className="mt-1 text-[var(--ink-muted)]">
                  {bookable
                    ? "Pick your dates and book online. Your confirmation sets out what you have paid, what is still due and the terms that apply to this trip."
                    : "Our Kigali desk checks your dates with the operator and replies in writing with the price, what is included and the conditions. Nothing is reserved or charged until you accept."}
                </dd>
              </div>
              {tour.parks.length > 0 ? (
                <div>
                  <dt className="font-semibold">Permits and availability</dt>
                  <dd className="mt-1 text-[var(--ink-muted)]">
                    Park permits and rooms depend on what is available for your dates. Your quote says which parts are confirmed and
                    which are still being checked.
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="font-semibold">Fitness and accessibility</dt>
                <dd className="mt-1 text-[var(--ink-muted)]">
                  Tell us about anyone with limited mobility, young children or health needs when you ask. We check with the operator
                  what suits the route and say so in writing.
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Changes and cancellation</dt>
                <dd className="mt-1 text-[var(--ink-muted)]">
                  {bookable ? "The terms that apply are in your booking confirmation." : "The terms that apply are in your written quote."} The general rules are in our{" "}
                  <Link href="/legal/cancellation" className="font-medium text-forest-800 underline underline-offset-4">
                    cancellation policy
                  </Link>
                  .
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* ---------------------------------------------------- Booking rail */}
        <aside id="book" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
          <BookingPanel
            title={tour.name}
            enquiryOnly={tour.enquiryOnly}
            journey={tour.collection ?? undefined}
            departures={departures}
            slug={tour.slug}
            unitLabel="per person"
            currency={tour.currency}
            residencyFallback={tembera ? "CITIZEN" : undefined}
            priceMinor={tour.priceFrom}
            maxGuests={tour.maxParticipants}
            durationDays={tour.durationDays}
            mode="TOUR"
            depositPercent={tour.depositPercent ?? depositPercent}
            instalments={tour.instalments}
            rates={{
              priceMinor: tour.priceMinor,
              priceResidentMinor: tour.priceResidentMinor,
              priceNonResidentMinor: tour.priceNonResidentMinor,
            }}
          />
          <TrustStrip className="mt-5 px-1" />
        </aside>
        <TourPriceBar
          rates={{
            priceMinor: tour.priceMinor,
            priceResidentMinor: tour.priceResidentMinor,
            priceNonResidentMinor: tour.priceNonResidentMinor,
          }}
          currency={tour.currency}
          fallback={tembera ? "CITIZEN" : undefined}
          action={bookable ? "Book" : "Get my price"}
        />
      </Container>

      {/* --------------------------------------------------------- Related */}
      <section className="border-t border-[var(--line)] py-20">
        <Container wide>
          <SectionHead
            eyebrow="You might also like"
            title="Other departures"
          />
          <div className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((t) => (
              <TourCard key={t.slug} tour={t} />
            ))}
          </div>
        </Container>
      </section>
    </PageShell>
  );
}

