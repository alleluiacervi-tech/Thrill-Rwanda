import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd } from "@/components/seo/json-ld";
import { reelJsonLd, reels } from "./media";
import { organizationJsonLd } from "./organization-ld";
import { buildSite } from "./site-config";

/**
 * The structured data every template emits (search brief §10), checked for
 * the fields Google requires and for claims the page cannot back up.
 */

describe("structured data", () => {
  it("describes the business from Admin → Settings, the licence only once set", () => {
    const plain = organizationJsonLd(buildSite(null));
    const agency = plain["@graph"][0] as Record<string, unknown>;
    expect(agency["@type"]).toBe("TravelAgency");
    for (const field of ["name", "legalName", "url", "logo", "telephone", "email", "address", "foundingDate", "taxID"]) {
      expect(agency[field], field).toBeTruthy();
    }
    expect(JSON.stringify(agency)).not.toContain("Tourism Operating Licence");
    expect(agency).not.toHaveProperty("aggregateRating");

    const licensed = organizationJsonLd(buildSite({ tourOperatorLicence: "RDB/TO/123", legalName: "THRILL RWANDA LTD" }));
    const withLicence = licensed["@graph"][0] as { identifier: { propertyID: string; value: string }[]; legalName: string };
    expect(withLicence.identifier).toContainEqual({ "@type": "PropertyValue", propertyID: "RDB Tourism Operating Licence", value: "RDB/TO/123" });
    expect(withLicence.legalName).toBe("THRILL RWANDA LTD");
    expect(licensed["@graph"][1]).toMatchObject({ "@type": "WebSite", publisher: { "@id": expect.stringContaining("#organization") } });
  });

  it("numbers breadcrumbs from Home and leaves the current page without a link", () => {
    const list = breadcrumbJsonLd([{ label: "Flights", href: "/flights" }, { label: "Kigali to Nairobi" }]);
    expect(list.itemListElement.map((item) => item.position)).toEqual([1, 2, 3]);
    expect(list.itemListElement[0]).toMatchObject({ name: "Home" });
    expect(list.itemListElement[2]).not.toHaveProperty("item");
  });

  it("gives every owned clip the fields a video result needs", () => {
    for (const reel of reels) {
      const video = reelJsonLd(reel, "https://thrillrwanda.com");
      expect(video.name).toBeTruthy();
      expect(video.description).toBeTruthy();
      expect(video.thumbnailUrl).toMatch(/^https:\/\/thrillrwanda\.com\/media\//);
      expect(video.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(video.duration).toMatch(/^PT\d+S$/);
    }
  });
});
