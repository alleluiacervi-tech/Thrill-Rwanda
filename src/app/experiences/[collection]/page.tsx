import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { QuickAskCard } from "@/components/booking/quick-ask";
import {
  Answers,
  FaqSection,
  JourneyHero,
  PairWith,
  RequestSection,
  Story,
} from "@/components/journey/sections";
import { TourCard } from "@/components/cards/listing-cards";
import { Container, SectionHead } from "@/components/ui/primitives";
import { listTours } from "@/lib/catalogue";
import { collectionBySlug } from "@/lib/journeys";
import { canonicalPath } from "@/lib/search-visibility";
import { requirePublicService } from "@/lib/publication";
import { getSite } from "@/lib/settings";
import { withSharing } from "@/lib/seo";

// The request form needs a fresh submission token on every load.
export const dynamic = "force-dynamic";

type Params = Promise<{ collection: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { collection: slug } = await params;
  const collection = collectionBySlug(slug);
  if (!collection) return { title: "Experience not found" };
  return withSharing({
    title: `${collection.name} in Rwanda`,
    description: collection.lede,
    alternates: { canonical: canonicalPath(`/experiences/${collection.slug}`) },
  }, "volcanoes");
}

export default async function CollectionPage({ params }: { params: Params }) {
  const { collection: slug } = await params;
  const collection = collectionBySlug(slug);
  if (!collection) notFound();
  await requirePublicService("TRIP");
  const [{ publications }, tours] = await Promise.all([getSite(), listTours()]);
  // Approved offers filed under this collection in the tour form.
  const offers = tours.filter((tour) => tour.collection === collection.journey);

  return (
    <PageShell overHero>
      <JourneyHero
        title={collection.title}
        lede={collection.lede}
        image={collection.image}
        imagePosition={collection.imagePosition}
        crumbs={[
          { label: "Tours & Experiences", href: "/experiences" },
          { label: collection.name },
        ]}
        primary={{ href: "#request", label: "Start your request", service: "TRIP" }}
        secondary={{ href: "/how-it-works", label: "How it works" }}
      />

      <Story
        title={collection.story.title}
        body={collection.story.body}
        image={collection.story.image}
        imageAlt={collection.story.imageAlt}
        imagePosition={collection.story.imagePosition}
      />

      <Answers
        title="What we arrange"
        lede="Asked for from each supplier, confirmed in writing and listed on your quote before you commit."
        items={collection.arranges}
        image={collection.arrangesImage.src}
        imageAlt={collection.arrangesImage.alt}
        imagePosition={collection.arrangesImage.position}
      />

      {offers.length > 0 ? (
        <section className="py-20 sm:py-28">
          <Container wide>
            <SectionHead
              title="A trip to start from"
              lede="Use one of these as it stands, or as the outline for something of your own."
            />
            <div className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-14 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
              {/* All of them, here: this page is the collection's one URL, so no filtered list is linked. */}
              {offers.map((tour) => (
                <TourCard key={tour.slug} tour={tour} className="w-[84vw] max-w-[22rem] shrink-0 snap-center sm:w-[44vw] lg:w-auto lg:max-w-none" />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <RequestSection
        title="Tell us what you have in mind"
        lede="A request starts the conversation. It does not reserve anything or take a payment."
      >
        <QuickAskCard journey={collection.journey} subject={collection.name} />
      </RequestSection>

      <PairWith keys={collection.pairs} publications={publications} />

      <FaqSection items={collection.faqs} />
    </PageShell>
  );
}
