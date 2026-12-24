import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageActions } from "@/components/layout/page-actions";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { FlushTiles } from "@/components/journey/flush-tiles";
import { ParkMap } from "@/components/journey/park-map";
import { Answers } from "@/components/journey/sections";
import { TourCard } from "@/components/cards/listing-cards";
import { ResidencySwitch } from "@/components/booking/residency-price";
import { Button } from "@/components/ui/button";
import { Container, SectionHead } from "@/components/ui/primitives";
import { listTours } from "@/lib/catalogue";
import { fact as registryFact, factDate, factValue } from "@/lib/facts";
import { parkOffer, requestHref } from "@/lib/page-offer";
import { parkPath, parks, PARKS_PATH, tripsInPark } from "@/lib/national-parks";
import { requirePublicService } from "@/lib/publication";
import { RELIEF_MAP } from "@/lib/rwanda-journey";
import { withSharing } from "@/lib/seo";
import { site } from "@/lib/site";

/**
 * One national park, told as a story: the landscape, what you will see and
 * do, the figures as the tourism board gives them, and what to know before
 * going, with the trips that go there.
 */

export function generateStaticParams() {
  return parks.map((park) => ({ park: park.id }));
}

const find = (id: string) => parks.find((park) => park.id === id);

export async function generateMetadata({ params }: { params: Promise<{ park: string }> }): Promise<Metadata> {
  const park = find((await params).park);
  if (!park) return {};
  return withSharing(
    {
      // Lower-case the first letter of the tagline, except a proper noun ("Rwanda's savannah").
      title: `${park.name}: ${/^(Rwanda|Africa|Kigali|Lake)\b/.test(park.title) ? park.title : park.title.charAt(0).toLowerCase() + park.title.slice(1)}`,
      description: `${park.intro} ${park.bestFor}`,
      alternates: { canonical: parkPath(park) },
    },
    park.id === "akagera" ? "film" : "volcanoes",
  );
}

