import { getPublications } from "@/lib/publication";
import { serviceFor } from "@/lib/launch-rules";
import { JOURNEY_SERVICE, isJourneyKey } from "@/lib/journey-requests";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { withSharing } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata: Metadata = withSharing({
  title: "Plan a trip to Rwanda",
  description:
    "Tell our Kigali desk your dates, group and interests. We check with suppliers and reply with a written quote for trips, stays, transport and groups.",
  alternates: { canonical: "/enquire" },
}, "film");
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
  const service = journey
    ? JOURNEY_SERVICE[journey]
    : (["TRIP", "STAY", "TRANSPORT", "GROUP", "EVENT"].find(
        (s) => s === params.service,
      ) ?? "GENERAL");
  const selected = serviceFor(service);
  if (selected && (await getPublications())[selected] === "HIDDEN") notFound();
  return (
    <PageShell>
      <PageHero
        eyebrow="Travel enquiries"
        title="What can we plan for you?"
        lede="Share your plans and preferences. This request does not confirm availability or create a booking."
        crumbs={[{ label: "Plan a trip" }]}
      />
      <Container className="max-w-3xl py-12">
        <ServiceEnquiryForm
          submissionKey={randomUUID()}
          initialService={service}
          journey={journey}
          context={
            typeof params.subject === "string"
              ? params.subject.slice(0, 1000)
              : ""
          }
        />
      </Container>
    </PageShell>
  );
}
