import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { PageActions } from "@/components/layout/page-actions";
import { PageShell, Breadcrumbs } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { Container, SectionHead } from "@/components/ui/primitives";
import { publicBusinessVenueCatalogue } from "@/lib/business-venue-catalogue";
import { factDate } from "@/lib/facts";
import { layouts, meetingVenues, type MeetingSpace } from "@/lib/meeting-directory";
import { requirePublicService } from "@/lib/publication";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";
import {
  comparisonBySlug,
  comparisonRooms,
  comparisonVenueCount,
  hasFigure,
  layoutsWithFigures,
  roomMaximum,
  venueComparisons,
  venueGate,
  venuePath,
  venueSource,
  VENUES_PATH,
} from "@/lib/venue-page";

export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("en-GB");

export function generateStaticParams() {
  return [...meetingVenues.map((venue) => ({ slug: venue.slug })), ...venueComparisons.map((c) => ({ slug: c.slug }))];
}

const load = cache(async (slug: string) => {
  const catalogue = await publicBusinessVenueCatalogue();
  const comparison = comparisonBySlug(slug);
  if (comparison) {
    const rows = comparisonRooms(comparison, catalogue.venues, catalogue.spaces);
    // A comparison needs at least two venues to compare.
    return comparisonVenueCount(rows) >= 2 ? { kind: "comparison" as const, comparison, rows } : null;
  }
  const venue = catalogue.venues.find((item) => item.slug === slug);
  if (!venue) return null;
  const rooms = catalogue.spaces.filter((space) => space.venue === venue.slug);
  return { kind: "venue" as const, venue, rooms, source: venueSource(venue), gate: venueGate(venue, rooms) };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const loaded = await load((await params).slug);
  if (!loaded) return {};
  const { name } = await getSite();
  if (loaded.kind === "comparison") {
    const venues = comparisonVenueCount(loaded.rows);
    return pageMetadata({
      title: `${loaded.comparison.title}: ${loaded.rows.length} spaces at ${venues} venues | ${name}`,
      absolute: true,
      description: `${loaded.comparison.lede} ${loaded.rows.length} spaces at ${venues} venues, each with its operator's figure and a link to the source.`,
      path: venuePath(loaded.comparison.slug),
      photo: "kigali",
      kicker: "Kigali venue directory",
    });
  }
  const { venue, rooms, source, gate } = loaded;
  const figures = rooms.filter(hasFigure);
  const largest = figures.length ? Math.max(...figures.map(roomMaximum)) : 0;
  return pageMetadata({
    title: `${venue.name} meeting rooms & capacities (${rooms.length} spaces) | ${name}`,
    absolute: true,
    description: source && largest
      ? `${venue.name}: ${rooms.length} event spaces, the largest for up to ${number.format(largest)} people, with capacities by layout from the operator's own page.${venue.address ? ` ${venue.address.text}.` : ""}`
      : venue.description,
    path: venuePath(venue.slug),
    photo: "kigali",
    kicker: "Kigali venue directory",
    index: gate.index,
  });
}

function CapacityTable({ rooms, caption }: { rooms: MeetingSpace[]; caption: string }) {
  const shown = layoutsWithFigures(rooms);
  return (
    <div className="mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Capacities by layout">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-[var(--line-strong)]">
            <th scope="col" className="py-2 pr-4 font-semibold">Space</th>
            <th scope="col" className="py-2 pr-4 font-semibold">Type</th>
            {shown.map((layout) => (
              <th key={layout} scope="col" className="py-2 pr-4 text-right font-semibold">{layout}</th>
            ))}
            <th scope="col" className="py-2 text-right font-semibold">Published maximum</th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((space) => (
            <tr key={space.id} id={space.id} className="scroll-mt-28 border-b border-[var(--line)]">
              <th scope="row" className="py-2 pr-4 font-normal">{space.name}</th>
              <td className="py-2 pr-4">{space.type}</td>
              {shown.map((layout) => (
                <td key={layout} className="tnum py-2 pr-4 text-right">
                  {space.capacities[layout] ? number.format(space.capacities[layout]!) : "—"}
                </td>
              ))}
              <td className="tnum py-2 text-right">{space.publishedMaximum ? number.format(space.publishedMaximum) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-[var(--ink-faint)]">A dash means the operator does not publish a figure for that layout.</p>
    </div>
  );
}

export default async function VenuePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePublicService("EVENT");
  const loaded = await load((await params).slug);
  if (!loaded) notFound();

  if (loaded.kind === "comparison") {
    const { comparison, rows } = loaded;
    return (
      <PageShell>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: comparison.heading,
            itemListElement: rows.map(({ space, venue }, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "MeetingRoom",
                name: `${space.name}, ${venue.name}`,
                maximumAttendeeCapacity: roomMaximum(space),
                containedInPlace: { "@type": "EventVenue", name: venue.name, url: new URL(venuePath(venue.slug), siteMeta.url).toString() },
              },
            })),
          }}
        />
        <Container wide className="py-12 sm:py-16">
          <Breadcrumbs items={[{ label: "Venues", href: VENUES_PATH }, { label: comparison.title }]} className="mb-6" />
          <h1 className="text-display">{comparison.heading}</h1>
          <p className="mt-4 max-w-2xl text-lg text-[var(--ink-muted)]">
            {comparison.lede} {rows.length} spaces at {comparisonVenueCount(rows)} venues qualify; the largest is{" "}
            {rows[0]!.space.name} at {rows[0]!.venue.name}, for up to {number.format(roomMaximum(rows[0]!.space))} people.
          </p>
          <PageActions second={false} className="mt-7" />
          <h2 className="mt-10 text-xl">The spaces, largest first</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line-strong)]">
                  <th scope="col" className="py-2 pr-4 font-semibold">Space</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Venue</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Type</th>
                  <th scope="col" className="py-2 pr-4 text-right font-semibold">Up to</th>
                  <th scope="col" className="py-2 font-semibold">Source</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ space, venue }) => (
                  <tr key={`${venue.slug}-${space.id}`} className="border-b border-[var(--line)]">
                    <th scope="row" className="py-2 pr-4 font-normal">{space.name}</th>
                    <td className="py-2 pr-4">
                      <Link href={venuePath(venue.slug)} className="underline underline-offset-4">{venue.name}</Link>
                    </td>
                    <td className="py-2 pr-4">{space.type}</td>
                    <td className="tnum py-2 pr-4 text-right">{number.format(roomMaximum(space))}</td>
                    <td className="py-2">
                      <a href={venue.source} rel="noopener" className="underline underline-offset-4">Operator</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-8 text-sm text-[var(--ink-faint)]">
            Figures are each operator&apos;s published maximum for the space, in any layout. We check your dates and layout with the venue before we send a proposal.{" "}
            <Link href={VENUES_PATH} className="underline underline-offset-4">All Kigali venues</Link>,{" "}
            <Link href="/events-business#request" className="underline underline-offset-4">Ask for a proposal</Link>
          </p>
        </Container>
      </PageShell>
    );
  }

  const { venue, rooms, source } = loaded;
  const search = await searchParams;
  // Old /events-business?venue=…&room=… links redirect here; they still preselect the room.
  const room = rooms.find(({ id }) => id === search.room);
  const layout = layouts.find((value) => value === search.layout);
  const attendees = typeof search.attendees === "string" && /^\d{1,5}$/.test(search.attendees) ? Number(search.attendees) : 0;
  const preference = room ? `${room.name} at ${venue.name}` : venue.name;
  const figures = rooms.filter(hasFigure);
  const largest = figures.length ? figures.reduce((a, b) => (roomMaximum(b) > roomMaximum(a) ? b : a)) : null;
  const photoOk = venue.image && (venue.imageRights === "owned" || venue.imageRights === "licensed");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": venue.kind === "Hotel" ? ["Hotel", "EventVenue"] : "EventVenue",
    name: venue.name,
    description: venue.description,
    url: new URL(venuePath(venue.slug), siteMeta.url).toString(),
    ...(source ? { sameAs: source } : {}),
    ...(venue.address ? { address: { "@type": "PostalAddress", streetAddress: venue.address.text, addressLocality: "Kigali", addressCountry: "RW" } } : {}),
    ...(photoOk ? { image: new URL(venue.image!, siteMeta.url).toString() } : {}),
    ...(source
      ? {
          containsPlace: figures.map((space) => ({
            "@type": "MeetingRoom",
            name: space.name,
            maximumAttendeeCapacity: roomMaximum(space),
          })),
        }
      : {}),
  };

  return (
    <PageShell>
      <JsonLd data={jsonLd} />
      <Container wide className="py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Venues", href: VENUES_PATH }, { label: venue.name }]} className="mb-6" />
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="text-[var(--ink-muted)]">
              {venue.kind} in Kigali
            </p>
            <h1 className="mt-3 text-display">{venue.name}</h1>
            <p className="mt-4 max-w-2xl text-lg text-[var(--ink-muted)]">
              {source && largest
                ? `${venue.name} has ${rooms.length} event ${rooms.length === 1 ? "space" : "spaces"} in our directory; ${figures.length} publish a capacity, and the largest, ${largest.name}, takes up to ${number.format(roomMaximum(largest))} people. ${venue.description}`
                : venue.description}
            </p>
            <PageActions second={false} className="mt-7" />
            <dl className="mt-6 space-y-2 text-sm">
              {venue.address ? (
                <div className="flex gap-2">
                  <dt className="sr-only">Address</dt>
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <dd>
                    {venue.address.text}{" "}
                    <a href={venue.address.source} rel="noopener" className="text-[var(--ink-faint)] underline underline-offset-4">(source)</a>
                  </dd>
                </div>
              ) : null}
              {source ? (
                <div className="flex gap-2">
                  <dt className="sr-only">Official page</dt>
                  <ExternalLink className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <dd>
                    <a href={source} rel="noopener" className="underline underline-offset-4">Operator&apos;s meetings page</a>
                    {venue.capacitiesCheckedAt ? <>, capacities checked {factDate(venue.capacitiesCheckedAt)}</> : null}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
          {photoOk ? (
            <div className="relative aspect-[4/3] overflow-hidden">
              <Image src={venue.image!} alt={venue.imageAlt ?? venue.name} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </div>
          ) : null}
        </div>

        <section className="mt-12" aria-labelledby="capacities">
          <h2 id="capacities" className="text-display-sm">Capacities by layout</h2>
          {source ? (
            <CapacityTable rooms={rooms} caption={`Event spaces at ${venue.name} and their published capacities by layout`} />
          ) : (
            <p className="mt-4 max-w-2xl">No source page is stored for this venue yet, so no capacity figures are shown.</p>
          )}
        </section>

        <p className="mt-10 text-sm">
          <Link href={VENUES_PATH} className="underline underline-offset-4">All Kigali venues</Link>
          {venueComparisons.map((c) => (
            <span key={c.slug}>
              {", "}
              <Link href={venuePath(c.slug)} className="underline underline-offset-4">{c.title}</Link>
            </span>
          ))}
        </p>
      </Container>

      <Container wide id="request" className="grid scroll-mt-28 gap-10 border-t border-[var(--line)] py-16 lg:grid-cols-2">
        <div>
          <SectionHead title={`Check a date at ${venue.name}`} />
          <p className="mt-4">
            Send your dates, headcount and layout. We check the venue and supplier options, then send a written proposal with the scope, costs and terms.
          </p>
          <p className="mt-4">Venue to check <strong>{preference}</strong></p>
        </div>
        <ServiceEnquiryForm
          key={`${venue.slug}-${room?.id ?? ""}-${layout ?? ""}-${attendees}`}
          journey="BUSINESS_EVENT"
          submissionKey={randomUUID()}
          context={`Preferred meeting space: ${preference}${room && layout ? ` (${layout} layout)` : ""}`}
          initial={{
            location: "Kigali",
            eventType: "Meeting or conference",
            ...(attendees > 0 && attendees <= 10000 ? { partySize: String(attendees) } : {}),
          }}
        />
      </Container>
    </PageShell>
  );
}
