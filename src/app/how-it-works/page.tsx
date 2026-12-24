import { getPublications } from "@/lib/publication";
import { flightsSoldOnline } from "@/lib/flight-shop";
import { offer } from "@/lib/offer";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { Half } from "@/components/journey/sections";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { withSharing } from "@/lib/seo";
export const metadata: Metadata = withSharing({
  title: "How it works: from request to confirmed trip",
  description:
    "How it works with our Kigali travel desk: your request, a written quotation, payment verification, supplier confirmation and support while you travel.",
  alternates: { canonical: "/how-it-works" },
}, "film");
const steps = [
  ["Tell us what you want", "The place or route, your dates, who is coming and what matters to you. You get a reference straight away. Asking does not hold a seat, a room or a permit."],
  ["Get a written quote", "We check with the airlines, lodges and operators, then send you the price, what it includes, what it does not, and how long it holds."],
  ["Say yes, or change it", "Ask anything, change anything. If something changes we send a new quote. Check your passport and visa for your route before you accept."],
  ["Pay", "Follow the payment instructions in your quote. We confirm once the money has arrived, and only then book each part."],
  ["Get your confirmations", "Tickets, permits and bookings come to you with their references. Check the names and dates as soon as they arrive."],
  ["Travel, with us on the phone", "Message the desk with your reference if anything needs to change, before you leave or on the road."],
] as const;

export default async function Page() {
  const [publications, flightsOnline] = await Promise.all([getPublications(), flightsSoldOnline()]);
  const { flight: flights, flightAction } = offer(publications, { flightsOnline });
  return (
    <PageShell>
      <PageHero
        title="How a request becomes a trip"
        lede="You tell us what you want, we check it and put the price in writing, and nothing is charged until you say yes."
        crumbs={[{ label: "How it works" }]}
      />
      <Container wide className="py-16 sm:py-24">
        <ol>
          {steps.map(([title, body], i) => (
            <li
              key={title}
              className="grid gap-x-10 gap-y-3 border-t border-[var(--line-strong)] py-8 last:border-b sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)_minmax(0,5fr)] lg:items-baseline"
            >
              <span aria-hidden className="tnum font-display text-5xl font-light leading-none text-forest-700 lg:text-7xl">{i + 1}</span>
              <h2 className="font-display text-[clamp(1.75rem,1.3rem+1.4vw,2.75rem)] font-light leading-[1.05] tracking-[-0.025em]">{title}</h2>
              <p className="max-w-xl text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{body}</p>
            </li>
          ))}
        </ol>
      </Container>
      <Half title="Ready when you are" image="/media/photos/nyungwe-road.jpg" imageAlt="The road through Nyungwe forest">
        <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
          Dates can be rough and plans half made. That is enough to start.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/enquire" variant="accent">Plan a trip</Button>
          {flights ? <Button href="/flights" variant="outline">{flightAction}</Button> : null}
        </div>
        <p className="mt-8 text-sm text-[var(--ink-muted)]">
          Already travelling with us? <Link href="/support" className="underline underline-offset-4">Get support</Link> or read the{" "}
          <Link href="/legal/cancellation" className="underline underline-offset-4">cancellation terms</Link>.
        </p>
      </Half>
    </PageShell>
  );
}
