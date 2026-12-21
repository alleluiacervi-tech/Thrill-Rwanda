import { getPublications } from "@/lib/publication";
import { flightsSoldOnline } from "@/lib/flight-shop";
import { offer } from "@/lib/offer";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { withSharing } from "@/lib/seo";
export const metadata: Metadata = withSharing({
  title: "How it works: from request to confirmed trip",
  description:
    "How it works with our Kigali travel desk: your request, a written quotation, payment verification, supplier confirmation and support while you travel.",
  alternates: { canonical: "/how-it-works" },
}, "film");
export default async function Page() {
  const [publications, flightsOnline] = await Promise.all([getPublications(), flightsSoldOnline()]);
  const { flight: flights, flightAction } = offer(publications, { flightsOnline });
  return (
    <PageShell>
      <PageHero
        eyebrow="Plan with clarity"
        title="From your first request to your confirmed plans"
        crumbs={[{ label: "How it works" }]}
      />
      <Container className="max-w-3xl space-y-9 py-16">
        {[
          [
            "Send your request",
            "Share the route or service, dates, group size and preferences. You receive a saved enquiry reference; a request does not hold a fare, room or vehicle.",
          ],
          [
            "Review the written quotation",
            "We check options and provide the scope, supplier charges, service fee, currency, validity, deadlines and change/cancellation conditions. Ask about anything unclear before accepting.",
          ],
          [
            "Confirm your acceptance",
            "The team records acceptance of the exact quote version. A revised quote needs its own acceptance. Travel document, visa and entry requirements must be checked for your itinerary.",
          ],
          [
            "Arrange approved payment",
            "Use the approved instructions supplied for your case. A screenshot is not proof of cleared funds; finance reconciles actual receipt before releasing supplier processing at the agreed funding threshold.",
          ],
          [
            "Receive supplier confirmation",
            "Operations checks supplier references before marking the arrangement confirmed. Flights are issued through the authorized ticketing partner. Check names, dates and all supplied documents promptly.",
          ],
          [
            "Get support",
            "Contact the desk with your enquiry or booking reference for changes, service issues or cancellation. Refund approval and actual payout are tracked separately; timing and eligibility depend on the agreed terms.",
          ],
        ].map(([t, b], i) => (
          <section key={t}>
            <h2 className="text-2xl">
              {i + 1}. {t}
            </h2>
            <p className="mt-3">{b}</p>
          </section>
        ))}
        <p>
          <Link href={flights ? "/flights" : "/enquire"} className="underline">
            {flights ? flightAction : "Plan your journey"}
          </Link>{" "}
          ·{" "}
          <Link href="/support" className="underline">
            Contact support
          </Link>{" "}
          ·{" "}
          <Link href="/legal/cancellation" className="underline">
            Cancellation terms
          </Link>
        </p>
      </Container>
    </PageShell>
  );
}
