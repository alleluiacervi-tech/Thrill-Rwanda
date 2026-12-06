import type { SiteInfo } from "@/lib/site-config";
import { ogImagePath } from "@/lib/seo";
import { company, site as siteMeta } from "@/lib/site";

/**
 * Who we are, for search and answer engines (brief §10, §11.6): the same
 * name, phone, email and address as everywhere else, from Admin → Settings.
 * The licence number appears only once it is set there.
 */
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
