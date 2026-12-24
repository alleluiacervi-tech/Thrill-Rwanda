import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationPage } from "@/components/journey/destination-page";
import { listTours } from "@/lib/catalogue";
import { parkPath, parks, PARKS_PATH, tripsInPark } from "@/lib/national-parks";
import { DESTINATIONS_PATH } from "@/lib/places";
import { requirePublicService } from "@/lib/publication";
import { withSharing } from "@/lib/seo";

/** One national park, on the page every destination shares (DestinationPage). */

export function generateStaticParams() {
  return parks.map((park) => ({ park: park.id }));
}

const find = (id: string) => parks.find((park) => park.id === id);

export async function generateMetadata({ params }: { params: Promise<{ park: string }> }): Promise<Metadata> {
  const park = find((await params).park);
  if (!park) return {};
  return withSharing(
    {
      // Lower-case the first letter of the tagline, except a proper noun ("Rwanda's savannah").
      title: `${park.name}: ${/^(Rwanda|Africa|Kigali|Lake)\b/.test(park.title) ? park.title : park.title.charAt(0).toLowerCase() + park.title.slice(1)}`,
      description: `${park.intro} ${park.bestFor}`,
      alternates: { canonical: parkPath(park) },
    },
    park.id === "akagera" ? "film" : "volcanoes",
  );
}

export default async function ParkPage({ params }: { params: Promise<{ park: string }> }) {
  await requirePublicService("TRIP");
  const park = find((await params).park);
  if (!park) notFound();
  return (
    <DestinationPage
      place={park}
      path={parkPath(park)}
      crumbs={[{ label: "Destinations", href: DESTINATIONS_PATH }, { label: "National parks", href: PARKS_PATH }, { label: park.name.replace(" National Park", "") }]}
      trips={tripsInPark(park.id, await listTours())}
      schemaType={["Park", "TouristAttraction"]}
    />
  );
}
