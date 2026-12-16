import { notFound } from "next/navigation";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { ActionButton } from "@/components/dashboard/action-button";
import { adminSetListingPublished } from "@/app/actions/admin";
import { AvailabilityForm, type Resource } from "@/components/dashboard/availability-form";
import { Panel, StatusPill } from "@/components/dashboard/dash-ui";
import { HotelForm } from "@/components/dashboard/hotel-form";
import { ListingOwnerForm } from "@/components/dashboard/listing-owner-form";
import { ListingStatus } from "@/components/dashboard/listing-status";
import { OperationsForm } from "@/components/dashboard/operations-form";
import { TourDepartures } from "@/components/dashboard/tour-departures";
import { TourForm } from "@/components/dashboard/tour-form";
import { VehicleForm } from "@/components/dashboard/vehicle-form";
import { backToListings, verifiedProviders } from "@/app/admin/listings/new/shared";
import { toUtcDay } from "@/lib/booking";
import { db } from "@/lib/db";
import { upcomingDepartures } from "@/lib/departures";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { offerApprovalGaps } from "@/lib/launch-rules";
import { hotelVisibility, providerState, tourVisibility, vehicleVisibility } from "@/lib/listing-visibility";
import { offerContentHash } from "@/lib/operations";
import { getPublications } from "@/lib/publication";
import { requireAdmin } from "@/lib/session";

// One route for all three types. Each page leads with whether the listing is
// on the website and what is missing, then the form, with the owner, the
// calendar and (for trips) approval beside it.

export const metadata = {
  title: "Edit listing",
  robots: { index: false, follow: false },
};

const KINDS = ["tours", "hotels", "vehicles"] as const;
type Kind = (typeof KINDS)[number];

const providerSelect = {
  select: { id: true, businessName: true, status: true, userId: true, user: { select: { isActive: true } } },
} as const;

