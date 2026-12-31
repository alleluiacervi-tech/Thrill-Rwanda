import { TEMBERA, collections, essentials, journeyImages } from "@/lib/journeys";
import { LIBRARY_PATH } from "@/lib/library";
import { destinationCards, DESTINATIONS_PATH } from "@/lib/places";

/**
 * What the header's menus list. Built on the server and handed to the header
 * as short strings: the pages behind these links carry far more copy, and none
 * of it belongs in the script every visitor downloads.
 */
export type MenuLink = { label: string; line?: string; href: string; image?: string; position?: string };
/** Our own product, set apart from the list: its name, what it means and one line. */
export type MenuFeature = { name: string; meaning: string; line: string; cta: string; href: string; image: string };
export type Menu = { id: string; title: string; all: MenuLink; links: MenuLink[]; aside: { title: string; links: MenuLink[] }; feature?: MenuFeature };
export type HeaderMenus = Record<"/experiences" | "/destinations", Menu>;

export const headerMenus: HeaderMenus = {
  "/experiences": {
    id: "tours",
    title: "Ways to travel",
    all: { label: "All tours & experiences", href: "/experiences" },
    links: [
      { label: "Tours & safaris", line: "Gorillas, chimpanzees and the Big Five", href: "/tours", image: journeyImages.safari },
      ...collections.map((c) => ({ label: c.name, line: c.blurb, href: `/experiences/${c.slug}`, image: c.image, position: c.imagePosition })),
    ],
    feature: {
      name: TEMBERA.name,
      meaning: TEMBERA.meaning,
      line: "Our own group trips for people who live here: 3, 5 or 10 days at one fixed price.",
      cta: "See the three trips",
      href: TEMBERA.href,
      image: journeyImages.tembera,
    },
    aside: {
      title: "Travel essentials",
      links: [
        ...essentials.map((e) => ({ label: e.label, href: e.href })),
        { label: "Weddings", href: "/weddings" },
        { label: "Photos & films", href: LIBRARY_PATH },
        { label: "Art Gallery", href: "/art-gallery" },
      ],
    },
  },
  "/destinations": {
    id: "places",
    title: "Where to go",
    all: { label: "All destinations", href: DESTINATIONS_PATH },
    links: destinationCards.map((d) => ({ label: d.name, line: d.region, href: d.href, image: d.image, position: d.position })),
    aside: {
      title: "Before you choose",
      links: [
        { label: "How many days in Rwanda", href: "/guides/how-many-days-in-rwanda" },
        { label: "Best time to visit", href: "/guides/best-time-to-visit-rwanda" },
        { label: "National parks compared", href: "/national-parks" },
        { label: "All travel guides", href: "/guides" },
      ],
    },
  },
};
