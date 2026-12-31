import { describe, expect, it } from "vitest";
import { meetingCapacity, meetingSpaces, meetingVenues } from "./meeting-directory";
import { comparisonBySlug, comparisonRooms, comparisonVenueCount, eventsCanonical, venueGate, venuePath, venueSource } from "./venue-page";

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

/** Figures read from the two Radisson pages on 10 Dec 2026 (src/lib/meeting-directory.ts). */
describe("Kigali Convention Centre and Park Inn capacities", () => {
  const figure = (venue: string, name: string) => meetingCapacity(meetingSpaces.find((s) => s.venue === venue && s.name === name)!);
  const rows = (slug: string) => comparisonRooms(comparisonBySlug(slug)!, meetingVenues, meetingSpaces);
  const names = (slug: string, venue: string) => rows(slug).filter((r) => r.venue.slug === venue).map((r) => r.space.name);

  it("holds a figure for every space the operators list", () => {
    const kcc = meetingSpaces.filter((s) => s.venue === "kigali-convention-centre");
    const parkInn = meetingSpaces.filter((s) => s.venue === "park-inn-kigali");
    expect(kcc).toHaveLength(35);
    expect(parkInn).toHaveLength(5);
    expect([...kcc, ...parkInn].filter((s) => meetingCapacity(s) <= 0)).toEqual([]);
    expect(figure("kigali-convention-centre", "Auditorium")).toBe(2600);
    expect(figure("kigali-convention-centre", "Meeting Hall 1+2+3+4")).toBe(2800);
    expect(figure("park-inn-kigali", "Ballroom 1+2")).toBe(400);
    expect(figure("park-inn-kigali", "Mkombozi Ballroom")).toBe(250);
  });

  it("keeps the lower figure where the operator's sentence and table disagree", () => {
    expect(figure("kigali-convention-centre", "AD1")).toBe(30);
    expect(figure("kigali-convention-centre", "AD 10+12")).toBe(350);
  });

  it("counts them on the comparison pages", () => {
    expect(names("kigali-venues-1000-plus", "kigali-convention-centre")).toEqual([
      "Meeting Hall 1+2+3+4", "Auditorium", "Meeting Hall 2+3+4", "Meeting Hall 1+2+3", "Terrace 2", "Meeting Hall 2+3", "Meeting Hall 3+4", "Meeting Hall 1+2",
    ]);
    expect(rows("kigali-venues-1000-plus")).toHaveLength(11);
    expect(rows("kigali-venues-500-plus")).toHaveLength(22);
    expect(comparisonVenueCount(rows("kigali-venues-500-plus"))).toBe(4);
    expect(names("kigali-outdoor-event-spaces", "kigali-convention-centre")).toEqual(["Terrace 2", "Terrace 1", "The Square", "Terrace 3"]);
  });

  it("leaves both venue pages noindex until an operator address is on file", () => {
    for (const slug of ["kigali-convention-centre", "park-inn-kigali"]) {
      const venue = meetingVenues.find((v) => v.slug === slug)!;
      const gate = venueGate(venue, meetingSpaces.filter((s) => s.venue === slug));
      expect(venue.capacitiesCheckedAt).toBe("2026-12-10");
      expect(gate.index).toBe(false);
      expect(gate.reasons).toContain("no street address read from the operator yet");
    }
  });
});
