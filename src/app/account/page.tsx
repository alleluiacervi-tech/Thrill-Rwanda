import Link from "next/link";
import {
  AccountEmpty,
  AccountHead,
  AccountSection,
  BOOKING_NOTE,
  BookingRows,
  RequestRows,
  SubjectPhoto,
} from "@/components/dashboard/account-ui";
import { Button } from "@/components/ui/button";
import { bookingRow, requestRow } from "@/lib/account-rows";
import { HOLDING } from "@/lib/booking";
import { resolveBookingSubjectDetails } from "@/lib/booking-display";
import { clientCases } from "@/lib/client-portal";
import { db } from "@/lib/db";
import { flightsSoldOnline } from "@/lib/flight-shop";
import { offer } from "@/lib/offer";
import { getPublications } from "@/lib/publication";
import { requireUser } from "@/lib/session";
import { formatDateRange } from "@/lib/utils";

const DAY = 86_400_000;

export default async function AccountOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const denied = (await searchParams).denied === "1";
  const today = new Date(new Date().toISOString().slice(0, 10));

  // Scoped to the SESSION user, never to an id from the request.
  const [next, recent, bookingCount, requests, application, publications, flightsOnline] = await Promise.all([
    db.booking.findFirst({
      where: { customerId: user.id, status: { in: [...HOLDING] }, endDate: { gte: today } },
      orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
    }),
    db.booking.findMany({ where: { customerId: user.id }, orderBy: { createdAt: "desc" }, take: 4 }),
    db.booking.count({ where: { customerId: user.id } }),
    clientCases(user.id, 0, 3),
    db.provider.findUnique({ where: { userId: user.id }, select: { businessName: true, status: true } }),
    getPublications(),
    flightsSoldOnline(),
  ]);
  const subjects = await resolveBookingSubjectDetails(next ? [next, ...recent] : recent);
  const others = recent.filter((b) => b.id !== next?.id).slice(0, 3);
  const { flight, trips, flightAction, tripAction } = offer(publications, { flightsOnline });

  const start = (
    <>
      {trips ? <Button href="/tours" variant="accent">{tripAction}</Button> : null}
      {flight ? <Button href="/flights" variant="outline">{flightAction}</Button> : null}
    </>
  );

  // Applicants stay customers until approved, so this page is where they need to see where things stand.
  const applicationCopy = application
    ? {
        PENDING: { title: "We're reviewing your business application", body: "We're checking your details and will email you when it's approved, usually within two weeks.", cta: "View application", href: "/provider/pending" },
        VERIFIED: { title: `${application.businessName} is approved`, body: "Your provider portal is ready. Add listings and manage bookings there.", cta: "Open provider portal", href: "/provider" },
        REJECTED: { title: "We couldn't approve your business application", body: "Get in touch and we'll tell you what's missing. Most problems can be fixed.", cta: "View details", href: "/provider/pending" },
        SUSPENDED: { title: `${application.businessName} is suspended`, body: "Your listings are hidden and new bookings are paused. Contact us to sort it out.", cta: "View details", href: "/provider/pending" },
      }[application.status]
    : null;

  const subject = next ? subjects.get(next.resourceId) : undefined;
  // Held at step one but never taken through checkout: say so, rather than asking for a payment.
  const unfinished = next?.status === "AWAITING_PAYMENT" && !(next.details as { terms?: unknown } | null)?.terms;
  const days = next ? Math.round((next.startDate.getTime() - today.getTime()) / DAY) : 0;

  return (
    <>
      <AccountHead
        title={<><span lang="rw">Muraho</span>{user.name ? `, ${user.name.split(" ")[0]}` : ""}</>}
        action={bookingCount || requests.length ? <div className="flex flex-wrap gap-3">{start}</div> : undefined}
      />

      {denied && (
        <p role="alert" className="mb-10 border-l-4 border-sun-500 bg-[var(--paper-sunken)] p-5 leading-relaxed">
          You can&rsquo;t open that page with this account, so we brought you to your own.
        </p>
      )}

      {applicationCopy ? (
        <div className="mb-12 flex flex-col gap-5 bg-[var(--paper-sunken)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="min-w-0">
            <h2 className="text-xl">{applicationCopy.title}</h2>
            <p className="mt-2 max-w-xl leading-relaxed text-[var(--ink-muted)]">{applicationCopy.body}</p>
          </div>
          <Button href={applicationCopy.href} variant="outline" className="shrink-0 self-start sm:self-auto">
            {applicationCopy.cta}
          </Button>
        </div>
      ) : null}

      {next ? (
        <section aria-labelledby="next-trip" className="mb-16 grid overflow-hidden bg-forest-900 text-bone-50 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <SubjectPhoto
            image={subject?.image}
            sizes="(min-width: 1024px) 58vw, 100vw"
            priority
            className={subject?.image ? "aspect-[3/2] lg:aspect-auto lg:min-h-[26rem]" : "hidden lg:block"}
          />
          <div className="on-dark flex flex-col justify-end bg-forest-900 p-7 sm:p-10 lg:p-12">
            <p className="text-bone-50/85">
              {days > 1 ? `Your next trip starts in ${days} days` : days === 1 ? "Your next trip starts tomorrow" : days === 0 ? "Your trip starts today" : "You're on this trip now"}
            </p>
            <h2 id="next-trip" className="mt-3 text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-[1.04] text-bone-50">
              {subject?.title ?? "Your booking"}
            </h2>
            <p className="tnum mt-4 leading-relaxed">
              {formatDateRange(next.startDate, next.endDate)}
              {subject?.place ? `, ${subject.place}` : ""}
            </p>
            <p className="mt-1 leading-relaxed text-bone-50/85">{unfinished ? "You haven't finished this booking. Your dates are held for a short time." : BOOKING_NOTE[next.status]}</p>
            <Button href={unfinished ? `/checkout/${next.reference}` : `/account/bookings/${next.reference}`} variant="accent" className="mt-8 self-start">
              {unfinished ? "Finish booking" : "Open booking"}
            </Button>
          </div>
        </section>
      ) : null}

      {requests.length ? (
        <AccountSection
          title="Your requests"
          action={<Link href="/account/enquiries" className="link-draw text-sm font-medium">All requests</Link>}
        >
          <RequestRows rows={requests.map(requestRow)} />
        </AccountSection>
      ) : null}

      {others.length ? (
        <AccountSection
          title={next ? "Your other bookings" : "Your bookings"}
          action={<Link href="/account/bookings" className="link-draw text-sm font-medium">All {bookingCount} bookings</Link>}
        >
          <BookingRows rows={others.map((b) => bookingRow(b, subjects.get(b.resourceId)))} />
        </AccountSection>
      ) : null}

      {!bookingCount && !requests.length ? (
        <AccountEmpty
          title="Nothing planned yet"
          body="Your trips, flights and quotes will be kept here, with their dates, payments and confirmations."
          action={start}
        />
      ) : null}
    </>
  );
}
