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

export const metadata: Metadata = withSharing(
  {
    title: "Where to go in Rwanda: parks, Lake Kivu, Kigali and Nyanza",
    description: "Seven places to go in Rwanda and what each is for: gorillas, savannah, rainforest, a great lake, the capital and the old royal seat.",
    alternates: { canonical: DESTINATIONS_PATH },
  },
  "film",
);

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

      <section className="py-16 sm:py-20 lg:py-24">
        <Container wide>
          <ul className="grid gap-x-6 gap-y-12 md:grid-cols-2 lg:gap-y-16">
            {shown.map((d) => {
              const trips = groupTourVersions(tripsTo(d.id, tours)).length;
              return (
                <li key={d.id} className="group relative">
                  <div className="relative aspect-[3/2] overflow-hidden bg-bone-200">
                    <Image
                      src={d.image!}
                      alt={d.imageAlt ?? ""}
                      fill
                      sizes="(min-width: 1024px) 55vw, 100vw"
                      className="object-cover transition-transform duration-[2s] ease-out group-hover:scale-[1.03]"
                      style={d.position ? { objectPosition: d.position } : undefined}
                    />
                  </div>
                  <div className="mt-5 grid gap-2">
                    <div>
                      <h2 className="text-title">
                        <Link href={d.href} className="underline-offset-[0.16em] after:absolute after:inset-0 focus-visible:underline focus-visible:outline-none group-hover:underline">
                          {d.name}
                        </Link>
                      </h2>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">{d.region}</p>
                    </div>
                    <div className="leading-relaxed text-[var(--ink-muted)]">
                      <p className="max-w-xl">{d.intro}</p>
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
          <h2 className="text-title">
            <Link href="/national-parks/gishwati-mukura" className="underline-offset-[0.16em] after:absolute after:inset-0 group-hover:underline">
              Gishwati-Mukura
            </Link>
          </h2>
          <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{gishwati.intro} {gishwati.bestFor}</p>
        </div>
      </section>

      <section className="py-16 sm:py-20 lg:py-24">
        <Container wide className="flex flex-wrap items-end justify-between gap-8">
          <p className="max-w-[24ch] font-display text-title">Not sure how they fit together?</p>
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
