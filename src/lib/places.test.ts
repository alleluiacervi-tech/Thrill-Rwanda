import { describe, expect, it } from "vitest";
import { parkOffer } from "@/lib/page-offer";
import { places, tripsToPlace } from "@/lib/places";

const trip = (destination: string, name = "A walk") => ({ name, destination, activities: [], itinerary: "" });
const kigali = places.find((p) => p.id === "kigali")!;

describe("trips on a place's page", () => {
  it("takes a trip filed under the place, whatever its text says", () => {
    expect(tripsToPlace(kigali, [trip("Kigali", "Nyamirambo food walk"), trip("Akagera National Park")])).toHaveLength(1);
  });

  it("does not offer the same request twice when no trip goes there", () => {
    expect(parkOffer("Nyanza", "Nyanza", 0).second).toBeNull();
  });
});
