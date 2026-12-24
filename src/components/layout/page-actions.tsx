"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { usePageOffer, whatsappText } from "@/components/layout/page-offer-context";
import { useSite } from "@/components/layout/site-context";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/** The page's button and its second choice, for a hero or the end of a section. */
export function PageActions({ onDark = false, second = true, className }: { onDark?: boolean; second?: boolean; className?: string }) {
  const offer = usePageOffer();
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <Button href={offer.href} variant="accent" size="lg" data-service={offer.service ?? "OTHER"} data-placement="SERVICE_REQUEST">
        {offer.label}
      </Button>
      {second && offer.second ? (
        <Button
          href={offer.second.href}
          variant="outline"
          size="lg"
          data-service={offer.second.service}
          data-placement="SERVICE_REQUEST"
          className={onDark ? "border-white/60 text-white hover:border-white hover:bg-white hover:text-forest-950" : undefined}
        >
          {offer.second.label}
        </Button>
      ) : null}
    </div>
  );
}

/**
 * The band above the footer: a welcome, one sentence about this page's product,
 * and its button again. The homepage ends on its own invitation instead.
 */
export function ClosingBand() {
  const offer = usePageOffer();
  const site = useSite();
  const whatsapp = site.contact.whatsapp && offer.ask ? `${site.contact.whatsapp}?text=${encodeURIComponent(whatsappText(site.name, offer.ask))}` : site.contact.whatsapp;
  if (usePathname() === "/") {
    // Trips lead. While they are off the site, the band offers what the page offers.
    const plan = offer.service === "TRIP" ? { href: "/enquire", label: "Plan your journey", service: "TRIP" } : offer;
    return (
      <div className="bg-forest-800">
        <Container wide className="grid gap-10 py-24 sm:py-32 lg:grid-cols-[1.6fr_1fr] lg:items-end">
          <p className="max-w-[14ch] font-display text-[clamp(3rem,1.6rem+5.4vw,6.5rem)] leading-[0.98] text-bone-50">Your Rwanda journey starts here.</p>
          <div className="lg:justify-self-end">
            <p className="max-w-sm text-[1.0625rem] leading-relaxed text-forest-100">Tell us your dates and who is coming. We answer with a plan and a price in writing.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={plan.href} variant="accent" size="lg" data-service={plan.service ?? "OTHER"} data-placement="CLOSING">{plan.label}</Button>
              {whatsapp ? (
                <Button
                  href={whatsapp}
                  variant="outline"
                  size="lg"
                  data-service={offer.service ?? "OTHER"}
                  data-placement="WHATSAPP"
                  className="border-white/60 text-white hover:border-white hover:bg-white hover:text-forest-950"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  WhatsApp us
                </Button>
              ) : null}
            </div>
          </div>
        </Container>
      </div>
    );
  }
  return (
    <div className="relative border-t border-bone-300 bg-bone-50 text-bone-800">
      <Container wide className="relative grid gap-6 py-10 sm:py-12 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-16">
        <div>
          <p className="display-italic font-display text-2xl text-lake-700 sm:text-3xl" lang="rw">
            Murakaza neza.
          </p>
          <p className="mt-2 max-w-2xl font-display text-2xl leading-tight text-forest-950 sm:text-[1.75rem]">{offer.line}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:justify-end">
          <Button href={offer.href} variant="accent" size="lg" data-service={offer.service ?? "OTHER"} data-placement="CLOSING">
            {offer.label}
          </Button>
          {whatsapp ? (
            <Button
              href={whatsapp}
              variant="outline"
              size="lg"
              data-service={offer.service ?? "OTHER"}
              data-placement="WHATSAPP"
              className="border-forest-800/30 text-forest-900 hover:border-forest-800 hover:bg-forest-800 hover:text-white"
            >
              <MessageCircle className="size-4" aria-hidden />
              WhatsApp us
            </Button>
          ) : null}
        </div>
      </Container>
    </div>
  );
}
