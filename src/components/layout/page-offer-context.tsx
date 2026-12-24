"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useSite } from "@/components/layout/site-context";
import { pageOffer, type PageOffer } from "@/lib/page-offer";

const Override = React.createContext<Partial<PageOffer> | undefined>(undefined);

/** Set by PageShell when the page knows more than its address says, e.g. that a park has no trips yet. */
export function PageOfferProvider({ value, children }: { value?: Partial<PageOffer>; children: React.ReactNode }) {
  return <Override.Provider value={value}>{children}</Override.Provider>;
}

/** What this page sells: one label, one link, used by every button on it (src/lib/page-offer.ts). */
export function usePageOffer(): PageOffer {
  const pathname = usePathname();
  const { publications, flightsOnline } = useSite();
  const override = React.useContext(Override);
  return { ...pageOffer(pathname, { publications, flightsOnline }), ...override };
}

/** The first message on WhatsApp, already saying what the visitor is looking at. */
export function whatsappText(siteName: string, ask: string) {
  return `Hi ${siteName}, I'd like to ask about ${ask}.`;
}
