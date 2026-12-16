import { notFound } from "next/navigation";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { VenueForm } from "@/components/dashboard/venue-form";
import { ListingStatus } from "@/components/dashboard/listing-status";
import { setVenuePublished } from "@/app/actions/venues";
import { venueVisibility } from "@/lib/listing-visibility";
import { getPublications } from "@/lib/publication";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const metadata = {
  title: "Edit venue",
  robots: { index: false, follow: false },
};

export default async function AdminEditVenuePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAdmin("/admin/venues");

  // A malformed id is simply not found, rather than a database error.
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const venue = await db.venue.findUnique({
    where: { id },
    select: {
      id: true, name: true, kind: true, location: true, capacity: true,
      description: true, features: true, images: true, isPublished: true,
    },
  });
  if (!venue) notFound();

  return (
    <>
      <DashboardHead
        back={{ href: "/admin/venues", label: "Back to venues" }}
        title={`Edit ${venue.name}`}
        lede="Wedding venues are reserved after a written quote, so they carry no price. Changes show on the Weddings page as soon as you save."
      />
      <ListingStatus
        visibility={venueVisibility(venue, await getPublications())}
        publish={{ action: setVenuePublished, fields: { id: venue.id } }}
        previewHref={`/weddings#venues`}
      />
      <VenueForm existing={venue} />
    </>
  );
}
