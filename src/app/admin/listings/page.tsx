import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardHead, EmptyPanel } from "@/components/dashboard/dashboard-shell";
import { ActionButton } from "@/components/dashboard/action-button";
import { DeleteListingButton } from "@/components/dashboard/delete-listing-button";
import { FilterChips } from "@/components/dashboard/filter-chips";
import { TableShell, Td, Th, Tr } from "@/components/dashboard/data-table";
import { StatGrid, StatTile, Toolbar } from "@/components/dashboard/dash-ui";
import { adminSetListingPublished } from "@/app/actions/admin";
import { TableSearch } from "@/components/dashboard/table-search";
import { searchTerm } from "@/lib/table-query";
import { Pagination } from "@/components/ui/pagination";
import { paginateList } from "@/lib/pagination";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatMoney } from "@/lib/utils";
import { LivePill } from "@/components/dashboard/listing-status";
import { JOURNEY_LABELS, isTourCollection } from "@/lib/journey-requests";
import { hotelVisibility, providerState, tourVisibility, vehicleVisibility, type Visibility } from "@/lib/listing-visibility";
import { getPublications } from "@/lib/publication";
import { toUtcDay } from "@/lib/booking";
import { TEMBERA_LENGTHS } from "@/lib/tembera";

type Row = {
  kind: "TOUR" | "HOTEL" | "VEHICLE";
  id: string;
  name: string;
  provider: string;
  detail: string;
  price: string;
  isPublished: boolean;
  bookings: number;
  roomTypes?: number;
  publishedRooms?: number;
  typeLabel: string;
  tembera: boolean;
  visibility: Visibility;
};

const KINDS = new Set(["TOUR", "HOTEL", "VEHICLE"]);

