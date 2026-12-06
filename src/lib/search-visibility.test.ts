import { describe, expect, it } from "vitest";
import { emptyPublicCataloguePaths, robotsForCount, verificationToken, canonicalPath } from "./search-visibility";

describe("verificationToken", () => {
  it("drops the Search Console placeholder and blanks", () => {
    expect(verificationToken("PASTE_CODE_HERE")).toBeUndefined();
    expect(verificationToken("  PASTE_CODE_HERE  ")).toBeUndefined();
    expect(verificationToken("")).toBeUndefined();
    expect(verificationToken("   ")).toBeUndefined();
    expect(verificationToken(undefined)).toBeUndefined();
    expect(verificationToken(null)).toBeUndefined();
  });

  it("keeps a real token", () => {
    expect(verificationToken(" abc123 ")).toBe("abc123");
  });
});

describe("empty catalogues", () => {
  it("names the doors that have nothing to list", () => {
    expect(emptyPublicCataloguePaths({ tours: 0, hotels: 0, vehicles: 0, editions: 0 })).toEqual([
      "/tours",
      "/hotels",
      "/cars",
      "/tembera-iwacu",
    ]);
  });

  it("keeps a door once it has a published row", () => {
    expect(emptyPublicCataloguePaths({ tours: 2, hotels: 0, vehicles: 1, editions: 1 })).toEqual(["/hotels"]);
  });

  it("noindexes only an empty list", () => {
    expect(robotsForCount(0)).toEqual({ index: false, follow: true });
    expect(robotsForCount(3)).toBeUndefined();
  });
});

describe("canonical paths", () => {
  it("drops a query and a hash", () => {
    expect(canonicalPath("/tours?destination=kigali&q=gorilla")).toBe("/tours");
    expect(canonicalPath("/flights?to=NBO")).toBe("/flights");
    expect(canonicalPath("/events-business?venue=kigali-marriott#rooms")).toBe("/events-business");
    expect(canonicalPath("/flights/to/nbo")).toBe("/flights/to/nbo");
  });
});
