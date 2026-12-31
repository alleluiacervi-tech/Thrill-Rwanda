import { Money } from "@/components/currency/local-price";
import { TEMBERA_WHO } from "@/lib/tembera";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Minus } from "lucide-react";
import { ListingGallery } from "@/components/ui/listing-gallery";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { BookingPanel } from "@/components/booking/booking-panel";
import { TourPriceBar } from "@/components/booking/tour-price-bar";
import { SaveShareTrip } from "@/components/booking/save-share-trip";
import { CurrencyNote } from "@/components/currency/currency-note";
import { TourCard } from "@/components/cards/listing-cards";
import {
  Container,
  Rating,
  SectionHead,
} from "@/components/ui/primitives";
import { getTour, listTours, type CatalogueTour } from "@/lib/catalogue";
import { tourDays, tourQuestions } from "@/lib/tour-details";
import { groupTourVersions } from "@/lib/tour-versions";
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
import { Button } from "@/components/ui/button";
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

const ASK_ROW = "grid gap-2 border-t border-[var(--line-strong)] py-6 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-8";
const ASK_TERM = "font-display text-[1.5rem] leading-[1.15] text-forest-950";

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const site = await getSite();
  const { slug } = await params;
  const tour = await getTour(slug);
  if (!tour) notFound();

  const itinerary = tourDays(tour.itinerary);
  const questions = tourQuestions(tour.questions);
  const { depositPercent } = await getSiteSettings();
  const all = await listTours();
  // Trips that share a park or a place with this one come first. One card per trip, whatever its styles.
  const near = (t: CatalogueTour) => t.parks.filter((id) => tour.parks.includes(id)).length + (t.destination === tour.destination ? 1 : 0);
  const related = groupTourVersions(all.filter((t) => t.slug !== tour.slug && (!tour.series || t.series !== tour.series)))
    .sort((a, b) => near(b) - near(a))
    .slice(0, 3);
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
  const [hero, ...photos] = tour.images;
  const details = [
    { title: "Where it starts", body: tour.pickupInfo },
    { title: "Where you sleep", body: tour.accommodation },
    { title: "Getting around", body: tour.transport },
    { title: "Bring and have ready", body: tour.requirements },
  ].filter((d): d is { title: string; body: string } => Boolean(d.body));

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
      itemListElement: itinerary.map((day, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: { "@type": "TouristAttraction", name: `Day ${day.day}`, description: day.title ? `${day.title}. ${day.body}` : day.body },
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
    <PageShell overHero={Boolean(hero)} offer={{ label: bookable ? "Book this trip" : "Get my price", short: bookable ? "Book trip" : "Get price", ask: tour.name }}>
      <JsonLd data={jsonLd} />

      <PageHero
        title={tour.name}
        lede={tour.summary}
        crumbs={[{ label: "Trips and safaris", href: "/tours" }, { label: tour.name }]}
        image={hero}
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button href="#book" variant="accent" size="lg" data-service="TRIP" data-placement="SERVICE_REQUEST">
            {bookable ? "Book this trip" : "Get my price"}
          </Button>
          <SaveShareTrip slug={tour.slug} name={tour.name} tone={hero ? "media" : "light"} />
        </div>
      </PageHero>

      {/* The facts a traveller compares first, in one row. */}
      <div className="border-b border-[var(--line)]">
        <Container wide>
          <dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { k: "Where", v: tour.destination },
              { k: "Length", v: `${tour.durationDays} ${tour.durationDays === 1 ? "day" : "days"}${tour.nights > 0 ? `, ${tour.nights} ${tour.nights === 1 ? "night" : "nights"}` : ""}` },
              { k: "Group", v: `Up to ${tour.maxParticipants} people` },
              { k: "Starts", v: "Kigali" },
              { k: "From, per person", v: <ResidencyPrice rates={tour} currency={tour.currency} fallback={tembera ? "CITIZEN" : undefined} /> },
            ].map(({ k, v }) => (
              <div key={k} className="py-5 sm:py-7">
                <dt className="text-sm text-[var(--ink-muted)]">{k}</dt>
                <dd className="mt-1.5 font-display text-[1.375rem] leading-[1.15] text-forest-950">{v}</dd>
              </div>
            ))}
          </dl>
          {tour.rating !== null ? (
            <div className="border-t border-[var(--line)] py-4">
              <Rating value={tour.rating} count={tour.reviews} />
            </div>
          ) : null}
        </Container>
      </div>

      {/* ------------------------------------------------------------ Body */}
      <Container wide className="grid gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
        <div className="min-w-0">
          {/* The same trip in other lengths and styles: clients pick from a menu, not a blank form. */}
          {siblings.length > 1 ? (
            <nav aria-label="Other lengths and styles of this trip" className="mb-14">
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
                          {named ? `${t.name.split(": ").at(-1)}, ` : ""}
                          {t.durationDays} {t.durationDays === 1 ? "day" : "days"}
                          {t.tier ? `, ${t.tier}` : ""}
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

          {tour.activities.length ? (
            <section>
              <h2 className="text-display-sm">What you do</h2>
              <ul className="mt-7 grid gap-x-10 sm:grid-cols-2">
                {tour.activities.map((activity) => (
                  <li key={activity} className="border-t border-[var(--line-strong)] py-3.5 text-[1.0625rem]">{activity}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {itinerary.length ? (
            <section className="mt-14 sm:mt-16">
              <h2 className="text-display-sm">Day by day</h2>
              <ol className="mt-8">
                {itinerary.map((day, i) => (
                  <li key={i} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 border-t border-[var(--line-strong)] py-7 last:border-b sm:grid-cols-[6rem_minmax(0,1fr)]">
                    <span className={cn("whitespace-nowrap font-display leading-[0.9] text-forest-700", day.day.length > 2 ? "text-2xl sm:text-4xl" : "text-[2.5rem] sm:text-[3.25rem]")}>
                      <span className="sr-only">Day </span>
                      {day.day}
                    </span>
                    <div>
                      {day.title ? <h3 className="text-[1.625rem] leading-[1.15]">{day.title}</h3> : null}
                      <p className={cn("max-w-2xl leading-relaxed text-[var(--ink-muted)]", day.title && "mt-2")}>{day.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {photos.length ? (
            <ListingGallery
              seed={tour.slug}
              images={photos}
              alt={`${tour.name}, ${tour.destination}`}
              layout={photos.length > 2 ? "bento" : "framed"}
              className="mt-16 h-[20rem] sm:h-[28rem]"
            />
          ) : null}

          {clip ? (
            <section className="mt-14 flex flex-col-reverse gap-6 border-y border-[var(--line)] py-8 sm:flex-row sm:items-center sm:gap-10">
              <TripClip reel={clip} />
              <div>
                <h2 className="text-display-sm sm:text-4xl">{clip.title}</h2>
                <p className="mt-2 text-sm text-[var(--ink-faint)]">{clip.place}</p>
                <p className="mt-4 max-w-sm text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">
                  We filmed this on one of our own trips.
                </p>
              </div>
            </section>
          ) : null}

          {tembera ? (
            <section className="mt-16">
              <h2 className="text-display-sm">One fixed price, <Money minor={tour.priceMinor} currency={tour.currency} /> per person</h2>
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
              <h2 className="text-display-sm">
                {bookable ? "What it costs, per person" : "Guide price, per person"}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
                Park fees differ by residency, so the price does too. Bring an ID or passport that
                matches: the operator checks it on the day.
                {bookable ? null : " Your written quote confirms the final price for your dates."}
              </p>
              <dl className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12.5rem),1fr))] gap-x-8 border-t border-[var(--line-strong)]">
                {allRates(tour).map(({ residency, perPersonMinor }) => (
                  <div key={residency} className="pt-6">
                    <dt className="text-sm font-semibold text-[var(--ink-muted)]">
                      {RESIDENCY_LABELS[residency]}
                    </dt>
                    <dd className="tnum mt-2 whitespace-nowrap font-display text-subtitle">
                      <Money minor={perPersonMinor} currency={tour.currency} />
                    </dd>
                    <dd className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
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

          <section className="mt-14 sm:mt-16">
            <h2 className="text-display-sm">Good to know</h2>
            <dl className="mt-8">
              {[{ title: "Who it suits", body: tour.suitability }, ...details].filter((d) => d.body.trim()).map((d) => (
                <div key={d.title} className="grid gap-2 border-t border-[var(--line-strong)] py-6 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-8">
                  <dt className="font-display text-[1.5rem] leading-[1.15] text-forest-950">{d.title}</dt>
                  <dd className="whitespace-pre-line leading-relaxed text-[var(--ink-muted)]">{d.body}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-16 grid gap-10 sm:grid-cols-2">
            <div>
              <h2 className="text-[1.875rem] leading-tight">What&rsquo;s included</h2>
              <ul className="mt-5 space-y-3">
                {tour.inclusions.map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-forest-700" aria-hidden />
                    <span className="text-[var(--ink-muted)]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-[1.875rem] leading-tight">Not included</h2>
              <ul className="mt-5 space-y-3">
                {tour.exclusions.map((item) => (
                  <li key={item} className="flex gap-3">
                    <Minus className="mt-1 size-4 shrink-0 text-[var(--ink-faint)]" aria-hidden />
                    <span className="text-[var(--ink-muted)]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* The questions people ask before they send a request, answered where they ask them. */}
          <section className="mt-14 sm:mt-16">
            <h2 className="text-display-sm">{bookable ? "Before you book" : "Before you ask"}</h2>
            <dl className="mt-8">
              {questions.map((q) => (
                <div key={q.question} className={ASK_ROW}>
                  <dt className={ASK_TERM}>{q.question}</dt>
                  <dd className="leading-relaxed text-[var(--ink-muted)]">{q.answer}</dd>
                </div>
              ))}
              <div className={ASK_ROW}>
                <dt className={ASK_TERM}>What happens next</dt>
                <dd className="leading-relaxed text-[var(--ink-muted)]">
                  {bookable
                    ? "Pick your dates and book online. Your confirmation sets out what you have paid, what is still due and the terms that apply to this trip."
                    : "Our Kigali desk checks your dates with the operator and replies in writing with the price, what is included and the conditions. Nothing is reserved or charged until you accept."}
                </dd>
              </div>
              {tour.parks.length > 0 ? (
                <div className={ASK_ROW}>
                  <dt className={ASK_TERM}>Permits and availability</dt>
                  <dd className="leading-relaxed text-[var(--ink-muted)]">
                    Park permits and rooms depend on what is available for your dates. Your quote says which parts are confirmed and
                    which are still being checked.
                  </dd>
                </div>
              ) : null}
              <div className={ASK_ROW}>
                <dt className={ASK_TERM}>Fitness and accessibility</dt>
                <dd className="leading-relaxed text-[var(--ink-muted)]">
                  Tell us about anyone with limited mobility, young children or health needs when you ask. We check with the operator
                  what suits the route and say so in writing.
                </dd>
              </div>
              <div className={ASK_ROW}>
                <dt className={ASK_TERM}>Changes and cancellation</dt>
                <dd className="leading-relaxed text-[var(--ink-muted)]">
                  {bookable ? "The terms that apply are in your booking confirmation." : "The terms that apply are in your written quote."} The general rules are in our{" "}
                  <Link href="/legal/cancellation" className="font-medium text-forest-800 underline underline-offset-4">
                    cancellation policy
                  </Link>
                  .
                </dd>
              </div>
              <div className={ASK_ROW}>
                <dt className={ASK_TERM}>Who runs it</dt>
                <dd className="leading-relaxed text-[var(--ink-muted)]">
                  Operated by {tour.provider}. Your written {bookable ? "confirmation" : "quote"} names the operator again, with the conditions and when each payment is due.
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
          action={bookable ? "Book this trip" : "Get my price"}
        />
      </Container>

      {/* --------------------------------------------------------- Related */}
      <section className="border-t border-[var(--line)] py-20">
        <Container wide>
          <SectionHead 
            title="You could also go"
          />
          <div className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((t) => (
              <TourCard key={t.slug} tour={t} versions={t.versions} />
            ))}
          </div>
        </Container>
      </section>
    </PageShell>
  );
}