export default async function AdminEditListingPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  await requireAdmin("/admin/listings");

  if (!KINDS.includes(kind as Kind) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const publications = await getPublications();

  if (kind === "vehicles") {
    const vehicle = await db.vehicle.findUnique({
      where: { id },
      select: {
        id: true, slug: true, make: true, model: true, year: true, category: true,
        seats: true, transmission: true, fuelType: true, quantity: true, currency: true,
        pricePerDayMinor: true, driverPerDayMinor: true, insuranceChargeMinor: true,
        features: true, images: true, isPublished: true,
        provider: providerSelect,
      },
    });
    if (!vehicle) notFound();
    const name = `${vehicle.make} ${vehicle.model}`;

    return (
      <Frame title={`Edit ${name}`} owner={vehicle.provider.businessName}>
        <ListingStatus
          visibility={vehicleVisibility(vehicle, providerState(vehicle.provider), publications)}
          publish={{ action: adminSetListingPublished, fields: { kind: "VEHICLE", id: vehicle.id } }}
          previewHref={`/cars/${vehicle.slug}`}
        />
        <Columns
          aside={
            <>
              <OwnerPanel kind="VEHICLE" id={vehicle.id} provider={vehicle.provider} />
              <CalendarPanel resources={[{ id: vehicle.id, label: name, serviceType: "VEHICLE" }]} />
            </>
          }
        >
          <VehicleForm existing={vehicle} basePath="/admin/listings" />
        </Columns>
      </Frame>
    );
  }

  if (kind === "tours") {
    // Read exactly as Launch controls reads it: the approval checks a hash of this row.
    const tour = await db.tour.findUnique({ where: { id }, include: { provider: { select: { status: true } } } });
    if (!tour) notFound();
    const owner = await db.provider.findUniqueOrThrow({ where: { id: tour.providerId }, ...providerSelect });
    const ownerState = providerState(owner);
    const departures = await upcomingDepartures(tour);
    const gaps = offerApprovalGaps(tour, ownerState.status === "VERIFIED" && (ownerState.userId === null || ownerState.userActive === true));

    return (
      <Frame title={`Edit ${tour.name}`} owner={owner.businessName}>
        <ListingStatus
          visibility={tourVisibility({ ...tour, upcomingDepartures: departures.length }, ownerState, publications)}
          publish={{ action: adminSetListingPublished, fields: { kind: "TOUR", id: tour.id } }}
          previewHref={tour.collection === "TEMBERA" ? "/tembera-iwacu" : `/tours/${tour.slug}`}
        />
        <Columns
          aside={
            <>
              <Panel title="Approval" description="An offer shows on the website once approved. Any edit removes the approval, so approve again after changes.">
                <div id="approve" className="scroll-mt-24">
                  {tour.offerApproval ? (
                    <StatusPill tone="good">Approved</StatusPill>
                  ) : gaps.length ? (
                    <div className="text-sm">
                      <p className="font-medium">Before it can be approved:</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-[var(--ink-muted)]">
                        {gaps.map((g) => (
                          <li key={g}>{g[0]!.toUpperCase() + g.slice(1)}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <OperationsForm
                      key={offerContentHash(tour)}
                      title="Approve this offer for the website"
                      hidden={{ command: "OFFER", id: tour.id, contentHash: offerContentHash(tour) }}
                      fields={[{ name: "evidence", label: "What was checked: prices with the supplier, photos, itinerary", type: "textarea", required: true }]}
                    />
                  )}
                </div>
              </Panel>
              <OwnerPanel kind="TOUR" id={tour.id} provider={owner} />
              <CalendarPanel resources={[{ id: tour.id, label: tour.name, serviceType: "TOUR" }]} />
            </>
          }
        >
          <TourForm existing={tour} basePath="/admin/listings" />
          <TourDepartures
            tourId={tour.id}
            fixed={tour.fixedDepartures}
            durationDays={tour.durationDays}
            seats={tour.maxParticipants}
            departures={departures}
            today={todayInRwanda()}
          />
        </Columns>
      </Frame>
    );
  }

  const hotel = await db.hotel.findUnique({
    where: { id },
    select: {
      id: true, slug: true, name: true, location: true, stars: true, description: true,
      amenities: true, images: true, isPublished: true,
      provider: providerSelect,
      rooms: {
        // Id breaks ties — two rooms may legitimately share a name.
        orderBy: [{ name: "asc" }, { id: "asc" }],
        select: {
          id: true, name: true, capacity: true, quantity: true, currency: true,
          pricePerNightMinor: true, isPublished: true, description: true,
        },
      },
    },
  });
  if (!hotel) notFound();
  const publishedRooms = hotel.rooms.filter((r) => r.isPublished).length;

  return (
    <Frame title={`Edit ${hotel.name}`} owner={hotel.provider.businessName}>
      <ListingStatus
        visibility={hotelVisibility({ isPublished: hotel.isPublished, rooms: hotel.rooms.length, publishedRooms }, providerState(hotel.provider), publications)}
        publish={{ action: adminSetListingPublished, fields: { kind: "HOTEL", id: hotel.id } }}
        previewHref={`/hotels/${hotel.slug}`}
      />
      <Columns
        aside={
          <>
            <Panel title="Room types on the website" description="A property shows only with at least one published room type.">
              <ul id="rooms" className="scroll-mt-24 divide-y divide-[var(--line)]">
                {hotel.rooms.map((room) => (
                  <li key={room.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="flex items-center gap-2">
                      {room.name}
                      <StatusPill tone={room.isPublished ? "good" : "neutral"}>{room.isPublished ? "Published" : "Hidden"}</StatusPill>
                    </span>
                    <ActionButton action={adminSetListingPublished} fields={{ kind: "ROOM", id: room.id, publish: String(!room.isPublished) }}>
                      {room.isPublished ? "Hide" : "Publish"}
                    </ActionButton>
                  </li>
                ))}
              </ul>
            </Panel>
            <OwnerPanel kind="HOTEL" id={hotel.id} provider={hotel.provider} />
            <CalendarPanel resources={hotel.rooms.map((r) => ({ id: r.id, label: r.name, serviceType: "ROOM" as const }))} />
          </>
        }
      >
        <HotelForm existing={hotel} basePath="/admin/listings" />
      </Columns>
    </Frame>
  );
}

function Frame({ title, owner, children }: { title: string; owner: string; children: React.ReactNode }) {
  return (
    <>
      <DashboardHead
        back={backToListings}
        title={title}
        lede={`Delivered by ${owner}. Price changes apply to new bookings only, and capacity can't drop below what is already booked.`}
      />
      {children}
    </>
  );
}

function Columns({ children, aside }: { children: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">{children}</div>
      <div className="grid min-w-0 gap-6">{aside}</div>
    </div>
  );
}

async function OwnerPanel({
  kind,
  id,
  provider,
}: {
  kind: "TOUR" | "HOTEL" | "VEHICLE";
  id: string;
  provider: { id: string; businessName: string };
}) {
  const providers = await verifiedProviders(kind === "VEHICLE" ? "CAR" : kind);
  return (
    <Panel title="Provider">
      <ListingOwnerForm kind={kind} id={id} current={provider} providers={providers} />
    </Panel>
  );
}

/** Close or reopen dates, with what the next 30 days look like. */
async function CalendarPanel({ resources }: { resources: Resource[] }) {
  if (!resources.length) return null;
  const from = toUtcDay(new Date());
  const to = new Date(from);
  to.setUTCDate(to.getUTCDate() + 30);
  const days = await db.availability.findMany({
    where: { resourceId: { in: resources.map((r) => r.id) }, day: { gte: from, lt: to } },
    select: { resourceId: true, isBlocked: true, unitsBooked: true },
  });
  return (
    <Panel title="Calendar" description="Close dates the partner can't take. Days that already have bookings stay booked.">
      <ul className="mb-4 space-y-1 text-xs text-[var(--ink-muted)]">
        {resources.map((r) => {
          const mine = days.filter((d) => d.resourceId === r.id);
          const closed = mine.filter((d) => d.isBlocked).length;
          const booked = mine.filter((d) => d.unitsBooked > 0).length;
          return (
            <li key={r.id}>
              <span className="font-medium text-[var(--ink)]">{r.label}</span>: next 30 days, {booked} with bookings, {closed} closed
              {mine.length === 0 ? " (no calendar yet)" : ""}
            </li>
          );
        })}
      </ul>
      <AvailabilityForm resources={resources} />
    </Panel>
  );
}
