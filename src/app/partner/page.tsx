import type { Metadata } from "next";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Answers, Half } from "@/components/journey/sections";
import { Button } from "@/components/ui/button";
import { withSharing } from "@/lib/seo";
export const metadata: Metadata = withSharing({
  title: "Work with the travel desk",
  description:
    "Apply to discuss travel services, supplier requirements and commercial arrangements with Thrill Rwanda.",
  alternates: { canonical: "/partner" },
});
export default function Page() {
  return (
    <PageShell>
      <Half as="h1" title="Work with us" image="/media/photos/film-game-drive.jpg" imageAlt="A guide's vehicle on a game drive in Akagera">
        <Breadcrumbs items={[{ label: "Suppliers" }]} className="order-first mb-8" />
        <p className="mt-6 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
          Do you run a lodge, a vehicle, a trip or a workshop in Rwanda? Tell us what you offer and we will talk about sending
          travellers your way.
        </p>
        <Button href="/contact?subject=Provider%20application" variant="accent" size="lg" className="mt-8 self-start">Tell us about your business</Button>
      </Half>
      <Answers
        title="How it works"
        items={[
          { title: "You apply", body: "Your business, what you offer and where. It takes a few minutes." },
          { title: "We look at it together", body: "We check your papers, your prices and how you look after guests. Applying is not yet an agreement, and it does not promise bookings." },
          { title: "We agree in writing", body: "Rates, availability, cancellations and who helps the guest. We use your name and photos only with your permission." },
        ]}
      />
    </PageShell>
  );
}
