import type { Metadata } from "next";
import { ArtWall } from "@/components/art/art-wall";
import { ImigongoRelief } from "@/components/brand/imigongo-relief";
import { CurrencyNote } from "@/components/currency/currency-note";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { ART_NAME, ART_PATH, type ArtPieceView } from "@/lib/art";
import { listArt } from "@/lib/art-store";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

const pieces = () => listArt().catch((): ArtPieceView[] => []);

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: `${ART_NAME}: Imigongo, imitako and Rwandan craft`,
    description: "Rwandan art and craft from our Kigali desk: Imigongo panels, imitako, baskets and more. Ask about a piece and we confirm the price and delivery in writing.",
    path: ART_PATH,
    photo: "volcanoes",
    // Out of search until there is something to see.
    index: (await pieces()).length > 0,
  });
}

export default async function ArtGalleryPage() {
  const list = await pieces();
  const empty = list.length === 0;
  return (
    <PageShell>
      <Container wide className="pb-24 pt-8 sm:pb-32 sm:pt-10">
        <Breadcrumbs items={[{ label: ART_NAME }]} className="text-[var(--ink-muted)]" />
        <div className={empty ? "mt-8 grid gap-14 lg:grid-cols-2 lg:items-center" : "mt-8 grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-end"}>
          <div>
            <h1 className="text-[clamp(2.75rem,1.4rem+4.6vw,5.5rem)] leading-[0.95]">{ART_NAME}</h1>
            {empty ? (
              <>
                <p className="mt-7 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
                  Imigongo, imitako, baskets and other Rwandan work will hang here soon. Looking for something now? Tell us what you have in mind and we will look for it.
                </p>
                <Button href="/enquire?subject=Art%20Gallery%3A%20a%20piece%20I%20am%20looking%20for" variant="accent" size="lg" className="mt-9">
                  Ask for a piece
                </Button>
              </>
            ) : null}
          </div>
          {empty ? (
            <ImigongoRelief className="w-full max-w-[19rem] sm:max-w-[25rem] lg:justify-self-center" />
          ) : (
            <p className="max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)] lg:justify-self-end">
              Rwandan work to take home, or to have at home before you ever visit. Ask about a piece and our Kigali desk confirms the price and delivery in writing.
            </p>
          )}
        </div>
        {empty ? null : (
          <div className="mt-14 sm:mt-20">
            <ArtWall pieces={list} />
            <CurrencyNote charge="RWF" className="mt-12 text-[var(--ink-muted)]" />
          </div>
        )}
      </Container>
    </PageShell>
  );
}
