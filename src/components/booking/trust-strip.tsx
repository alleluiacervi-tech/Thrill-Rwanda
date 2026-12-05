"use client";

import { BadgeCheck, Building2, MessageCircle, Plane } from "lucide-react";
import { useSite } from "@/components/layout/site-context";
import { cn } from "@/lib/utils";

/**
 * Who the client is paying, beside the price: the licence and ticketing
 * accreditation the admin has entered (Admin > Settings > Trust), the office,
 * and a person on WhatsApp. Lines without a value are left out, so nothing is
 * claimed that has not been filled in.
 */
export function TrustStrip({ flights = false, className }: { flights?: boolean; className?: string }) {
  const site = useSite();
  const lines = [
    site.trust.licence ? { icon: BadgeCheck, text: `Licensed tour operator · ${site.trust.licence}` } : null,
    flights && site.trust.ticketing ? { icon: Plane, text: `Air tickets issued through ${site.trust.ticketing}` } : null,
    { icon: Building2, text: `${site.legalName}, ${site.contact.address}` },
    site.contact.whatsappNumber ? { icon: MessageCircle, text: `A person answers on WhatsApp: ${site.contact.whatsappNumber}` } : null,
  ].filter((line): line is { icon: typeof BadgeCheck; text: string } => line !== null);
  return (
    <ul className={cn("space-y-2 text-xs leading-relaxed text-[var(--ink-muted)]", className)}>
      {lines.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-start gap-2">
          <Icon className="mt-px size-3.5 shrink-0 text-forest-700" aria-hidden />
          {text}
        </li>
      ))}
    </ul>
  );
}