export default async function ParkPage({ params }: { params: Promise<{ park: string }> }) {
  await requirePublicService("TRIP");
  const park = find((await params).park);
  if (!park) notFound();
  const others = parks.filter((p) => p.id !== park.id);
  const trips = tripsInPark(park.id, await listTours());
  const short = park.name.replace(" National Park", "");
  // Fees come from the facts registry. A fee past its review date is not shown.
  const now = new Date();
  const fees = (park.fees ?? []).flatMap((fee) => {
    const found = registryFact(fee.key, now);
    return found ? [{ label: fee.label, found }] : [];
  });
  const feesChecked = fees.map((fee) => fee.found.verifiedAt).sort().at(-1);
  const url = new URL(parkPath(park), site.url).toString();

  const [opening, ...chapters] = park.story;
  const known = [
    ...park.facts.map((item) => ({ title: item.label, body: item.value })),
    ...fees.map(({ label, found }) => ({ title: label, body: `${factValue(found)} per person${found.validTo ? `, until ${factDate(found.validTo)}` : ""}` })),
  ];

  return (
    <PageShell overHero={Boolean(park.image)} offer={parkOffer(short, park.name, trips.length)}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": ["Park", "TouristAttraction"],
          name: park.name,
          description: park.intro,
          url,
          address: { "@type": "PostalAddress", addressCountry: "RW" },
          ...(park.image ? { image: new URL(park.image, site.url).toString() } : {}),
          touristType: park.highlights,
          isAccessibleForFree: false,
        }}
      />
      <PageHero
        title={park.name}
        lede={park.intro}
        crumbs={[{ label: "National parks", href: PARKS_PATH }, { label: short }]}
        image={park.image}
        imagePosition={park.imagePosition}
      >
        <PageActions onDark={Boolean(park.image)} className="mt-8" />
      </PageHero>

      <section className="pt-20 sm:pt-28">
        <Container wide className="grid gap-8 lg:grid-cols-2 lg:gap-20">
          <h2 className="max-w-[14ch] font-display text-[clamp(2.25rem,1.4rem+3vw,4.25rem)] font-light leading-[1] tracking-[-0.015em]">{opening.heading}</h2>
          <div className="max-w-xl space-y-5 text-[1.125rem] leading-relaxed text-[var(--ink-muted)]">
            {opening.paragraphs.map((text) => (
              <p key={text.slice(0, 32)}>{text}</p>
            ))}
          </div>
        </Container>
        {park.detail ? (
          <div className="photo-open relative mt-14 aspect-[4/3] overflow-hidden bg-bone-200 sm:mt-20 sm:aspect-[21/9]">
            <Image src={park.detail.src} alt={park.detail.alt} fill sizes="100vw" className="object-cover" />
          </div>
        ) : (
          <ParkMap park={park} className="mt-14 sm:mt-20" />
        )}
      </section>

      <Container wide className="py-20 sm:py-28">
        {chapters.map((section) => (
          <section key={section.heading} className="grid gap-4 border-t border-[var(--line-strong)] py-10 lg:grid-cols-2 lg:gap-20 lg:py-14">
            <h2 className="max-w-md font-display text-[clamp(1.75rem,1.3rem+1.4vw,2.5rem)] font-light leading-[1.08] tracking-[-0.02em]">{section.heading}</h2>
            <div className="max-w-xl space-y-4 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
              {section.paragraphs.map((text) => (
                <p key={text.slice(0, 32)}>{text}</p>
              ))}
            </div>
          </section>
        ))}
      </Container>

      {park.gallery.length ? (
        <div className="grid gap-px sm:grid-cols-2">
          {park.gallery.map((photo) => (
            <div key={photo.src} className="relative aspect-[4/3] overflow-hidden bg-bone-200">
              <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
            </div>
          ))}
        </div>
      ) : null}

      <Answers tone="mist" title="The park in figures" items={known}>
        <p className="mt-6 text-sm leading-relaxed text-[var(--ink-muted)]">
          Figures from{" "}
          <a href={park.source.url} rel="noopener" className="underline underline-offset-4">{park.source.name}</a>, checked {factDate(park.source.checked)}.
          {park.moreSources?.map((more) => (
            <span key={more.url}>
              {" "}Also from <a href={more.url} rel="noopener" className="underline underline-offset-4">{more.name}</a>, checked {factDate(more.checked)}.
            </span>
          ))}
          {fees.length && feesChecked ? ` Official fees checked ${factDate(feesChecked)}.` : ""}
          {park.feesGuide ? (
            <>
              {" "}
              <Link href={park.feesGuide.href} className="underline underline-offset-4">{park.feesGuide.label}</Link>.
            </>
          ) : null}
        </p>
      </Answers>

      <section className="py-20 sm:py-28">
        <Container wide className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
          <h2 className="font-display text-[clamp(2.375rem,1.5rem+2.9vw,4rem)] font-light leading-[1] tracking-[-0.015em]">Before you go</h2>
          <ul className="border-t border-[var(--line-strong)]">
            {park.goodToKnow.map((item) => (
              <li key={item} className="border-b border-[var(--line-strong)] py-5 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{item}</li>
            ))}
          </ul>
        </Container>
      </section>

      {/* The trips an admin has placed in this park. */}
      <section id="trips" className="scroll-mt-16 border-t border-[var(--line)] py-20 sm:py-28">
        <Container wide>
          <SectionHead
            title={`Trips to ${short}`}
            lede={
              trips.length
                ? "Prices are per person, with transport and a guide. Choose a trip, then your dates."
                : `We have no set trip to ${short} yet. Tell us your dates and we plan one around you.`
            }
            action={trips.length ? <ResidencySwitch /> : undefined}
          />
          {trips.length ? (
            <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((tour) => (
                <TourCard key={tour.slug} tour={tour} />
              ))}
            </div>
          ) : null}
          <div className="mt-12 flex flex-wrap gap-3">
            <Button href={requestHref({ service: "TRIP", place: park.name })} variant="accent" data-service="TRIP" data-placement="SERVICE_REQUEST">{trips.length ? "Ask for a private trip" : `Plan a trip to ${short}`}</Button>
            <Button href="/tours" variant="outline">All trips</Button>
          </div>
        </Container>
      </section>

      <section className="border-t border-[var(--line)] pt-16 sm:pt-20">
        <Container wide>
          <h2 className="font-display text-[clamp(2rem,1.5rem+1.6vw,3rem)] font-light leading-[1] tracking-[-0.015em]">The other parks</h2>
        </Container>
        <FlushTiles
          className="mt-8"
          tiles={others.map((other) => ({
            title: other.name.replace(" National Park", ""),
            label: other.title,
            href: parkPath(other),
            image: other.image ?? RELIEF_MAP.src,
            position: other.image ? undefined : `${other.pins[0].x}% ${other.pins[0].y}%`,
          }))}
        />
      </section>
    </PageShell>
  );
}
