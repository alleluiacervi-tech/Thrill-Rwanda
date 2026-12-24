import Image from "next/image";
import Link from "next/link";
import { ResidencySwitch } from "@/components/booking/residency-price";
import { TourCard } from "@/components/cards/listing-cards";
import { FlushTiles } from "@/components/journey/flush-tiles";
import { LionBand } from "@/components/journey/lion-band";
import { ParkMap } from "@/components/journey/park-map";
import { Answers } from "@/components/journey/sections";
import { PageActions } from "@/components/layout/page-actions";
import { PageHero, PageShell, type Crumb } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container, SectionHead } from "@/components/ui/primitives";
import type { CatalogueTour } from "@/lib/catalogue";
import { fact as registryFact, factDate, factValue } from "@/lib/facts";
import type { Park } from "@/lib/national-parks";
import { parkOffer, requestHref } from "@/lib/page-offer";
import { destinationCards } from "@/lib/places";
import { getPublications } from "@/lib/publication";
import { publicListings } from "@/lib/public-listings";
import { RELIEF_MAP } from "@/lib/rwanda-journey";
import { site } from "@/lib/site";
import { stayLink } from "@/lib/stays";
import { groupTourVersions } from "@/lib/tour-versions";
import { cn } from "@/lib/utils";

/**
 * One destination, park or not, told the same way: the place, what you do
 * there in its own photographs, the longer story, the figures with their
 * source, the trips that go, where people sleep, and where to go next.
 */
export async function DestinationPage({
  place,
  path,
  crumbs,
  trips: all,
  schemaType,
}: {
  place: Park;
  path: string;
  crumbs: Crumb[];
  trips: CatalogueTour[];
  /** schema.org types for the place itself. */
  schemaType: string[];
}) {
  const trips = groupTourVersions(all);
  const short = place.name.replace(" National Park", "");
  const now = new Date();
  const [publications, listings] = await Promise.all([getPublications(), publicListings()]);
  const stay = publications.STAY === "HIDDEN" ? null : stayLink({ href: "/hotels", label: "" }, listings.stays).href;
  // Fees and figures come from the facts registry. One past its review date is not shown.
  const fees = (place.fees ?? []).flatMap((fee) => {
    const found = registryFact(fee.key, now);
    return found ? [{ label: fee.label, found }] : [];
  });
  const feesChecked = fees.map((fee) => fee.found.verifiedAt).sort().at(-1);
  const known = [
    ...place.facts.map((item) => ({ title: item.label, body: item.value })),
    ...(place.registry ?? []).flatMap(({ label, key }) => {
      const found = registryFact(key, now);
      const value = found ? factValue(found) : null;
      return value ? [{ title: label, body: value.charAt(0).toUpperCase() + value.slice(1) }] : [];
    }),
    ...fees.map(({ label, found }) => ({ title: label, body: `${factValue(found)} per person${found.validTo ? `, until ${factDate(found.validTo)}` : ""}` })),
  ];
  const [opening, ...chapters] = place.story;
  const others = destinationCards.filter((d) => d.id !== place.id && d.image).slice(0, 4);

  return (
    <PageShell overHero={Boolean(place.image)} offer={parkOffer(short, place.name, trips.length)}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": schemaType,
          name: place.name,
          description: place.intro,
          url: new URL(path, site.url).toString(),
          address: { "@type": "PostalAddress", addressCountry: "RW" },
          ...(place.image ? { image: new URL(place.image, site.url).toString() } : {}),
          touristType: place.highlights,
        }}
      />
      <PageHero title={place.name} lede={place.intro} crumbs={crumbs} image={place.image} imagePosition={place.imagePosition}>
        <PageActions onDark={Boolean(place.image)} className="mt-8" />
      </PageHero>

      <section className="pt-16 sm:pt-20 lg:pt-24">
        <Container wide className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
          <h2 className="max-w-[16ch] text-title">{opening.heading}</h2>
          <div className="max-w-xl space-y-5 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
            {opening.paragraphs.map((text) => (
              <p key={text.slice(0, 32)}>{text}</p>
            ))}
            <p className="text-[var(--ink)]">
              <span className="font-semibold">Good for:</span> {place.bestFor}
            </p>
          </div>
        </Container>
        {place.detail ? (
          <div className="relative mt-12 aspect-[4/3] overflow-hidden bg-bone-200 sm:mt-14 sm:aspect-[21/9]">
            <Image src={place.detail.src} alt={place.detail.alt} fill sizes="100vw" className="object-cover" />
          </div>
        ) : (
          <ParkMap park={place} className="mt-12 sm:mt-14" />
        )}
      </section>

      <ThingsToDo items={place.doing} chapters={chapters} />
      {place.id === "akagera" ? <LionBand action={false} /> : null}

      {known.length ? (
        <Answers tone="mist" title={place.name.endsWith("Park") ? "The park in figures" : "Useful to know"} items={known}>
          <p className="mt-6 text-sm leading-relaxed text-[var(--ink-muted)]">
            Figures from{" "}
            <a href={place.source.url} rel="noopener" className="underline underline-offset-4">{place.source.name}</a>, checked {factDate(place.source.checked)}.
            {place.moreSources?.map((more) => (
              <span key={more.url}>
                {" "}Also from <a href={more.url} rel="noopener" className="underline underline-offset-4">{more.name}</a>, checked {factDate(more.checked)}.
              </span>
            ))}
            {fees.length && feesChecked ? ` Official fees checked ${factDate(feesChecked)}.` : ""}
            {place.feesGuide ? (
              <>
                {" "}
                <Link href={place.feesGuide.href} className="underline underline-offset-4">{place.feesGuide.label}</Link>.
              </>
            ) : null}
          </p>
        </Answers>
      ) : null}

      {/* The trips that come here. */}
      <section id="trips" className="scroll-mt-16 py-16 sm:py-20 lg:py-24">
        <Container wide>
          <SectionHead
            title={trips.length ? `Trips to ${short}` : `Plan a trip to ${short}`}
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
                <TourCard key={tour.slug} tour={tour} versions={tour.versions} />
              ))}
            </div>
          ) : null}
          <div className="mt-12 flex flex-wrap gap-3">
            <Button href={requestHref({ service: "TRIP", place: place.name })} variant="accent" data-service="TRIP" data-placement="SERVICE_REQUEST">{trips.length ? "Ask for a private trip" : `Plan a trip to ${short}`}</Button>
            <Button href="/tours" variant="outline">All trips</Button>
          </div>
        </Container>
      </section>

      <Answers
        title="Before you go"
        items={[
          ...(place.stay
            ? [{
                title: "Where you sleep",
                body: (
                  <>
                    {place.stay}
                    {stay ? (
                      <>
                        {" "}
                        <Link href={stay} className="underline underline-offset-4">Ask us to find a room</Link>.
                      </>
                    ) : null}
                  </>
                ),
              }]
            : []),
          {
            title: "Good to know",
            body: (
              <ul className="space-y-3">
                {place.goodToKnow.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ),
          },
          ...(place.links.some((link) => link.href.startsWith("/guides/"))
            ? [{
                title: "Read more",
                body: (
                  <ul className="space-y-2">
                    {place.links.filter((link) => link.href.startsWith("/guides/")).map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className="underline underline-offset-4">{link.label}</Link>
                      </li>
                    ))}
                  </ul>
                ),
              }]
            : []),
        ]}
      />

      <section className="pb-16 pt-4 sm:pb-20 sm:pt-8 lg:pb-24">
        <Container wide>
          <h2 className="text-title">Where next</h2>
        </Container>
        <FlushTiles
          className="mt-8"
          tiles={others.map((other) => ({ title: other.name, label: other.title, href: other.href, image: other.image ?? RELIEF_MAP.src, position: other.position }))}
        />
      </section>
    </PageShell>
  );
}

