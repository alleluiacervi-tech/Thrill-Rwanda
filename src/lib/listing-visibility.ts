import type { Publications } from "@/lib/launch-rules";
import { isTemberaLength, lengthRule } from "@/lib/tembera";

/**
 * Whether a listing is on the public site, and if not, every reason why.
 *
 * Mirrors the queries the public pages run (src/lib/catalogue.ts,
 * src/lib/departures.ts, src/lib/venues.ts), so "Live" here means a visitor
 * can see it. Each failed check says what to do in the team's words and,
 * where one exists, which control fixes it.
 */

export type Fix =
  | { kind: "publish" }
  | { kind: "link"; href: string; label: string }
  | { kind: "anchor"; href: `#${string}`; label: string };

export type Check = { label: string; ok: boolean; fix?: Fix };
export type Visibility = { live: boolean; checks: Check[] };

type ProviderState = { id: string; status: string; userId: string | null; userActive: boolean | null };

const providerCheck = (p: ProviderState): Check => {
  const active = p.status === "VERIFIED" && (p.userId === null || p.userActive === true);
  return {
    label:
      p.status !== "VERIFIED"
        ? `The provider is ${p.status.toLowerCase()}; approve them first`
        : active
          ? "The provider is verified"
          : "The provider's login is deactivated",
    ok: active,
    fix: active ? undefined : { kind: "link", href: `/admin/providers/${p.id}`, label: "Open the provider" },
  };
};

const serviceCheck = (mode: string, name: string): Check => ({
  label: mode === "HIDDEN" ? `${name} are switched off under Settings, What clients can book` : `${name} are switched on`,
  ok: mode !== "HIDDEN",
  fix: mode === "HIDDEN" ? { kind: "link", href: "/admin/launch", label: "Open this setting" } : undefined,
});

const publishedCheck = (isPublished: boolean, noun: string): Check => ({
  label: isPublished ? `The ${noun} is published` : `The ${noun} is a draft`,
  ok: isPublished,
  fix: isPublished ? undefined : { kind: "publish" },
});

const result = (checks: Check[]): Visibility => ({ live: checks.every((c) => c.ok), checks });

export function tourVisibility(
  tour: {
    isPublished: boolean;
    offerApproval: string | null;
    collection: string | null;
    fixedDepartures: boolean;
    durationDays: number;
    /** Departures from today on. */
    upcomingDepartures: number;
  },
  provider: ProviderState,
  publications: Publications,
): Visibility {
  const checks: Check[] = [
    serviceCheck(publications.TRIP, "Trips"),
    providerCheck(provider),
    {
      label: tour.offerApproval ? "The offer is approved" : "The offer needs approval (any edit removes it)",
      ok: !!tour.offerApproval,
      fix: tour.offerApproval ? undefined : { kind: "anchor", href: "#approve", label: "Approve it" },
    },
    // Approval publishes the offer; it can still be unpublished afterwards.
    { ...publishedCheck(tour.isPublished, "trip"), fix: tour.isPublished || !tour.offerApproval ? undefined : { kind: "publish" } },
  ];
  // For Tembera the length rule comes first: no other fix helps until it is right.
  const tembera: Check[] = [];
  if (tour.collection === "TEMBERA") {
    const length = isTemberaLength(tour.durationDays);
    tembera.push({
      label: length ? `One of the three Tembera trips (${tour.durationDays} days)` : `${lengthRule} This one is ${tour.durationDays}.`,
      ok: length,
      fix: length ? undefined : { kind: "anchor", href: "#how-sold", label: "Change the length below" },
    });
    tembera.push({
      label: tour.fixedDepartures ? "Runs on fixed dates" : "A Tembera edition must run on fixed dates",
      ok: tour.fixedDepartures,
      fix: tour.fixedDepartures ? undefined : { kind: "anchor", href: "#how-sold", label: "Switch on fixed dates" },
    });
    tembera.push({
      label: tour.upcomingDepartures ? `${tour.upcomingDepartures} upcoming date${tour.upcomingDepartures === 1 ? "" : "s"}` : "No upcoming date",
      ok: tour.upcomingDepartures > 0,
      fix: tour.upcomingDepartures ? undefined : { kind: "anchor", href: "#departures", label: "Add a date" },
    });
  }
  checks.splice(2, 0, ...tembera);
  return result(checks);
}

export function hotelVisibility(
  hotel: { isPublished: boolean; rooms: number; publishedRooms: number },
  provider: ProviderState,
  publications: Publications,
): Visibility {
  return result([
    serviceCheck(publications.STAY, "Stays"),
    providerCheck(provider),
    publishedCheck(hotel.isPublished, "property"),
    {
      label: hotel.publishedRooms
        ? `${hotel.publishedRooms} of ${hotel.rooms} room types published`
        : "No room type is published",
      ok: hotel.publishedRooms > 0,
      fix: hotel.publishedRooms ? undefined : { kind: "anchor", href: "#rooms", label: "Publish a room" },
    },
  ]);
}

export function vehicleVisibility(
  vehicle: { isPublished: boolean },
  provider: ProviderState,
  publications: Publications,
): Visibility {
  return result([serviceCheck(publications.TRANSPORT, "Car hire and transfers"), providerCheck(provider), publishedCheck(vehicle.isPublished, "car")]);
}

export function venueVisibility(
  venue: { isPublished: boolean; images: string[]; description: string },
  publications: Publications,
): Visibility {
  const photos = venue.images.length > 0;
  const described = venue.description.trim().length >= 20;
  return result([
    serviceCheck(publications.EVENT, "Weddings and events"),
    { label: photos ? "Has photos" : "Add at least one photo", ok: photos, fix: photos ? undefined : { kind: "anchor", href: "#photos", label: "Add photos below" } },
    { label: described ? "Has a description" : "Write a description (20 characters or more)", ok: described },
    { ...publishedCheck(venue.isPublished, "venue"), fix: venue.isPublished || !photos || !described ? undefined : { kind: "publish" } },
  ]);
}

/** The provider fields the checks read, from a Prisma row that selected `status`, `userId` and `user.isActive`. */
export const providerState = (p: { id: string; status: string; userId: string | null; user: { isActive: boolean } | null }): ProviderState => ({
  id: p.id,
  status: p.status,
  userId: p.userId,
  userActive: p.user?.isActive ?? null,
});
