/**
 * Guides (brief §9.6): the best answer on the web to one question, every
 * number from the facts registry with its source and the day it was read.
 *
 * A guide is index,follow only while every fact it needs can be published:
 * an expired critical fact withholds the figure and noindexes the guide.
 */
import { fact, type Fact } from "@/lib/facts";

export type Guide = {
  slug: string;
  title: string;
  /** Shown before the title in the preview image. */
  kicker: string;
  description: string;
  /** Facts the guide states, in the order of its table. */
  factKeys: string[];
  /** At least two pages where the reader can book (brief §6.5). */
  bookable: { href: string; label: string }[];
  /** First published on the site, YYYY-MM-DD. */
  published: string;
};

export const GUIDES: Guide[] = [
  {
    slug: "rwanda-gorilla-permit-price",
    title: "Rwanda gorilla permit price",
    kicker: "Rwanda permits tracker",
    description:
      "What a gorilla trekking permit in Volcanoes National Park costs, by residency, with the official source for each rate and the day we last checked it.",
    factKeys: ["gorilla-permit-standard", "gorilla-permit-promo-rwandan-eac", "gorilla-permit-promo-african"],
    bookable: [
      { href: "/experiences", label: "Gorilla trips planned by our Kigali desk" },
      { href: "/tembera-iwacu", label: "Tembera i Wacu: all-inclusive trips for residents" },
      { href: "/flights", label: "Flights to Kigali" },
    ],
    published: "2026-12-06",
  },
  {
    slug: "rwanda-visa-on-arrival",
    title: "Rwanda visa on arrival: fees and who pays nothing",
    kicker: "Before you fly",
    description:
      "Rwanda gives every nationality a visa on arrival. What it costs, who pays nothing, and how long you can stay, from the Government of Rwanda's own pages.",
    factKeys: ["visa-on-arrival-single", "visa-multiple-entry", "visa-waiver-au-commonwealth-francophonie", "visa-waiver-eac"],
    bookable: [
      { href: "/flights", label: "Flights from Kigali, priced in francs" },
      { href: "/transfers", label: "Kigali airport pickup" },
      { href: "/experiences", label: "Trips across Rwanda" },
    ],
    published: "2026-12-06",
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((guide) => guide.slug === slug);

export type ResolvedGuide = { guide: Guide; facts: Fact[]; missing: string[]; index: boolean; lastVerified: string | null };

/** A guide with the facts it may state now. */
export function resolveGuide(guide: Guide, now: Date): ResolvedGuide {
  const facts: Fact[] = [];
  const missing: string[] = [];
  for (const key of guide.factKeys) {
    const found = fact(key, now);
    if (found) facts.push(found);
    else missing.push(key);
  }
  const lastVerified = facts.map((f) => f.verifiedAt).sort().at(-1) ?? null;
  return { guide, facts, missing, index: missing.length === 0 && guide.bookable.length >= 2, lastVerified };
}
