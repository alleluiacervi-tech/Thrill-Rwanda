import { comparableCents } from "@/lib/utils";
import { requirePublicService } from "@/lib/publication";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { paginateList } from "@/lib/pagination";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { FilterBar } from "@/components/search/filter-bar";
import { VehicleCard } from "@/components/cards/listing-cards";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { listVehicles, type CatalogueVehicle } from "@/lib/catalogue";
import { vehicleImages } from "@/lib/images";
import { canonicalPath, robotsForCount } from "@/lib/search-visibility";
import { withSharing } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const count = await listVehicles().then((rows) => rows.length).catch(() => 0);
  const robots = robotsForCount(count);
  return withSharing({
    title: "Car Hire in Rwanda — Self-Drive & Chauffeured",
    description: count
      ? "Vehicles listed for hire in Rwanda, self-drive or with a driver. The desk checks availability and the price for your dates."
      : "Ask about self-drive or chauffeured transport in Rwanda. No vehicles are listed yet; the desk checks availability for your dates.",
    alternates: { canonical: canonicalPath("/cars") },
    ...(robots ? { robots } : {}),
  }, "film");
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const sorts = [
  { value: "", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Best rated" },
  { value: "seats", label: "Most seats" },
];

const filterGroups = [
  {
    key: "category",
    label: "Vehicle type",
    options: [
      { value: "4x4 Safari", label: "4x4 Safari" },
      { value: "Executive Van", label: "Executive Van" },
      { value: "Executive Sedan", label: "Executive Sedan" },
      { value: "Compact SUV", label: "Compact SUV" },
    ],
  },
  {
    key: "seats",
    label: "Seats",
    options: [
      { value: "4", label: "4+ seats" },
      { value: "6", label: "6+ seats" },
      { value: "7", label: "7+ seats" },
    ],
  },
  {
    key: "transmission",
    label: "Transmission",
    options: [
      { value: "Automatic", label: "Automatic" },
      { value: "Manual", label: "Manual" },
    ],
  },
];

function applyFilters(list: CatalogueVehicle[], sp: Record<string, string>) {
  let out = [...list];

  const q = sp.q?.toLowerCase();
  if (q) {
    out = out.filter(
      (v) =>
        `${v.make} ${v.model}`.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q),
    );
  }

  if (sp.category) out = out.filter((v) => v.category === sp.category);
  if (sp.seats) out = out.filter((v) => v.seats >= Number(sp.seats));
  if (sp.transmission)
    out = out.filter((v) => v.transmission === sp.transmission);

  switch (sp.sort) {
    case "price-asc":
      out.sort((a, b) => comparableCents(a.pricePerDay, a.currency) - comparableCents(b.pricePerDay, b.currency));
      break;
    case "price-desc":
      out.sort((a, b) => comparableCents(b.pricePerDay, b.currency) - comparableCents(a.pricePerDay, a.currency));
      break;
    case "rating":
      out.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
      break;
    case "seats":
      out.sort((a, b) => b.seats - a.seats);
      break;
  }

  return out;
}

export default async function CarsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requirePublicService("TRANSPORT");
  const raw = await searchParams;
  const sp = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0]! : v ?? ""]),
  ) as Record<string, string>;

  const catalogue = await listVehicles();
  const all = applyFilters(catalogue, sp);
  const { page, items: results } = paginateList(sp, all, 12);

  return (
    <PageShell overHero>
      <PageHero
        eyebrow="Car Hire"
        title="A vehicle that suits the road"
        lede="Ask about self-drive or chauffeured transport. Vehicle availability, insurance conditions and handover terms are checked for your arrangement."
        crumbs={[{ label: "Car Hire" }]}
        image={vehicleImages["toyota-rav4-2022"]}
        imagePosition="center 70%"
      />

      <Suspense fallback={<div className="h-16" />}>
        <FilterBar
          groups={filterGroups}
          sorts={sorts}
          resultCount={all.length}
          searchLabel="Search vehicles"
        />
      </Suspense>

      <Container wide className="py-14">
        {results.length > 0 ? (
          <>
            <h2 className="sr-only">Results</h2>
            <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.map((v) => (
                <VehicleCard key={v.slug} vehicle={v} />
              ))}
            </div>
          </>
        ) : (
          <div className="mx-auto max-w-md py-20 text-center">
            <p className="font-display text-6xl text-clay-300">—</p>
            <h2 className="mt-6 text-2xl">{catalogue.length === 0 ? "No vehicles are listed yet" : "No vehicles match"}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              {catalogue.length === 0
                ? "Tell us the dates and the desk will check what is available."
                : "No vehicles are listed for this search. Tell us the dates and the desk will check what is available."}
            </p>
            <div className="mt-8 flex justify-center gap-3">
              <Button href="/cars" variant="outline">
                Clear filters
              </Button>
              <Button href="/contact" variant="accent">
                Check availability
              </Button>
            </div>
          </div>
        )}

        <Pagination page={page} pathname="/cars" params={raw} label="vehicles" />
      </Container>
    </PageShell>
  );
}
