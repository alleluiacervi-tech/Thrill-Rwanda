import type { Metadata } from "next";
import { FormPage, PageShell } from "@/components/layout/page-shell";
import { CorporateRateForm } from "@/components/booking/corporate-rate-form";
import { Answers } from "@/components/journey/sections";
import { requirePublicService } from "@/lib/publication";
import { withSharing } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata: Metadata = withSharing({
  title: "Corporate & group travel",
  description:
    "Request a checked proposal for team travel, conferences, retreats and events in Rwanda.",
  alternates: { canonical: "/corporate" },
}, "film");
export default async function CorporatePage() {
  await requirePublicService("GROUP");
  return (
    <PageShell>
      <FormPage
        title="Travel for teams and companies"
        lede="Visiting teams, staff trips, retreats and delegations. Send one brief and get one written proposal."
        crumbs={[{ label: "Groups & Schools", href: "/groups" }, { label: "Companies" }]}
        image="/media/photos/rwandair-business-class.jpg"
      >
        <div id="request" className="scroll-mt-28">
          <CorporateRateForm />
        </div>
      </FormPage>
      <Answers
        tone="mist"
        title="What the proposal covers"
        items={[
          { title: "Getting there and around", body: "Flights, airport pickups and vehicles with drivers, timed to your programme." },
          { title: "Rooms and meeting space", body: "Hotel rooms held together, and a meeting room sized to your group and layout." },
          { title: "Time out of the office", body: "A day in Kigali, a morning in Akagera or two nights by Lake Kivu, planned around the work." },
          { title: "Price and payment", body: "The total, our fee and the payment schedule, in writing. Monthly billing and credit are agreed separately." },
        ]}
      />
    </PageShell>
  );
}
