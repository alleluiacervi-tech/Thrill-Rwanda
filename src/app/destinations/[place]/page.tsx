import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationPage } from "@/components/journey/destination-page";
import { listTours } from "@/lib/catalogue";
import { DESTINATIONS_PATH, placePath, places, tripsToPlace } from "@/lib/places";
import { requirePublicService } from "@/lib/publication";
import { withSharing } from "@/lib/seo";

/** Lake Kivu, Kigali and Nyanza. The parks keep their own addresses under /national-parks. */

export function generateStaticParams() {
  return places.map((place) => ({ place: place.id }));
}

const find = (id: string) => places.find((place) => place.id === id);

export async function generateMetadata({ params }: { params: Promise<{ place: string }> }): Promise<Metadata> {
  const place = find((await params).place);
  if (!place) return {};
  return withSharing(
    {
      title: `${place.name}, Rwanda: ${place.title.charAt(0).toLowerCase()}${place.title.slice(1)}`,
      description: `${place.intro} ${place.bestFor}`,
      alternates: { canonical: placePath(place) },
    },
    place.id === "kigali" ? "kigali" : "film",
  );
}

export default async function PlacePage({ params }: { params: Promise<{ place: string }> }) {
  await requirePublicService("TRIP");
  const place = find((await params).place);
  if (!place) notFound();
  return (
    <DestinationPage
      place={place}
      path={placePath(place)}
      crumbs={[{ label: "Destinations", href: DESTINATIONS_PATH }, { label: place.name }]}
      trips={tripsToPlace(place, await listTours())}
      schemaType={place.id === "kigali" ? ["City", "TouristDestination"] : ["TouristDestination"]}
    />
  );
}
