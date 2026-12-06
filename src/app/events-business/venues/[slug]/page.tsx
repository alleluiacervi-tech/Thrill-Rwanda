import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Building2 } from "lucide-react";
import { PageShell, Breadcrumbs } from "@/components/layout/page-shell";
import { breadcrumbJsonLd, JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { publicBusinessVenueCatalogue } from "@/lib/business-venue-catalogue";
import { layouts, meetingVenues, type MeetingSpace } from "@/lib/meeting-directory";
import { requirePublicService } from "@/lib/publication";
import { venuePath, venueSource } from "@/lib/venue-page";

export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("en-RW");

export function generateStaticParams() {
  return meetingVenues.map((venue) => ({ slug: venue.slug }));
}

const loadVenue = cache(async (slug: string) => {
  const catalogue = await publicBusinessVenueCatalogue();
  const venue = catalogue.venues.find((item) => item.slug === slug);
  if (!venue) return null;
  const rooms = catalogue.spaces.filter((space) => space.venue === venue.slug);
  return { venue, rooms, source: venueSource(venue) };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const loaded = await loadVenue((await params).slug);
  if (!loaded) return {};
  const canonical = venuePath(loaded.venue.slug);
  return {
    title: loaded.venue.name,
    description: loaded.venue.description,
    alternates: { canonical },
    openGraph: { url: canonical },
    ...(loaded.source ? {} : { robots: { index: false, follow: true } }),
  };
}

function roomFigures(space: MeetingSpace) {
  const layoutsShown = layouts.flatMap((layout) => {
    const value = space.capacities[layout];
    return value ? [[layout, value] as const] : [];
  });
  return { layoutsShown, maximum: space.publishedMaximum ?? 0 };
}

export default async function VenuePage({ params }: { params: Promise<{ slug: string }> }) {
  await requirePublicService("EVENT");
  const loaded = await loadVenue((await params).slug);
  if (!loaded) notFound();
  const { venue, rooms, source } = loaded;
  const crumbs = [
    { label: "Events and business", href: "/events-business" },
    { label: venue.name, href: venuePath(venue.slug) },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": venue.kind === "Hotel" ? "Hotel" : "EventVenue",
    name: venue.name,
    description: venue.description,
    ...(source ? { sameAs: source } : {}),
  };

  return (
    <PageShell>
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Container wide className="py-12 sm:py-16">
        <Breadcrumbs
          items={[{ label: "Events and business", href: "/events-business" }, { label: venue.name }]}
          className="mb-6"
        />
        <p className="flex items-center gap-2 text-sm">
          <Building2 className="size-4" aria-hidden /> {venue.kind}
        </p>
        <h1 className="mt-2 text-display">{venue.name}</h1>
        <p className="mt-4 max-w-2xl">{venue.description}</p>
        {source ? (
          <p className="mt-4 max-w-2xl text-sm">
            Capacity figures below are the ones already stored from{" "}
            <a href={source} className="underline underline-offset-4">{source}</a>.
            A blank room means that page did not publish a figure. Thrill checks availability before a proposal.
          </p>
        ) : (
          <p className="mt-4 max-w-2xl">
            This page does not publish capacity figures, because no source URL is stored for this venue.
          </p>
        )}
        <div className="mt-6">
          <Button href={`/events-business?venue=${venue.slug}#request`}>Request a proposal</Button>
        </div>
        <ul className="mt-10 divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
          {rooms.map((space) => {
            const figures = source ? roomFigures(space) : null;
            return (
              <li key={space.id} id={space.id} className="p-5">
                <h2 className="text-xl">{space.name}</h2>
                <p className="mt-1 text-sm">{space.type}</p>
                {figures && figures.layoutsShown.length > 0 ? (
                  <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    {figures.layoutsShown.map(([layout, value]) => (
                      <div key={layout}>
                        <dt className="inline">{layout} </dt>
                        <dd className="inline tabular-nums">{number.format(value)}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                {figures && figures.maximum > 0 ? (
                  <p className="mt-2 text-sm">Published maximum {number.format(figures.maximum)}</p>
                ) : null}
                {source && figures && figures.layoutsShown.length === 0 && figures.maximum === 0 ? (
                  <p className="mt-2 text-sm">No capacity figure is stored for this room.</p>
                ) : null}
              </li>
            );
          })}
        </ul>
        {rooms.length === 0 ? <p className="mt-6">No rooms are stored for this venue.</p> : null}
        <p className="mt-8 text-sm">
          <Link href="/events-business#venues" className="underline underline-offset-4">All Kigali venues</Link>
        </p>
      </Container>
    </PageShell>
  );
}
