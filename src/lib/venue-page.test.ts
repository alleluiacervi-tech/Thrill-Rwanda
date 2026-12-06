import { describe, expect, it } from "vitest";
import { eventsCanonical, venuePath, venueSource } from "./venue-page";

const sourced = { slug: "kigali-marriott-hotel", source: "https://www.marriott.com/en-us/hotels/kglmc-kigali-marriott-hotel/events/" };
const unsourced = { slug: "unnamed-hall", source: "" };

describe("venue pages", () => {
  it("publishes a capacity source only from an https URL already stored", () => {
    expect(venueSource(sourced)).toBe(sourced.source);
    expect(venueSource(unsourced)).toBeNull();
    expect(venueSource({ source: "http://example.com/venue" })).toBeNull();
    expect(venueSource({})).toBeNull();
  });

  it("canonicalises a sourced venue query and leaves an unsourced one on the directory", () => {
    const venues = [sourced, unsourced];
    expect(eventsCanonical({ venue: "kigali-marriott-hotel" }, venues)).toBe(venuePath("kigali-marriott-hotel"));
    expect(eventsCanonical({ venue: "unnamed-hall" }, venues)).toBe("/events-business");
    expect(eventsCanonical({ venue: ["kigali-marriott-hotel"] }, venues)).toBe("/events-business");
    expect(eventsCanonical({}, venues)).toBe("/events-business");
  });
});
