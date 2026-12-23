import type { Metadata } from "next";
import { FlushTiles } from "@/components/journey/flush-tiles";
import { ArrowRight } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { QuickAskCard } from "@/components/booking/quick-ask";
import { TourCard } from "@/components/cards/listing-cards";
import { RwandaJourney } from "@/components/journey/rwanda-journey";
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
import { groupTourVersions } from "@/lib/tour-versions";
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
  const [{ publications }, catalogue, nextEdition] = await Promise.all([
    getSite(),
    listTours(),
    listEditions(1).then((list) => list[0]).catch(() => undefined),
  ]);
  // One card per trip: Comfort and Premium share it (src/lib/tour-versions.ts).
  const tours = groupTourVersions(catalogue);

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


        </Container>
        <FlushTiles className="mt-12 lg:mt-14" tiles={ways.map((w) => ({ label: w.blurb, title: w.name, href: w.href, image: w.image, position: w.position }))} />
      </section>

      {/* ------------------------------------------------- Approved offers */}
      {tours.length > 0 ? (
        <section className="relative overflow-hidden bg-white py-20 sm:py-28">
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
                <TourCard key={tour.slug} tour={tour} versions={tour.versions} className="w-[84vw] max-w-[22rem] shrink-0 snap-center sm:w-[44vw] lg:w-auto lg:max-w-none" />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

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
