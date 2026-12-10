import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { TransferForm } from "@/components/booking/transfer-form";
import { Container } from "@/components/ui/primitives";
import { activeAirportRates, airportMapConfig } from "@/lib/airport-transfer-maps";
import { requirePublicService } from "@/lib/publication";
import { listActiveZones } from "@/lib/transfers";
import { withSharing } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata: Metadata = withSharing({
  title: "Kigali airport transfers and pickups",
  description:
    "Pickups at Kigali International Airport (KGL) and drives across Rwanda. Send your flight or route for a written quote: vehicle, pickup details and price.",
  alternates: { canonical: "/transfers" },
}, "film");
export default async function Page() {
  const mode = await requirePublicService("TRANSPORT");
  const airportEstimates = mode === "ENQUIRY" && !!airportMapConfig() && !!(await activeAirportRates().catch(() => null));
  return (
    <PageShell>
      <PageHero
        eyebrow="Transport & transfers"
        title="A considered start to your journey"
        lede="Share your arrival, pickup and destination details. We confirm the vehicle, meeting point, luggage allowance, waiting terms and full price in your written quote."
        crumbs={[{ label: "Transfers" }]}
      />
      <Container className="max-w-3xl py-14">
        {mode === "DIRECT" ? (
          <TransferForm zones={await listActiveZones()} submissionKey={randomUUID()} />
        ) : (
          <ServiceEnquiryForm
            submissionKey={randomUUID()}
            transportOnly
            airportEstimates={airportEstimates}
          />
        )}
        <p className="mt-8">
          Sending an enquiry does not reserve a driver. For a delay, change or
          existing arrangement, contact support with your reference.
        </p>
      </Container>
    </PageShell>
  );
}
