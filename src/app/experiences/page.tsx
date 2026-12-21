import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { QuickAskCard } from "@/components/booking/quick-ask";
import { TourCard } from "@/components/cards/listing-cards";
import { RwandaJourney } from "@/components/journey/rwanda-journey";
import { ParksBand } from "@/components/journey/park-cards";
import { journeyStops } from "@/lib/rwanda-journey";
import {
  JourneyHero,
  PairWith,
  RequestSection,
} from "@/components/journey/sections";
import { NextEdition } from "@/components/journey/editions";
import { TemberaBand } from "@/components/journey/tembera-band";
import { listEditions } from "@/lib/departures";
import { Button } from "@/components/ui/button";
import { Container, SectionHead } from "@/components/ui/primitives";
import { listTours } from "@/lib/catalogue";
import { collections, journeyImages } from "@/lib/journeys";
import { LIBRARY_PATH, type LibraryItem } from "@/lib/library";
import { fullLibrary } from "@/lib/library-store";
import { requirePublicService } from "@/lib/publication";
import { getSite } from "@/lib/settings";
import { withSharing } from "@/lib/seo";

// The request form needs a fresh submission token on every load.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { publications } = await getSite();
  return withSharing({
    // "Book" only while trips are bought online; otherwise it is a request.
    title: publications.TRIP === "DIRECT" ? "Rwanda tours and experiences: book a trip" : "Rwanda tours and experiences: private trips, safaris, honeymoons",
    description:
      "Private and luxury tours, honeymoons, Kigali city tours and safaris across Rwanda, planned by one travel desk and confirmed by written quote.",
    alternates: { canonical: "/experiences" },
  }, "volcanoes");
}

/** The library teaser: four photographs, our own trips first. */
const previewOf = (items: LibraryItem[]) =>
  [
    ...items.filter((i) => i.kind === "photo" && i.source === "own"),
    ...items.filter((i) => i.kind === "photo" && i.source !== "own"),
  ].slice(0, 4);

/** Four doors. One photograph, the product name, and the line that says what it is. */
const ways = [
  ...collections.map((c) => ({
    href: `/experiences/${c.slug}`,
    name: c.name,
    blurb: c.blurb,
    image: c.image,
    position: c.imagePosition,
  })),
  {
    href: "/tours",
    name: "Tours & safaris",
    blurb: "Gorillas, chimpanzees and the Big Five",
    image: journeyImages.safari,
    position: "center 40%",
  },
];

