import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { MeetingDirectory } from "@/components/booking/meeting-directory";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { Answers } from "@/components/journey/sections";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Container, SectionHead } from "@/components/ui/primitives";
import { layouts } from "@/lib/meeting-directory";
import { publicBusinessVenueCatalogue } from "@/lib/business-venue-catalogue";
import { getPublications, requirePublicService } from "@/lib/publication";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { eventsCanonical } from "@/lib/venue-page";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const search = await searchParams;
  const [catalogue, { name }] = await Promise.all([
    publicBusinessVenueCatalogue().catch(() => ({ venues: [], spaces: [] })),
    getSite(),
  ]);
  return pageMetadata({
    title: `Conferences and events in Kigali | ${name}`,
    absolute: true,
    description: `Compare ${catalogue.spaces.length} meeting spaces at ${catalogue.venues.length} Kigali venues by capacity, then ask our Kigali desk for a written proposal for your conference, retreat or delegation.`,
    path: eventsCanonical(search, catalogue.venues),
    photo: "kigali",
    kicker: "Thrill Events & Business",
  });
}

export default async function EventsBusinessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePublicService("EVENT");
  const [publications, catalogue] = await Promise.all([getPublications(), publicBusinessVenueCatalogue()]);
  const search = await searchParams;
  const selectedVenue = catalogue.venues.find(({ slug }) => slug === search.venue);
  const selectedRoom = catalogue.spaces.find(({ venue, id }) => venue === selectedVenue?.slug && id === search.room);
  const layout = layouts.find((value) => value === search.layout);
  const attendees = typeof search.attendees === "string" && /^\d{1,5}$/.test(search.attendees)
    ? Number(search.attendees)
    : 0;
  const preference = selectedVenue && (selectedRoom
    ? `${selectedRoom.name} at ${selectedVenue.name}`
    : selectedVenue.name);

  return (
    <PageShell overHero>
      <PageHero
        title="Conferences and events in Kigali"
        lede="The venue, the rooms, the transfers and the evening out, planned by one team in Kigali."
        image="/media/photos/kigali-convention-centre-night.jpeg"
        crumbs={[{ label: "Events and business" }]}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="#request" variant="accent" size="lg">Ask for a proposal</Button>
          <Button href="/venues" variant="outline" size="lg" className="border-white/60 text-white hover:border-white hover:bg-white hover:text-forest-950">Compare venues</Button>
        </div>
      </PageHero>
      <Answers
        title="What we arrange"
        image="/media/photos/kigali-serena-auditorium.jpg"
        imageAlt="The auditorium at the Kigali Serena Hotel"
        items={[
          { title: "Conferences and meetings", body: "A venue that fits your programme, with breakout rooms, catering and beds for people who travel in." },
          { title: "Retreats", body: "Meeting space, meals and nights away, with time to see some of Rwanda." },
          { title: "Delegations", body: "Flights, rooms held together, airport arrivals and cars timed to your schedule." },
        ]}
      >
        <p className="mt-8 leading-relaxed text-[var(--ink-muted)]">
          Something else? <Link href="/weddings" className="underline underline-offset-4">Plan a wedding</Link>
          {publications.GROUP !== "HIDDEN" ? (
            <>
              {" "}or <Link href="/corporate" className="underline underline-offset-4">arrange company travel</Link>
            </>
          ) : null}
          .
        </p>
      </Answers>
      <MeetingDirectory search={search} catalogue={catalogue} />
      <Container wide id="request" className="grid scroll-mt-28 gap-10 pb-16 lg:grid-cols-2">
        <div>
          <SectionHead title="Tell us what you’re planning" />
          <p className="mt-4">
            Your dates, how many people and what the day needs. We check with the venues and suppliers, then send a written
            proposal with what is included and what it costs.
          </p>
          {preference && (
            <div className="mt-5">
              <p>Venue to check <strong>{preference}</strong></p>
              <Link href="/events-business#request" className="underline underline-offset-4">
                Start a general event request
              </Link>
            </div>
          )}
        </div>
        <ServiceEnquiryForm
          key={`${selectedVenue?.slug ?? "general"}-${selectedRoom?.id ?? ""}-${layout ?? ""}-${attendees}`}
          journey="BUSINESS_EVENT"
          submissionKey={randomUUID()}
          context={preference ? `Preferred meeting space: ${preference}${selectedRoom && layout ? ` (${layout} layout)` : ""}` : undefined}
          initial={selectedVenue ? {
            location: "Kigali",
            eventType: "Meeting or conference",
            ...(attendees > 0 && attendees <= 10000 ? { partySize: String(attendees) } : {}),
          } : undefined}
        />
      </Container>
    </PageShell>
  );
}
