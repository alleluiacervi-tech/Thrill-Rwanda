import { PageActions } from "@/components/layout/page-actions";
import { comparableCents } from "@/lib/utils";
import { requirePublicService } from "@/lib/publication";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { paginateList } from "@/lib/pagination";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { FilterBar } from "@/components/search/filter-bar";
import { TourCard } from "@/components/cards/listing-cards";
import { groupTourVersions } from "@/lib/tour-versions";
import { SavedTripsStrip } from "@/components/booking/saved-trips-strip";
import { CurrencyNote } from "@/components/currency/currency-note";
import { ResidencySwitch } from "@/components/booking/residency-price";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { listTours, type CatalogueTour } from "@/lib/catalogue";
import { destinations } from "@/lib/content";
import { JOURNEY_LABELS, TOUR_COLLECTIONS } from "@/lib/journey-requests";
import { canonicalPath, robotsForCount } from "@/lib/search-visibility";
import { withSharing } from "@/lib/seo";

const toursDescription =
  "Trips across Rwanda from our Kigali desk: gorilla treks, Akagera safaris, Nyungwe, Lake Kivu and Kigali days, each with a day-by-day plan and a written quote.";

export async function generateMetadata(): Promise<Metadata> {
  const count = await listTours().then((rows) => rows.length).catch(() => 0);
  const robots = robotsForCount(count);
  return withSharing({
    title: "Rwanda tours and safaris: gorilla treks, Akagera, Nyungwe and Kigali",
    description: toursDescription,
    // /tours?destination= and /tours?q= canonicalise here. They are not separate pages.
    alternates: { canonical: canonicalPath("/tours") },
    ...(robots ? { robots } : {}),
  }, "volcanoes");
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const sorts = [
  { value: "", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Best rated" },
  { value: "duration", label: "Duration" },
];

const filterGroups = [
  {
    key: "collection",
    label: "Style",
    options: TOUR_COLLECTIONS.map((key) => ({ value: key, label: JOURNEY_LABELS[key] })),
  },
  {
    key: "destination",
    label: "Destination",
    options: destinations.map((d) => ({ value: d.name, label: d.name })),
  },
  {
    key: "duration",
    label: "Duration",
    options: [
      { value: "day", label: "Day trip" },
      { value: "short", label: "2–3 days" },
      { value: "long", label: "4+ days" },
    ],
  },
  {
    key: "budget",
    label: "Budget",
    options: [
      { value: "under-500", label: "Under $500" },
      { value: "500-1500", label: "$500 – $1,500" },
      { value: "over-1500", label: "Over $1,500" },
    ],
  },
];

/** Pure filtering so the same rules can move to a Prisma `where` later. */
function applyFilters(list: CatalogueTour[], sp: Record<string, string>) {
  let out = [...list];

  const q = sp.q?.toLowerCase();
  if (q) {
    out = out.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.activities.some((a) => a.toLowerCase().includes(q)),
    );
  }

  if (sp.destination) {
    out = out.filter((t) => t.destination === sp.destination);
  }

  if (sp.collection) {
    out = out.filter((t) => t.collection === sp.collection);
  }

  if (sp.duration === "day") out = out.filter((t) => t.durationDays === 1);
  if (sp.duration === "short")
    out = out.filter((t) => t.durationDays >= 2 && t.durationDays <= 3);
  if (sp.duration === "long") out = out.filter((t) => t.durationDays >= 4);

  if (sp.budget === "under-500")
    out = out.filter((t) => comparableCents(t.priceFrom, t.currency) < 50_000);
  if (sp.budget === "500-1500")
    out = out.filter(
      (t) => comparableCents(t.priceFrom, t.currency) >= 50_000 && comparableCents(t.priceFrom, t.currency) <= 150_000,
    );
  if (sp.budget === "over-1500")
    out = out.filter((t) => comparableCents(t.priceFrom, t.currency) > 150_000);

  switch (sp.sort) {
    case "price-asc":
      out.sort((a, b) => comparableCents(a.priceFrom, a.currency) - comparableCents(b.priceFrom, b.currency));
      break;
    case "price-desc":
      out.sort((a, b) => comparableCents(b.priceFrom, b.currency) - comparableCents(a.priceFrom, a.currency));
      break;
    case "rating":
      out.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
      break;
    case "duration":
      out.sort((a, b) => a.durationDays - b.durationDays);
      break;
  }

  return out;
}

export default async function ToursPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requirePublicService("TRIP");
  const raw = await searchParams;
  const sp = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0]! : v ?? ""]),
  ) as Record<string, string>;

  const catalogue = await listTours();
  // Comfort and Premium of one trip share a card (src/lib/tour-versions.ts).
  const all = groupTourVersions(applyFilters(catalogue, sp));
  const { page, items: results } = paginateList(sp, all, 12);

  return (
    <PageShell overHero>
      <PageHero
        size="short"
        title="Trips and safaris"
        lede="Set plans with a guide price. Choose one, tell us your dates, and we confirm everything in writing."
        crumbs={[{ label: "Tours & Safaris" }]}
        image="/media/film/tours-poster.jpg"
        imagePosition="center 45%"
      >
        <PageActions onDark second={false} className="mt-8" />
      </PageHero>

      <Suspense fallback={<div className="h-16" />}>
        <FilterBar
          groups={filterGroups}
          sorts={sorts}
          resultCount={all.length}
          searchLabel="Search safaris"
        />
      </Suspense>

      <Container wide className="py-14">
        {sp.q ? (
          <p className="mb-8 text-sm text-[var(--ink-muted)]">
            Showing results for{" "}
            <span className="font-medium text-[var(--ink)]">“{sp.q}”</span>
          </p>
        ) : null}

        {results.length > 0 ? (
          <>
            <h2 className="sr-only">Results</h2>
            <SavedTripsStrip trips={catalogue.map((t) => ({ slug: t.slug, name: t.name, image: t.image ?? null, days: t.durationDays }))} />
            <div className="mb-6 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
              <CurrencyNote charge={catalogue[0]?.currency ?? "USD"} className="mr-auto text-[var(--ink-muted)]" />
              <ResidencySwitch />
            </div>
            <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((tour, i) => (
                <TourCard key={tour.slug} tour={tour} versions={tour.versions} priority={i < 3} />
              ))}
            </div>
          </>
        ) : (
          <EmptyState unlisted={catalogue.length === 0} />
        )}

        <Pagination page={page} pathname="/tours" params={raw} label="safaris" />
      </Container>
    </PageShell>
  );
}

function EmptyState({ unlisted }: { unlisted: boolean }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h2 className="mt-6 text-2xl">{unlisted ? "No tours are listed yet" : "Nothing matches those filters"}</h2>
      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
        {unlisted
          ? "Tell us the dates and what you want to see. The desk will reply with what it can arrange."
          : "Try widening the search. If you tell us what you had in mind, the desk can look at a private departure."}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button href="/tours" variant="outline">
          Clear filters
        </Button>
        <Button href="/enquire?service=TRIP" variant="accent" data-service="TRIP" data-placement="SERVICE_REQUEST">
          Ask for a private trip
        </Button>
      </div>
    </div>
  );
}