/** What you do here: one line of photographs of one shape. The things we have no photograph of follow as text. */
function ThingsToDo({ items, chapters }: { items: Park["doing"]; chapters: Park["story"] }) {
  const columns = Math.min(items.length, 3);
  return (
    <section className="py-16 sm:py-20 lg:py-24">
      {items.length ? (
        <Container wide className={cn("grid gap-x-6 gap-y-10", columns === 2 && "md:grid-cols-2", columns === 3 && "md:grid-cols-3")}>
          {items.map((item) => (
            <figure key={item.title}>
              <div className={cn("relative overflow-hidden bg-bone-200", columns === 1 ? "aspect-[4/3] sm:aspect-[21/9]" : columns === 2 ? "aspect-[3/2]" : "aspect-[4/3] md:aspect-[4/5] lg:aspect-square")}>
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes={columns === 1 ? "100vw" : "(min-width: 768px) 45vw, 100vw"}
                  className="object-cover"
                  style={item.position ? { objectPosition: item.position } : undefined}
                />
              </div>
              <figcaption className="mt-4">
                <h3 className="text-subtitle">{item.title}</h3>
                <p className="mt-1.5 max-w-md leading-relaxed text-[var(--ink-muted)]">{item.line}</p>
              </figcaption>
            </figure>
          ))}
        </Container>
      ) : null}
      {chapters.length ? (
        <Container wide className={cn(items.length > 0 && "mt-14 sm:mt-16")}>
          {chapters.map((section) => (
            <div key={section.heading} className="grid gap-4 border-t border-[var(--line-strong)] py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20 lg:py-10">
              <h2 className="max-w-md text-subtitle">{section.heading}</h2>
              <div className="max-w-xl space-y-4 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
                {section.paragraphs.map((text) => (
                  <p key={text.slice(0, 32)}>{text}</p>
                ))}
              </div>
            </div>
          ))}
        </Container>
      ) : null}
    </section>
  );
}