/** Row kind to the URL segment the shared edit route expects. */
const SEGMENT = { TOUR: "tours", HOTEL: "hotels", VEHICLE: "vehicles" } as const;

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("/admin/listings");

  const raw = await searchParams;
  const kindParam = Array.isArray(raw.kind) ? raw.kind[0] : raw.kind;
  // "TEMBERA" is a view of tours: the editions filed under the campaign.
  const temberaView = kindParam === "TEMBERA";
  const kind = temberaView ? "TOUR" : kindParam && KINDS.has(kindParam) ? (kindParam as Row["kind"]) : "";
  const liveParam = Array.isArray(raw.live) ? raw.live[0] : raw.live;

  const owner = { select: { id: true, businessName: true, status: true, userId: true, user: { select: { isActive: true } } } } as const;
  const today = toUtcDay(new Date());
  const [tours, hotels, vehicles, publications] = await Promise.all([
    db.tour.findMany({
      include: { provider: owner, _count: { select: { departures: { where: { startsOn: { gte: today } } } } } },
      orderBy: { name: "asc" },
    }),
    db.hotel.findMany({
      include: {
        provider: owner,
        _count: { select: { rooms: true } },
        rooms: { select: { id: true, isPublished: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.vehicle.findMany({ include: { provider: owner }, orderBy: { make: "asc" } }),
    getPublications(),
  ]);

  // One grouped count for every listing; a hotel is booked through its rooms.
  const bookingGroups = await db.booking.groupBy({ by: ["resourceId"], _count: { _all: true } });
  const booked = new Map(bookingGroups.map((g) => [g.resourceId, g._count._all]));
  const bookingsOf = (ids: string[]) => ids.reduce((n, rid) => n + (booked.get(rid) ?? 0), 0);

  const all: Row[] = [
    ...tours.map((t) => ({
      kind: "TOUR" as const, id: t.id, name: t.name,
      provider: t.provider.businessName, detail: t.destination,
      price: formatMoney(t.priceMinor, t.currency), isPublished: t.isPublished,
      bookings: bookingsOf([t.id]),
      typeLabel: isTourCollection(t.collection) ? (t.collection === "TEMBERA" ? "Tembera edition" : JOURNEY_LABELS[t.collection]) : "Trip",
      tembera: t.collection === "TEMBERA",
      visibility: tourVisibility({ ...t, upcomingDepartures: t._count.departures }, providerState(t.provider), publications),
    })),
    ...hotels.map((h) => ({
      kind: "HOTEL" as const, id: h.id, name: h.name,
      provider: h.provider.businessName, detail: `${h.location} · ${h._count.rooms} room types`,
      price: "—", isPublished: h.isPublished,
      bookings: bookingsOf(h.rooms.map((r) => r.id)), roomTypes: h._count.rooms,
      publishedRooms: h.rooms.filter((room) => room.isPublished).length,
      typeLabel: "Stay",
      tembera: false,
      visibility: hotelVisibility(
        { isPublished: h.isPublished, rooms: h._count.rooms, publishedRooms: h.rooms.filter((room) => room.isPublished).length },
        providerState(h.provider),
        publications,
      ),
    })),
    ...vehicles.map((v) => ({
      kind: "VEHICLE" as const, id: v.id, name: `${v.make} ${v.model}`,
      provider: v.provider.businessName, detail: `${v.category} · ${v.year}`,
      price: formatMoney(v.pricePerDayMinor, v.currency), isPublished: v.isPublished,
      bookings: bookingsOf([v.id]),
      typeLabel: "Car",
      tembera: false,
      visibility: vehicleVisibility(v, providerState(v.provider), publications),
    })),
  ];

  const q = searchTerm(raw).toLowerCase();
  const matches = (r: Row) =>
    !q ||
    r.name.toLowerCase().includes(q) ||
    r.provider.toLowerCase().includes(q) ||
    r.detail.toLowerCase().includes(q);

  const filtered = all
    .filter((r) => (temberaView ? r.tembera : !kind || r.kind === kind))
    .filter((r) => (liveParam === "no" ? !r.visibility.live : liveParam === "yes" ? r.visibility.live : true))
    .filter(matches);
  const { page, items: rows } = paginateList(raw, filtered);

  const chips = [
    { value: "", label: "All", count: all.length },
    { value: "TOUR", label: "Trips", count: tours.length },
    { value: "TEMBERA", label: "Tembera editions", count: all.filter((r) => r.tembera).length },
    { value: "HOTEL", label: "Stays", count: hotels.length },
    { value: "VEHICLE", label: "Cars", count: vehicles.length },
  ];

  const live = all.filter((r) => r.visibility.live).length;
  const notLive = all.length - live;
  const drafts = all.filter((r) => !r.isPublished).length;
  // Published but still not on the site: the cases that confuse people most.
  const stuck = all.filter((r) => r.isPublished && !r.visibility.live).length;

  const TITLE: Record<string, string> = {
    "": "All listings",
    TOUR: temberaView ? "Tembera i Wacu" : "Trips & tours",
    HOTEL: "Stays",
    VEHICLE: "Cars",
  };

  return (
    <>
      <DashboardHead
        title={TITLE[kind]}
        lede={
          temberaView
            ? "Tembera i Wacu is three trips: 3, 5 and 10 days, one fixed price each, on set group dates. Anything else filed here stays off the website."
            : "Everything clients can see or book. Each row says whether it is live on the website; open one to see what is missing."
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Button href="/admin/listings/new/tours" variant="quiet">
              <Plus className="size-4" />
              Trip
            </Button>
            <Button href="/admin/listings/new/tours?collection=TEMBERA" variant="quiet">
              <Plus className="size-4" />
              Tembera edition
            </Button>
            <Button href="/admin/listings/new/hotels" variant="quiet">
              <Plus className="size-4" />
              Stay
            </Button>
            <Button href="/admin/listings/new/vehicles" variant="quiet">
              <Plus className="size-4" />
              Car
            </Button>
          </div>
        }
      />

      <StatGrid>
        <StatTile label="Listings" value={all.length} href="/admin/listings" />
        <StatTile label="Live on the website" value={live} tone="good" note="clients can see them" href="/admin/listings?live=yes" />
        <StatTile label="Not live" value={notLive} note={`${drafts} drafts`} href="/admin/listings?live=no" />
        <StatTile label="Published but not showing" value={stuck} tone={stuck ? "alert" : "good"} note="open them to see why" href="/admin/listings?live=no" />
      </StatGrid>

      <Toolbar>
        <TableSearch
          className="sm:w-72"
          pathname="/admin/listings"
          placeholder="Listing, provider or destination"
        />
      </Toolbar>

      {temberaView ? (
        // The campaign is three products; each length is one slot.
        <section aria-label="The three Tembera trips" className="mb-6 grid gap-3 sm:grid-cols-3">
          {TEMBERA_LENGTHS.map((days) => {
            const tour = tours.find((t) => t.collection === "TEMBERA" && t.durationDays === days);
            const row = tour ? all.find((r) => r.id === tour.id) : undefined;
            return (
              <div key={days} className="rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-4">
                <p className="font-display text-2xl leading-none">{days} days</p>
                {tour && row ? (
                  <>
                    <Link href={`/admin/listings/tours/${tour.id}/edit`} className="mt-2 block truncate text-sm font-medium hover:underline">
                      {tour.name.replace(/^Tembera i Wacu:\s*/, "")}
                    </Link>
                    <p className="tnum mt-1 text-xs text-[var(--ink-muted)]">
                      {formatMoney(tour.priceMinor, tour.currency)} per person · {tour._count.departures} upcoming {tour._count.departures === 1 ? "date" : "dates"}
                    </p>
                    <div className="mt-3"><LivePill visibility={row.visibility} /></div>
                  </>
                ) : (
                  <Button href={`/admin/listings/new/tours?collection=TEMBERA&days=${days}`} variant="quiet" size="sm" className="mt-3">
                    <Plus className="size-4" />
                    Add the {days}-day trip
                  </Button>
                )}
              </div>
            );
          })}
        </section>
      ) : null}

      <FilterChips
        basePath="/admin/listings"
        param="kind"
        current={temberaView ? "TEMBERA" : kind}
        chips={chips}
        label="Filter by listing type"
      />

      {rows.length === 0 ? (
        <EmptyPanel
          title={kind ? "Nothing of that type yet" : "No listings yet"}
          body={
            kind
              ? "Try another filter, or add one with the buttons above."
              : "Add a trip, a Tembera edition, a stay or a car with the buttons above. You can add the provider on the same form."
          }
        />
      ) : (
        <TableShell>
          <thead>
            <tr><Th>Listing</Th><Th>Type</Th><Th>Provider</Th><Th className="text-right">Price</Th><Th>On the website</Th><Th /></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Tr key={`${r.kind}:${r.id}`}>
                <Td>
                  <Link href={`/admin/listings/${SEGMENT[r.kind]}/${r.id}/edit`} className="link-draw block max-w-[16rem] truncate font-medium">{r.name}</Link>
                  <span className="block max-w-[16rem] truncate text-2xs text-[var(--ink-faint)]">{r.detail}</span>
                  {r.kind === "HOTEL" && <span className="block text-2xs">{r.publishedRooms} published room types</span>}
                </Td>
                <Td className="whitespace-nowrap text-xs text-[var(--ink-muted)]">{r.typeLabel}</Td>
                <Td className="max-w-[12rem] truncate">{r.provider}</Td>
                <Td className="tnum whitespace-nowrap text-right">{r.price}</Td>
                <Td>
                  <LivePill visibility={r.visibility} />
                  {!r.visibility.live ? (
                    <span className="mt-1 block max-w-[14rem] text-2xs text-[var(--ink-muted)]">
                      {r.visibility.checks.find((c) => !c.ok)?.label}
                    </span>
                  ) : null}
                </Td>
                <Td>
                  <div className="flex items-center gap-3 whitespace-nowrap">
                    <ActionButton
                      action={adminSetListingPublished}
                      fields={{ kind: r.kind, id: r.id, publish: r.isPublished ? "false" : "true" }}
                      variant={r.isPublished ? "ghost" : "primary"}
                    >
                      {r.isPublished ? "Unpublish" : "Publish"}
                    </ActionButton>
                    <Link
                      href={`/admin/listings/${SEGMENT[r.kind]}/${r.id}/edit`}
                      className="link-draw text-2xs text-clay-700"
                    >
                      Edit
                    </Link>
                    <DeleteListingButton
                      kind={r.kind}
                      id={r.id}
                      name={r.name}
                      bookings={r.bookings}
                      roomTypes={r.roomTypes}
                    />
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </TableShell>
      )}

      <Pagination page={page} pathname="/admin/listings" params={raw} label="listings" />
    </>
  );
}
