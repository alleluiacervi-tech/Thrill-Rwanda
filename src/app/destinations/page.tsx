import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ParkMap } from "@/components/journey/park-map";
import { PageActions } from "@/components/layout/page-actions";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/primitives";
import { listTours } from "@/lib/catalogue";
import { parks } from "@/lib/national-parks";
import { destinationCards, DESTINATIONS_PATH, tripsTo } from "@/lib/places";
import { requirePublicService } from "@/lib/publication";
import { withSharing } from "@/lib/seo";
import { site } from "@/lib/site";
import { groupTourVersions } from "@/lib/tour-versions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = withSharing(
  {
    title: "Where to go in Rwanda: parks, Lake Kivu, Kigali and Nyanza",
    description: "Seven places to go in Rwanda and what each is for: gorillas, savannah, rainforest, a great lake, the capital and the old royal seat.",
    alternates: { canonical: DESTINATIONS_PATH },
  },
  "film",
);

/** Widths repeat every four places, so two photographs never sit side by side at the same size. */
const SHAPE = [
  { span: "lg:col-span-7", ratio: "lg:aspect-[7/5]" },
  { span: "lg:col-span-5", ratio: "lg:aspect-[1/1]" },
  { span: "lg:col-span-5", ratio: "lg:aspect-[1/1]" },
  { span: "lg:col-span-7", ratio: "lg:aspect-[7/5]" },
];

export default async function DestinationsPage() {
  await requirePublicService("TRIP");
  const tours = await listTours();
  const gishwati = parks.find((park) => park.id === "gishwati-mukura")!;
  const shown = destinationCards.filter((d) => d.image);
  return (
    <PageShell overHero>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Where to go in Rwanda",
          itemListElement: destinationCards.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.name, url: new URL(d.href, site.url).toString() })),
        }}
      />
      <PageHero
        title="Where to go in Rwanda"
        lede="A small country with very different corners. Most trips join two or three of them."
        crumbs={[{ label: "Destinations" }]}
        image="/media/photos/rwanda-sunrise.jpg"
        imagePosition="62% center"
      >
        <PageActions onDark className="mt-8" />
      </PageHero>

      <section className="py-20 sm:py-32">
        <Container wide>
          <ul className="grid gap-x-6 gap-y-16 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-24">
            {shown.map((d, i) => {
              const shape = SHAPE[i % SHAPE.length];
              const trips = groupTourVersions(tripsTo(d.id, tours)).length;
              return (
                <li key={d.id} className={cn("group relative", shape.span)}>
                  <div className={cn("photo-open relative aspect-[4/3] overflow-hidden bg-bone-200", shape.ratio)}>
                    <Image
                      src={d.image!}
                      alt={d.imageAlt ?? ""}
                      fill
                      sizes="(min-width: 1024px) 55vw, 100vw"
                      className="object-cover transition-transform duration-[2s] ease-out group-hover:scale-[1.03]"
                      style={d.position ? { objectPosition: d.position } : undefined}
                    />
                  </div>
                  <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:gap-8">
                    <div>
                      <h2 className="text-[clamp(2.25rem,1.6rem+1.8vw,3.25rem)] leading-[1]">
                        <Link href={d.href} className="underline-offset-[0.16em] after:absolute after:inset-0 focus-visible:underline focus-visible:outline-none group-hover:underline">
                          {d.name}
                        </Link>
                      </h2>
                      <p className="mt-2 text-sm text-[var(--ink-muted)]">{d.region}</p>
                    </div>
                    <div className="leading-relaxed text-[var(--ink-muted)]">
                      <p className="max-w-md">{d.intro}</p>
                      {trips ? <p className="mt-3 text-sm font-semibold text-[var(--ink)]">{trips === 1 ? "1 trip goes here" : `${trips} trips go here`}</p> : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* No photograph of our own yet, so the map stands in. */}
      <section className="group relative bg-bone-100 lg:grid lg:grid-cols-2">
        <ParkMap park={gishwati} className="lg:min-h-[34rem]" />
        <div className="flex flex-col justify-center px-5 py-14 sm:px-8 lg:px-16 xl:px-24">
          <h2 className="text-[clamp(2.25rem,1.5rem+2.4vw,3.75rem)] leading-[1.02]">
            <Link href="/national-parks/gishwati-mukura" className="underline-offset-[0.16em] after:absolute after:inset-0 group-hover:underline">
              Gishwati-Mukura
            </Link>
          </h2>
          <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{gishwati.intro} {gishwati.bestFor}</p>
        </div>
      </section>

      <section className="py-20 sm:py-28">
        <Container wide className="flex flex-wrap items-end justify-between gap-8">
          <p className="max-w-[24ch] font-display text-[clamp(2.25rem,1.5rem+2.4vw,3.75rem)] leading-[1.04]">Not sure how they fit together?</p>
          <p className="max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
            Read <Link href="/guides/how-many-days-in-rwanda" className="text-[var(--ink)] underline underline-offset-4">how many days you need</Link> and{" "}
            <Link href="/guides/best-time-to-visit-rwanda" className="text-[var(--ink)] underline underline-offset-4">the best time to visit</Link>, or compare{" "}
            <Link href="/national-parks" className="text-[var(--ink)] underline underline-offset-4">the four national parks</Link>.
          </p>
        </Container>
      </section>
    </PageShell>
  );
}
