import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { FeaturedFilm, MediaLibrary, type Kind } from "@/components/library/media-library";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { featuredFilm, LIBRARY_PATH, libraryPlaces, type LibraryPlace } from "@/lib/library";
import { fullLibrary } from "@/lib/library-store";
import { reelJsonLd, reels, rwandaFilm } from "@/lib/media";
import { offer } from "@/lib/offer";
import { requirePublicService } from "@/lib/publication";
import { getSite } from "@/lib/settings";
import { site } from "@/lib/site";
import { withSharing } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return withSharing({
    title: "Rwanda trip photos and films",
    description:
      "Photographs and films of what a Rwanda trip looks like: gorillas in Volcanoes, game drives in Akagera, the Nyungwe canopy, Lake Kivu, Kigali and Rwandan culture.",
    alternates: { canonical: LIBRARY_PATH },
  }, "volcanoes");
}

type Search = Promise<{ type?: string; place?: string }>;

export default async function GalleryPage({ searchParams }: { searchParams: Search }) {
  await requirePublicService("TRIP");
  const [{ publications }, query, libraryItems] = await Promise.all([getSite(), searchParams, fullLibrary()]);
  const { tripAction, tripDirect } = offer(publications);
  const initialKind: Kind = query.type === "photos" ? "photo" : query.type === "films" ? "film" : "all";
  const initialPlace = libraryPlaces.some((p) => p.id === query.place) ? (query.place as LibraryPlace) : null;
  const own = libraryItems.filter((i) => i.source === "own").length;

  return (
    <PageShell overHero>
      {/* Our own reels, as video objects on the page that shows them. */}
      <JsonLd data={{ "@context": "https://schema.org", "@graph": reels.map((reel) => reelJsonLd(reel, site.url)) }} />

      <PageHero
        eyebrow="Photos & films"
        title={
          <>
            See it before <em className="text-sun-400">you go.</em>
          </>
        }
        lede="The forests, parks, lake and city our trips go to. Pictures marked “Our trip” were taken on Thrill Rwanda trips; the rest are credited to their source."
        crumbs={[{ label: "Tours & Experiences", href: "/experiences" }, { label: "Photos & films" }]}
        className="pb-24 sm:pb-32"
      >
        <div className="mt-10 sm:mt-14">
          <FeaturedFilm film={featuredFilm} sdSrc={rwandaFilm.video.sd} chapters={rwandaFilm.chapters} />
        </div>
      </PageHero>

      <section id="library" className="scroll-mt-24 py-14 sm:py-20">
        <Container wide>
          <div className="mb-8 max-w-2xl sm:mb-10">
            <h2 className="text-display-sm">The library</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--ink-muted)] sm:text-[1.0625rem]">
              {libraryItems.length} pictures and films, {own} of them from our own trips. Choose a place to see it, then open
              any frame full screen.
            </p>
          </div>
          <MediaLibrary items={libraryItems} initialKind={initialKind} initialPlace={initialPlace} />
        </Container>
      </section>

      <section className="on-dark relative overflow-hidden bg-forest-950 py-16 sm:py-20">
        <div aria-hidden className="contours-light absolute inset-0 opacity-[0.05]" />
        <Container className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-display-sm text-white">Seen somewhere you want to stand?</h2>
            <p className="mt-3 text-base leading-relaxed text-forest-100/80">
              {tripDirect
                ? "Book a set trip, or tell us where and when and we plan one around your dates."
                : "Tell us where and when. We plan the trip around your dates and send a written quote. Nothing is reserved or charged by asking."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href={tripDirect ? "/tours" : "/enquire?service=TRIP"} variant="accent" size="lg" data-service="TRIP" data-placement="SERVICE_REQUEST">
              {tripAction}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Button
              href={tripDirect ? "/enquire?service=TRIP" : "/tours"}
              variant="outline"
              size="lg"
              className="border-white/45 text-white hover:border-bone-50 hover:bg-bone-50 hover:text-forest-950"
            >
              {tripDirect ? "Plan a custom trip" : "All tours & safaris"}
            </Button>
          </div>
        </Container>
      </section>
    </PageShell>
  );
}
