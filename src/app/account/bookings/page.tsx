import { AccountEmpty, AccountHead, BookingRows } from "@/components/dashboard/account-ui";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { bookingRow } from "@/lib/account-rows";
import { resolveBookingSubjectDetails } from "@/lib/booking-display";
import { db } from "@/lib/db";
import { offer } from "@/lib/offer";
import { paginate } from "@/lib/pagination";
import { getPublications } from "@/lib/publication";
import { requireUser } from "@/lib/session";

export default async function MyBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/account/bookings");

  const params = await searchParams;
  const page = paginate(params, await db.booking.count({ where: { customerId: user.id } }));

  // Scoped to the session user. Never a customerId from the request.
  const [bookings, publications] = await Promise.all([
    db.booking.findMany({
      where: { customerId: user.id },
      orderBy: { createdAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    getPublications(),
  ]);
  const subjects = await resolveBookingSubjectDetails(bookings);
  const { trips, tripAction } = offer(publications);
  const plan = trips ? <Button href="/tours" variant="accent">{tripAction}</Button> : undefined;

  return (
    <>
      <AccountHead
        title="Bookings"
        lede="Open a booking to see its details, pay, or cancel."
        action={bookings.length ? plan : undefined}
      />

      {bookings.length === 0 ? (
        <AccountEmpty
          title="No bookings yet"
          body="Trips, stays, cars and transfers you book appear here with their dates, status and payments. A quote you're waiting for is under Requests."
          action={
            <>
              {plan}
              <Button href="/account/enquiries" variant="outline">See your requests</Button>
            </>
          }
        />
      ) : (
        <div className="border-t border-[var(--line-strong)]">
          <BookingRows rows={bookings.map((b) => bookingRow(b, subjects.get(b.resourceId)))} />
        </div>
      )}

      <Pagination page={page} pathname="/account/bookings" params={params} label="bookings" quiet />
    </>
  );
}
