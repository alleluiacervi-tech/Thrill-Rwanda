"use client";

import { MessageCircle } from "lucide-react";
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

/** The light band above the footer: a welcome, one sentence about this page's product, and its button again. */
export function ClosingBand() {
  const offer = usePageOffer();
  const site = useSite();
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
          {site.contact.whatsapp ? (
            <Button
              href={offer.ask ? `${site.contact.whatsapp}?text=${encodeURIComponent(whatsappText(site.name, offer.ask))}` : site.contact.whatsapp}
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
