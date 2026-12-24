import type { Metadata } from "next";
import { PageActions } from "@/components/layout/page-actions";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { FeaturedFilm, MediaLibrary, type Kind } from "@/components/library/media-library";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/primitives";
import { featuredFilm, LIBRARY_PATH, libraryPlaces, type LibraryPlace } from "@/lib/library";
import { fullLibrary } from "@/lib/library-store";
import { reelJsonLd, reels, rwandaFilm } from "@/lib/media";
import { offer } from "@/lib/offer";
import { licenceUrl, photoCredits } from "@/lib/photo-credits";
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
  const { tripDirect } = offer(publications);
  const initialKind: Kind = query.type === "photos" ? "photo" : query.type === "films" ? "film" : "all";
  const initialPlace = libraryPlaces.some((p) => p.id === query.place) ? (query.place as LibraryPlace) : null;
  const own = libraryItems.filter((i) => i.source === "own").length;

  return (
    <PageShell>
      {/* Our own reels, as video objects on the page that shows them. */}
      <JsonLd data={{ "@context": "https://schema.org", "@graph": reels.map((reel) => reelJsonLd(reel, site.url)) }} />

      <PageHero
        title="See it before you go"
        lede="The parks, the lake and the city. Pictures marked “Our trip” are ours; the rest name their source."
        crumbs={[{ label: "Experiences", href: "/experiences" }, { label: "Photos & films" }]}
      />
      <section className="on-dark bg-forest-950 py-12 text-white sm:py-16">
        <Container wide>
          <FeaturedFilm film={featuredFilm} sdSrc={rwandaFilm.video.sd} chapters={rwandaFilm.chapters} />
        </Container>
      </section>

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

      <section id="credits" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
        <Container wide className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <h2 className="text-display-sm">Photo credits</h2>
            <p className="mt-4 max-w-md leading-relaxed text-[var(--ink-muted)]">
              These photographers share their work under a Creative Commons licence. We show it resized and cropped to fit the page.
            </p>
          </div>
          <ul className="border-t border-[var(--line-strong)]">
            {photoCredits.map((credit) => (
              <li key={credit.src} className="grid gap-1 border-b border-[var(--line)] py-4 sm:grid-cols-2 sm:gap-6">
                <a href={credit.page} rel="noopener" className="font-medium underline underline-offset-4">{credit.shows}</a>
                <span className="text-[var(--ink-muted)]">
                  {credit.by}, <a href={licenceUrl(credit)} rel="license noopener" className="underline underline-offset-4">{credit.licence}</a>
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="on-dark relative overflow-hidden bg-forest-950 py-16 sm:py-20">
        <Container className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-display-sm text-white">Seen somewhere you want to stand?</h2>
            <p className="mt-3 text-base leading-relaxed text-forest-100/80">
              {tripDirect
                ? "Book a set trip, or tell us where and when and we plan one around your dates."
                : "Tell us where and when. We plan the trip around your dates and send a written quote. Nothing is reserved or charged by asking."}
            </p>
          </div>
          <PageActions onDark />
        </Container>
      </section>
    </PageShell>
  );
}
