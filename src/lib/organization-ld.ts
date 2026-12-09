import type { SiteInfo } from "@/lib/site-config";
import { ogImagePath } from "@/lib/seo";
import { company, site as siteMeta } from "@/lib/site";

/**
 * Who we are, for search and answer engines (brief §10, §11.6): the same
 * name, phone, email and address as everywhere else, from Admin → Settings.
 * The licence number appears only once it is set there.
 */
/**
 * What the desk sells, each with its page: the offer catalogue in the
 * Organization markup and the service list in /llms.txt.
 */
export const SERVICES = [
  { name: "Trips across Rwanda", path: "/experiences", about: "Gorilla trekking, Akagera safaris, Nyungwe, Lake Kivu and Kigali, planned around the traveller's dates." },
  { name: "Tours and safaris", path: "/tours", about: "Ready-made itineraries with day-by-day plans, inclusions and residency rates." },
  { name: "Tembera i Wacu", path: "/tembera-iwacu", about: "All-inclusive trips across Rwanda for people who live in Rwanda and East Africa, priced in RWF." },
  { name: "Flights from Kigali", path: "/flights", about: "Air tickets from Kigali International Airport (KGL) on many airlines, priced in Rwandan francs." },
  { name: "Kigali airport transfers", path: "/transfers", about: "Pickups and drop-offs between Kigali International Airport and the city." },
  { name: "Conferences and events in Kigali", path: "/events-business", about: "Venue sourcing, retreats and delegation travel, with a directory of Kigali venue capacities." },
  { name: "Weddings and events", path: "/weddings", about: "Wedding venues and event planning in Rwanda." },
  { name: "School and group trips", path: "/groups", about: "School trips, teams and associations travelling together in Rwanda." },
] as const;

export function organizationJsonLd(site: SiteInfo) {
  const id = `${siteMeta.url}/#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TravelAgency",
        "@id": id,
        name: site.name,
        legalName: site.legalName !== site.name ? site.legalName : company.registeredName,
        description: site.description,
        url: siteMeta.url,
        logo: `${siteMeta.url}/icon.png`,
        image: new URL(ogImagePath(site.name), siteMeta.url).toString(),
        ...(site.contact.email ? { email: site.contact.email } : {}),
        ...(site.contact.phone ? { telephone: site.contact.phone } : {}),
        address: {
          "@type": "PostalAddress",
          ...(site.contact.address && !/^kigali,?\s*rwanda$/i.test(site.contact.address.trim())
            ? { streetAddress: site.contact.address }
            : {}),
          addressLocality: "Kigali",
          addressCountry: "RW",
        },
        areaServed: { "@type": "Country", name: "Rwanda" },
        currenciesAccepted: "RWF",
        foundingDate: company.registeredOn,
        taxID: company.companyCode,
        identifier: [
          { "@type": "PropertyValue", propertyID: "RDB company code", value: company.companyCode },
          ...(site.trust.licence
            ? [{ "@type": "PropertyValue", propertyID: "RDB Tourism Operating Licence", value: site.trust.licence }]
            : []),
        ],
        ...(site.socials.length ? { sameAs: site.socials.map((link) => link.url) } : {}),
        slogan: "One desk, written prices, real people on WhatsApp.",
        knowsAbout: ["Travel in Rwanda", "Gorilla trekking", "Volcanoes National Park", "Akagera National Park", "Nyungwe Forest", "Lake Kivu", "Flights from Kigali", "Events in Kigali"],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Thrill Rwanda services",
          itemListElement: SERVICES.map((service) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: service.name,
              description: service.about,
              url: new URL(service.path, siteMeta.url).toString(),
              areaServed: { "@type": "Country", name: "Rwanda" },
            },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteMeta.url}/#website`,
        name: site.name,
        url: siteMeta.url,
        inLanguage: "en-RW",
        publisher: { "@id": id },
      },
    ],
  };
}
