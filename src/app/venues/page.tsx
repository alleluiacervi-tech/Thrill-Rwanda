import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, Breadcrumbs } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { publicBusinessVenueCatalogue } from "@/lib/business-venue-catalogue";
import { fact, factDate, factValue } from "@/lib/facts";
import { requirePublicService } from "@/lib/publication";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";
import {
  comparisonRooms,
  comparisonVenueCount,
  hasFigure,
  roomMaximum,
  venueComparisons,
  venuePath,
  venueSource,
  VENUES_PATH,
} from "@/lib/venue-page";

/**
 * The Kigali Venue Capacity Directory (brief §11.4): every space we hold a
 * published figure for, venue by venue, with the operator's page linked.
 */

export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("en-GB");

async function directory() {
  const catalogue = await publicBusinessVenueCatalogue();
  const venues = catalogue.venues
    .filter((venue) => venueSource(venue))
    .map((venue) => {
      const rooms = catalogue.spaces.filter((space) => space.venue === venue.slug);
      const figures = rooms.filter(hasFigure);
      const largest = figures.length ? figures.reduce((a, b) => (roomMaximum(b) > roomMaximum(a) ? b : a)) : null;
      return { venue, rooms, figures, largest };
    })
    .sort((a, b) => (b.largest ? roomMaximum(b.largest) : 0) - (a.largest ? roomMaximum(a.largest) : 0));
  const spaces = venues.reduce((sum, v) => sum + v.rooms.length, 0);
  const comparisons = venueComparisons
    .map((comparison) => ({ comparison, rows: comparisonRooms(comparison, catalogue.venues, catalogue.spaces) }))
    .filter(({ rows }) => comparisonVenueCount(rows) >= 2);
  return { venues, spaces, comparisons };
}

export async function generateMetadata(): Promise<Metadata> {
  const [{ venues, spaces }, { name }] = await Promise.all([directory(), getSite()]);
  return pageMetadata({
    title: `Kigali conference venues & capacities: ${spaces} spaces at ${venues.length} venues | ${name}`,
    absolute: true,
    description: `Meeting rooms, ballrooms, halls and gardens at ${venues.length} Kigali venues, with the capacity each operator publishes by layout and a link to the source. Ask the Kigali desk to check a date.`,
    path: VENUES_PATH,
    photo: "kigali",
    kicker: "Kigali venue directory",
    index: venues.length > 0,
  });
}

export default async function VenuesPage() {
  await requirePublicService("EVENT");
  const { venues, spaces, comparisons } = await directory();
  const mice = fact("mice-revenue-2025", new Date());
  const events = fact("mice-events-2025", new Date());
  const top = venues[0];

  return (
    <PageShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Kigali event venues",
          itemListElement: venues.map(({ venue }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: new URL(venuePath(venue.slug), siteMeta.url).toString(),
            name: venue.name,
          })),
        }}
      />
      <Container wide className="py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Events and business", href: "/events-business" }, { label: "Venues" }]} className="mb-6" />
        <h1 className="text-display">Kigali conference venues and their capacities</h1>
        <p className="mt-4 max-w-3xl text-lg text-[var(--ink-muted)]">
          {spaces} meeting rooms, halls, ballrooms and outdoor spaces at {venues.length} Kigali venues, with the capacity each
          operator publishes for every layout.
          {top?.largest ? ` The largest single space is ${top.largest.name} at ${top.venue.name}, for up to ${number.format(roomMaximum(top.largest))} people.` : ""}{" "}
          Every figure links to the operator&apos;s own page.
        </p>
        {mice ? (
          <p className="mt-4 max-w-3xl text-sm text-[var(--ink-muted)]">
            Rwanda&apos;s meetings and events sector earned {factValue(mice)} in 2025
            {events ? <>, from {String(events.value)} international and regional events</> : null}, according to the{" "}
            <a href={mice.sourceUrl} rel="noopener" className="underline underline-offset-4">Rwanda Development Board</a>{" "}
            (read {factDate(mice.verifiedAt)}).
          </p>
        ) : null}

        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Kigali venues, their number of event spaces and the largest published capacity</caption>
            <thead>
              <tr className="border-b border-[var(--line-strong)]">
                <th scope="col" className="py-2 pr-4 font-semibold">Venue</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Type</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Address</th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">Spaces</th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">Largest space</th>
                <th scope="col" className="py-2 font-semibold">Source</th>
              </tr>
            </thead>
            <tbody>
              {venues.map(({ venue, rooms, largest }) => (
                <tr key={venue.slug} className="border-b border-[var(--line)]">
                  <th scope="row" className="py-3 pr-4 font-normal">
                    <Link href={venuePath(venue.slug)} className="font-semibold underline underline-offset-4">{venue.name}</Link>
                  </th>
                  <td className="py-3 pr-4">{venue.kind}</td>
                  <td className="py-3 pr-4">{venue.address?.text ?? "Kigali"}</td>
                  <td className="tnum py-3 pr-4 text-right">{rooms.length}</td>
                  <td className="tnum py-3 pr-4 text-right">{largest ? `${number.format(roomMaximum(largest))} · ${largest.name}` : "—"}</td>
                  <td className="py-3">
                    <a href={venueSource(venue)!} rel="noopener" className="underline underline-offset-4">Operator</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {comparisons.length ? (
          <section className="mt-12">
            <h2 className="text-xl">Compare by size and setting</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {comparisons.map(({ comparison, rows }) => (
                <li key={comparison.slug}>
                  <Link href={venuePath(comparison.slug)} className="block rounded-2xl border border-[var(--line)] p-5 hover:border-forest-700">
                    <span className="block font-semibold">{comparison.title}</span>
                    <span className="text-sm text-[var(--ink-faint)]">
                      {rows.length} spaces at {comparisonVenueCount(rows)} venues
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-12 flex flex-wrap gap-3">
          <Button href="/events-business#request">Ask for an event proposal</Button>
          <Button href="/weddings" variant="outline">Planning a wedding?</Button>
        </div>
      </Container>
    </PageShell>
  );
}
