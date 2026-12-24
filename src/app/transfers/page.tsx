import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { FormPage, PageShell } from "@/components/layout/page-shell";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { TransferForm } from "@/components/booking/transfer-form";
import { Answers } from "@/components/journey/sections";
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
      <FormPage
        title="Someone waiting when you land"
        lede="Pickups at Kigali International Airport and drives across Rwanda. Tell us your flight or route and we send the vehicle, the meeting point and the full price."
        crumbs={[{ label: "Airport transfers" }]}
        image="/media/photos/rwandair-economy-cabin.jpg"
      >
        <div id="request" className="scroll-mt-28">
        {mode === "DIRECT" ? (
          <TransferForm zones={await listActiveZones()} submissionKey={randomUUID()} />
        ) : (
          <ServiceEnquiryForm submissionKey={randomUUID()} transportOnly airportEstimates={airportEstimates} />
        )}
        </div>
      </FormPage>
      <Answers
        tone="mist"
        title="Good to know"
        items={[
          { title: "If your flight is late", body: "Give us the flight number and tell us as soon as you know. The waiting terms are written in your quote." },
          { title: "Bags and child seats", body: "Tell us how many bags you have and the ages of any children, so the right car comes." },
          { title: "Further than Kigali", body: "We also arrange drives to Musanze, Akagera, Nyungwe and Lake Kivu, one way or for the whole trip." },
          {
            title: "Already arranged?",
            body: (
              <>
                To change a pickup, <Link href="/support" className="underline underline-offset-4">contact the desk</Link> with your reference.
              </>
            ),
          },
        ]}
      />
    </PageShell>
  );
}