export default async function ExperiencesPage() {
  await requirePublicService("TRIP");
  const [{ publications }, tours, nextEdition, library] = await Promise.all([
    getSite(),
    listTours(),
    listEditions(1).then((list) => list[0]).catch(() => undefined),
    fullLibrary(),
  ]);

  return (
    <PageShell overHero>
      <JourneyHero
        eyebrow="Tours & Experiences"
        title="Every way to see"
        titleEm="the thousand hills."
        lede="Travel privately, celebrate a marriage, spend a day in Kigali or go looking for gorillas. Choose how you want to travel and we shape the journey around it."
        image={journeyImages.volcano}
        imagePosition="center 80%"
        crumbs={[{ label: "Tours & Experiences" }]}
        primary={{ href: "#request", label: "Plan a journey", service: "TRIP" }}
        secondary={{ href: "#ways", label: "Ways to travel" }}
      />

      {/* ------------------------------------------------------------ Ways */}
      <section id="ways" className="scroll-mt-24 py-20 sm:py-28">
        <Container wide>
          <SectionHead
            eyebrow="Ways to travel"
            title={
              <>
                Choose the journey <em>that fits you</em>
              </>
            }
            lede="Four ways in. Each one is planned for your dates and confirmed in a written quote."
          />

          <ul className="mt-10 divide-y divide-[var(--line)] sm:mt-12 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:divide-y-0 lg:mt-14 lg:grid-cols-4 lg:gap-x-7">
            {ways.map((way) => (
              <li key={way.href} className="py-5 first:pt-0 last:pb-0 sm:py-0">
                <Link
                  href={way.href}
                  className="group flex items-center gap-4 rounded-[var(--radius-card)] [-webkit-tap-highlight-color:transparent] touch-manipulation sm:block"
                >
                  <span className="relative block aspect-[4/3] w-[7.5rem] shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-bone-200 ring-1 ring-black/5 sm:aspect-[3/2] sm:w-full">
                    <Image
                      src={way.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 120px"
                      className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]"
                      style={way.position ? { objectPosition: way.position } : undefined}
                    />
                  </span>
                  <span className="min-w-0 flex-1 sm:mt-3.5">
                    <span className="flex items-start justify-between gap-2 sm:justify-start sm:gap-2.5">
                      <span className="font-display text-[1.25rem] leading-tight text-[var(--ink)] transition-colors duration-200 group-hover:text-forest-800">
                        {way.name}
                      </span>
                      <ArrowRight
                        className="mt-1 size-4 shrink-0 text-forest-800 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                    <span className="mt-1.5 block text-sm leading-snug text-[var(--ink-muted)]">{way.blurb}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <TemberaBand>{nextEdition ? <NextEdition edition={nextEdition} /> : null}</TemberaBand>

      {/* ----------------------------------------------------- Destinations */}
      <section className="py-20 sm:py-28">
        <Container wide>
          <SectionHead
            eyebrow="Where to go"
            title="Rwanda's parks and places"
            lede="Small enough to cross in a day, varied enough to fill a fortnight."
            action={
              <Button href="/tours" variant="outline">
                All tours & safaris
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            }
          />
          <div className="mt-6 lg:mt-10">
            <RwandaJourney stops={journeyStops} />
          </div>
        </Container>
      </section>

      <ParksBand />

      {/* ------------------------------------------------- Photos & films */}
      <section className="py-20 sm:py-28">
        <Container wide>
          <SectionHead
            eyebrow="Photos & films"
            title={
              <>
                See it <em>before you go</em>
              </>
            }
            lede="The trails, parks, lake and city our trips go to, in photographs and short films."
            action={
              <Button href={LIBRARY_PATH} variant="outline">
                Open the library
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            }
          />
          <Link
            href={LIBRARY_PATH}
            aria-label="Open the photo and film library"
            className="group mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-14 lg:grid-cols-4"
          >
            {previewOf(library).map((item, i) => (
              <span
                key={item.src}
                className={`relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-bone-200 ring-1 ring-black/5 ${i % 2 ? "lg:translate-y-8" : ""}`}
              >
                <Image
                  src={item.src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 24vw, 48vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.03]"
                />
              </span>
            ))}
          </Link>
        </Container>
      </section>

      {/* ------------------------------------------------- Approved offers */}
      {tours.length > 0 ? (
        <section className="relative overflow-hidden bg-bone-100 py-20 sm:py-28">
          <div aria-hidden className="imigongo absolute inset-0 opacity-[0.035]" />
          <Container wide className="relative">
            <SectionHead
              eyebrow="Ready-made itineraries"
              title={
                <>
                  A place to <em>start the conversation</em>
                </>
              }
              lede="Review an itinerary, then ask for a quote for your dates."
              action={
                <Button href="/tours" variant="primary">
                  Browse all
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              }
            />
            <div className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-14 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
              {tours.slice(0, 3).map((tour) => (
                <TourCard key={tour.slug} tour={tour} className="w-[84vw] max-w-[22rem] shrink-0 snap-center sm:w-[44vw] lg:w-auto lg:max-w-none" />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <RequestSection
        title={
          <>
            Not sure yet? <em>Tell us the outline.</em>
          </>
        }
        lede="When, how many, and how to reach you are enough to begin. A request does not reserve anything or take a payment."
      >
        <QuickAskCard journey="SAFARI" subject="A trip in Rwanda" />
      </RequestSection>

      <PairWith keys={["flights", "weddings", "groups"]} publications={publications} />
    </PageShell>
  );
}
