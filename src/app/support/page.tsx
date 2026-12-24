import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSite } from "@/lib/settings";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { Answers } from "@/components/journey/sections";
import { Button } from "@/components/ui/button";
import { withSharing } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata: Metadata = withSharing({
  title: "Travel support & changes",
  description:
    "Contact the travel desk about an existing arrangement, changes, supplier issues or refund queries.",
  alternates: { canonical: "/support" },
}, "film");
export default async function Page() {
  const [site, policy] = await Promise.all([
    getSite(),
    db.operationsPolicy.findUnique({ where: { id: 1 } }),
  ]);
  const hours = policy?.supportHours ?? site.contact.hours;
  return (
    <PageShell>
      <PageHero
        title="Help with a trip or ticket"
        lede="Have your booking or request reference ready and tell us what has changed. Please do not send passport or card details in a message."
        crumbs={[{ label: "Support" }]}
      >
        <div className="mt-10 flex flex-wrap gap-3">
          <Button href={site.contact.whatsapp} variant="accent" size="lg">WhatsApp the desk</Button>
          <Button href={site.contact.phoneHref} variant="outline" size="lg">Call {site.contact.phone}</Button>
          <Button href={`mailto:${site.contact.email}`} variant="outline" size="lg">{site.contact.email}</Button>
        </div>
      </PageHero>
      <Answers
        title="What to expect"
        items={[
          ...(hours ? [{ title: "When we answer", body: hours }] : []),
          {
            title: "Changing your plans",
            body: "Tell us the new dates or names. We ask the airline, hotel or operator, and send you any extra cost before anything is changed.",
          },
          {
            title: "Cancelling",
            body: (
              <>
                What you get back depends on the terms in the quote you accepted. We tell you the amount before you decide. The
                general rules are in our{" "}
                <Link className="underline underline-offset-4" href="/legal/cancellation">cancellation policy</Link>.
              </>
            ),
          },
          {
            title: "Something has gone wrong",
            body: policy?.escalation ?? "Call or WhatsApp first if you are travelling now or leave soon, and say so in your first line.",
          },
          {
            title: "In an emergency",
            body:
              policy?.emergencyNotice ??
              "We are not an emergency service. If someone is in danger or needs a doctor, call the local emergency services and your insurer first, then us.",
          },
        ]}
      />
    </PageShell>
  );
}
