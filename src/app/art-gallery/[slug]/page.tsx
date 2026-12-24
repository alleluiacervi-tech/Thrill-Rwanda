import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArtPrice, ArtTile } from "@/components/art/art-tile";
import { CurrencyNote } from "@/components/currency/currency-note";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { ART_NAME, ART_PATH, artPath, kindLabel } from "@/lib/art";
import { getArtPiece, listArt } from "@/lib/art-store";
import { requestHref } from "@/lib/page-offer";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";
import { cn } from "@/lib/utils";

export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const piece = await getArtPiece((await params).slug);
  if (!piece) return { title: "Piece not found" };
  return pageMetadata({
    title: `${piece.title} | ${ART_NAME}`,
    absolute: true,
    description: piece.story.replace(/\s+/g, " ").slice(0, 155),
    path: artPath(piece.slug),
    photo: "volcanoes",
  });
}

export default async function ArtPiecePage({ params }: Params) {
  const [{ slug }, site] = await Promise.all([params, getSite()]);
  const piece = await getArtPiece(slug);
  if (!piece) notFound();
  const others = (await listArt()).filter((p) => p.slug !== piece.slug && p.status !== "SOLD").sort((a, b) => Number(b.kind === piece.kind) - Number(a.kind === piece.kind)).slice(0, 4);
  const sold = piece.status === "SOLD";
  const address = new URL(artPath(piece.slug), siteMeta.url).toString();
  const facts = [
    ["Kind", kindLabel(piece.kind)],
    ["Made by", piece.maker],
    ["Made in", piece.origin],
    ["Materials", piece.materials],
    ["Size", piece.size],
  ].filter((f): f is [string, string] => !!f[1]);

  return (
    <PageShell offer={{ label: sold ? "Ask for one like it" : "Ask about this piece", short: "Ask", ask: `"${piece.title}"` }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: piece.title,
          description: piece.story,
          url: address,
          image: piece.images.map((src) => new URL(src, siteMeta.url).toString()),
          category: kindLabel(piece.kind),
          ...(piece.priceRwf
            ? {
                offers: {
                  "@type": "Offer",
                  url: address,
                  price: piece.priceRwf,
                  priceCurrency: "RWF",
                  availability: `https://schema.org/${{ AVAILABLE: "InStock", TO_ORDER: "MadeToOrder", SOLD: "SoldOut" }[piece.status]}`,
                },
              }
            : {}),
        }}
      />
      <Container wide className="pb-20 pt-8 sm:pb-28 sm:pt-10">
        <Breadcrumbs items={[{ label: ART_NAME, href: ART_PATH }, { label: piece.title }]} className="text-[var(--ink-muted)]" />
        <div className="mt-8 grid gap-10 lg:grid-cols-[7fr_5fr] lg:gap-20">
          <ul className="grid grid-cols-2 gap-2 lg:self-start">
            {piece.images.map((src, i) => {
              const cover = i === 0;
              // Details sit two by two; one left over takes the whole row.
              const wide = cover || (i === piece.images.length - 1 && i % 2 === 1);
              return (
                <li key={src} className={wide ? "col-span-2" : undefined}>
                  <span className={cn("relative block bg-[#efeade]", cover ? "aspect-square sm:aspect-[5/4]" : wide ? "aspect-[3/2]" : "aspect-[4/5]")}>
                    <Image
                      src={src}
                      alt={cover ? piece.alt : `${piece.title}, photo ${i + 1}`}
                      fill
                      priority={cover}
                      sizes={wide ? "(min-width: 1024px) 56vw, 100vw" : "(min-width: 1024px) 28vw, 50vw"}
                      // The whole work, never cropped, on the cover.
                      className={cover ? "object-contain p-[4%]" : "object-cover"}
                    />
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="lg:sticky lg:top-28 lg:self-start">
            <h1 className="text-[clamp(2.25rem,1.5rem+2.4vw,3.75rem)] leading-[1]">{piece.title}</h1>
            <ArtPrice piece={piece} className="mt-5 block text-xl font-semibold" />
            {sold ? null : <CurrencyNote charge="RWF" atCheckout={false} className="mt-1.5 text-[var(--ink-muted)]" />}
            <p className="mt-7 whitespace-pre-line text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{piece.story}</p>
            <dl className="mt-8 border-t border-[var(--line)] text-[0.9375rem]">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-[var(--line)] py-3">
                  <dt className="text-[var(--ink-muted)]">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href={requestHref({ about: "art", piece: piece.slug })} variant="accent" size="lg">
                {sold ? "Ask for one like it" : "Ask about this piece"}
              </Button>
              {site.contact.whatsapp ? (
                <Button href={`${site.contact.whatsapp}?text=${encodeURIComponent(`Hello, I would like to ask about "${piece.title}": ${address}`)}`} variant="outline" size="lg">
                  Ask on WhatsApp
                </Button>
              ) : null}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[var(--ink-muted)]">
              A request, not a purchase. Tell us where it should go; we confirm the piece, the price and delivery in writing before you pay.
            </p>
          </div>
        </div>

        {others.length ? (
          <section aria-labelledby="more-art" className="mt-24 sm:mt-32">
            <h2 id="more-art" className="text-[clamp(2rem,1.5rem+1.6vw,3rem)] leading-tight">
              Also in the gallery
            </h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
              {others.map((p) => (
                <li key={p.slug}>
                  <ArtTile piece={p} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Container>
    </PageShell>
  );
}
