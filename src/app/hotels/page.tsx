import { PageActions } from "@/components/layout/page-actions";
import { comparableCents } from "@/lib/utils";
import { requirePublicService } from "@/lib/publication";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { paginateList } from "@/lib/pagination";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { FilterBar } from "@/components/search/filter-bar";
import { HotelCard } from "@/components/cards/listing-cards";
import { Button } from "@/components/ui/button";
import { FlushTiles } from "@/components/journey/flush-tiles";
import { Answers } from "@/components/journey/sections";
import { Container, SectionHead } from "@/components/ui/primitives";
import { listHotels, type CatalogueHotel } from "@/lib/catalogue";
import { destinationImages } from "@/lib/images";
import { STAY_REQUEST_HREF } from "@/lib/stays";
import { canonicalPath, robotsForCount } from "@/lib/search-visibility";
import { withSharing } from "@/lib/seo";

const hotelsDescription =
  "Explore Rwanda stays and ask the desk to check room options, inclusions and prices for your dates.";

export async function generateMetadata(): Promise<Metadata> {
  const count = await listHotels().then((rows) => rows.length).catch(() => 0);
  const robots = robotsForCount(count);
  return withSharing({
    title: "Hotels, Lodges & Camps in Rwanda",
    description: hotelsDescription,
    alternates: { canonical: canonicalPath("/hotels") },
    ...(robots ? { robots } : {}),
  }, "film");
}

/** Where people stay, by what they came for. No property is named until it is listed. */
const places = [
  { title: "By the volcanoes", label: "Musanze and Kinigi, before a gorilla trek", image: "/media/photos/mount-sabyinyo.jpg" },
  { title: "On Lake Kivu", label: "Rubavu, Karongi and Rusizi", image: "/media/photos/lake-kivu-karongi.jpg" },
  { title: "In the savannah", label: "In and around Akagera", image: "/media/photos/akagera-lake.jpg" },
  { title: "In Kigali", label: "Your first or last night", image: "/media/photos/kigali-centre-night.jpg" },
];

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const sorts = [
  { value: "", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Best rated" },
];

const filterGroups = [
  {
    key: "area",
    label: "Area",
    options: [
      { value: "Musanze", label: "Musanze (Volcanoes)" },
      { value: "Rubavu", label: "Lake Kivu (Rubavu)" },
      { value: "Kigali", label: "Kigali" },
      { value: "Akagera", label: "Akagera" },
    ],
  },
  {
    key: "stars",
    label: "Star rating",
    options: [
      { value: "5", label: "5 star" },
      { value: "4", label: "4 star and up" },
    ],
  },
  {
    key: "board",
    label: "Board",
    options: [
      { value: "All-inclusive", label: "All-inclusive" },
      { value: "Full board", label: "Full board" },
      { value: "Breakfast", label: "Breakfast included" },
    ],
  },
];

function applyFilters(list: CatalogueHotel[], sp: Record<string, string>) {
  let out = [...list];

  const q = sp.q?.toLowerCase();
  if (q) {
    out = out.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.location.toLowerCase().includes(q),
    );
  }

  if (sp.area) out = out.filter((h) => h.location.includes(sp.area));
  if (sp.stars) out = out.filter((h) => (h.stars ?? 0) >= Number(sp.stars));
  if (sp.board)
    out = out.filter((h) =>
      h.amenities.some((a) => a.toLowerCase() === sp.board.toLowerCase()),
    );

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
  }

  return out;
}

export default async function HotelsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requirePublicService("STAY");
  const raw = await searchParams;
  const sp = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0]! : v ?? ""]),
  ) as Record<string, string>;

  const catalogue = await listHotels();
  const all = applyFilters(catalogue, sp);
  const { page, items: results } = paginateList(sp, all, 12);

  // Nothing listed: no filters or empty results, just how the desk helps and the way to ask.
  if (catalogue.length === 0) {
    return (
      <PageShell overHero>
        <PageHero
          title="Somewhere good to stay"
          lede="Tell us where and when. We ask the lodges and hotels themselves and send you the choices and prices in writing."
          crumbs={[{ label: "Hotels & stays" }]}
          image="/media/photos/lake-kivu-islands-wide.jpg"
        >
          <PageActions onDark second={false} className="mt-8" />
        </PageHero>

        <section className="py-16 sm:py-20 lg:py-24">
          <Container wide>
            <SectionHead title="Where do you want to wake up?" lede="Choose a place and tell us your dates." />
          </Container>
          <FlushTiles
            className="mt-10 sm:mt-14"
            tiles={places.map((place) => ({
              ...place,
              href: `${STAY_REQUEST_HREF}&subject=${encodeURIComponent(`A stay: ${place.title}`)}`,
            }))}
          />
        </section>

        <Answers
          title="How we find your room"
          items={[
            { title: "You tell us", body: "The place, the dates, how many of you, and what you like to spend if you want to say." },
            { title: "We ask", body: "The lodge or hotel tells us what is free and what it costs on those nights. We do not guess from a list." },
            { title: "You choose", body: "Each choice comes with what it includes and its cancellation terms. Nothing is reserved or charged until you accept." },
          ]}
        >
          <p className="mt-8 leading-relaxed text-[var(--ink-muted)]">
            Planning more than a room?{" "}
            <Link href="/experiences" className="underline underline-offset-4">See the trips</Link>, where the stays are part of the plan.
          </p>
        </Answers>
      </PageShell>
    );
  }

  return (
    <PageShell overHero>
      <PageHero
        size="short"
        title="Somewhere good to stay"
        lede="Choose a place and your dates. We check the rooms and the price with the hotel and confirm in writing."
        crumbs={[{ label: "Hotels" }]}
        image={destinationImages["lake-kivu"]}
      >
        <PageActions onDark second={false} className="mt-8" />
      </PageHero>

      <Suspense fallback={<div className="h-16" />}>
        <FilterBar
          groups={filterGroups}
          sorts={sorts}
          resultCount={all.length}
          searchLabel="Search stays"
        />
      </Suspense>

      <Container wide className="py-14">
        {results.length > 0 ? (
          <>
            <h2 className="sr-only">Results</h2>
            <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.map((hotel) => (
                <HotelCard key={hotel.slug} hotel={hotel} />
              ))}
            </div>
          </>
        ) : (
          <div className="mx-auto max-w-md py-20 text-center">
            <h2 className="mt-6 text-2xl">No properties match</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              No stays are listed for this search. Tell us the area and dates and the desk will check what is available.
            </p>
            <div className="mt-8 flex justify-center gap-3">
              <Button href="/hotels" variant="outline">
                Clear filters
              </Button>
              <Button href={STAY_REQUEST_HREF} variant="accent">
                Ask the desk
              </Button>
            </div>
          </div>
        )}

        <Pagination page={page} pathname="/hotels" params={raw} label="stays" />
      </Container>
    </PageShell>
  );
}
