import { getPublications } from "@/lib/publication";
import { serviceFor } from "@/lib/launch-rules";
import { ABOUT_CONTEXT, ABOUT_SERVICE, JOURNEY_SERVICE, isAboutKey, isJourneyKey, journeyForm, type AboutKey } from "@/lib/journey-requests";
import { PARK_NAMES } from "@/lib/national-parks";
import { artSubject } from "@/lib/art";
import { getArtPiece } from "@/lib/art-store";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { FormPage, PageShell } from "@/components/layout/page-shell";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { withSharing } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata: Metadata = withSharing({
  title: "Plan a trip to Rwanda",
  description:
    "Tell our Kigali desk your dates, group and interests. We check with suppliers and reply with a written quote for trips, stays, transport and groups.",
  alternates: { canonical: "/enquire" },
}, "film");
/** The photograph follows what the visitor came to ask about. */
const photographs: Record<string, { image: string; imagePosition?: string }> = {
  GENERAL: { image: "/media/photos/rwanda-sunrise.jpg" },
  TRIP: { image: "/media/photos/gorilla-bamboo.jpg" },
  STAY: { image: "/media/photos/lake-kivu-islands-wide.jpg" },
  TRANSPORT: { image: "/media/photos/nyungwe-road.jpg" },
  GROUP: { image: "/media/photos/nyungwe-canopy-friends.jpg" },
  EVENT: { image: "/media/photos/kigali-convention-centre.jpg" },
};

/** The page's heading says what the visitor came to ask for. */
const titles: Record<string, string> = {
  GENERAL: "What can we plan for you?",
  TRIP: "Plan a trip in Rwanda",
  STAY: "Find a place to stay",
  TRANSPORT: "Arrange a car or a pickup",
  GROUP: "Plan a group trip",
  EVENT: "Plan a wedding or an event",
};
const aboutTitles: Record<AboutKey, string> = {
  art: "Ask about a piece",
  car: "Request a car",
  company: "Set up company travel",
};

const LEDE = "Tell us the outline. We check it with the people who run each part and reply with a written quote. This is a request, not a booking.";
const ART_LEDE = "Ask what you like. We reply in writing with whether it is available, the price and how it reaches you. This is a question, not a purchase.";

const one = (value: string | string[] | undefined, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // `?journey=HONEYMOON` opens the tailored form; flights have their own page.
  const journey =
    isJourneyKey(params.journey) && params.journey !== "FLIGHT"
      ? params.journey
      : "";
  // `?about=art&piece=…` and `?about=car` ask only what that needs.
  const about = !journey && isAboutKey(params.about) ? params.about : undefined;
  const service = journey
    ? JOURNEY_SERVICE[journey]
    : about
      ? ABOUT_SERVICE[about]
      : (["TRIP", "STAY", "TRANSPORT", "GROUP", "EVENT"].find(
          (s) => s === params.service,
        ) ?? "GENERAL");
  const selected = serviceFor(service);
  if (selected && (await getPublications())[selected] === "HIDDEN") notFound();
  const piece = about === "art" ? await getArtPiece(one(params.piece, 200)).catch(() => null) : null;
  const subject = piece ? artSubject(piece) : one(params.subject, 1000);
  // `?place=` comes from a park page, so the destination is already answered.
  const place = service === "TRIP" ? one(params.place, 200) : "";
  // Only a park we know is put in the heading; anything else stays in the field, where it can be edited.
  const park = Object.values(PARK_NAMES).includes(place);
  const title = about ? aboutTitles[about] : journey ? journeyForm(journey).title : park ? `Plan a trip to ${place}` : titles[service];
  return (
    <PageShell>
      <FormPage
        title={title}
        lede={about === "art" ? ART_LEDE : LEDE}
        crumbs={[{ label: title }]}
        {...(about === "art" ? { image: "/media/photos/craft-market.jpg" } : photographs[service])}
      >
        <ServiceEnquiryForm
          submissionKey={randomUUID()}
          initialService={service}
          journey={journey}
          about={about}
          fromPage
          heading={about === "art" ? "Your question" : "Your request"}
          context={subject || (about ? ABOUT_CONTEXT[about] : "")}
          initial={{
            ...(place ? { location: place } : {}),
            ...(piece ? { message: piece.status === "SOLD" ? "Can you find one like it, and what would it cost with delivery?" : "Is this piece available, and what would it cost with delivery?" } : {}),
          }}
        />
      </FormPage>
    </PageShell>
  );
}
