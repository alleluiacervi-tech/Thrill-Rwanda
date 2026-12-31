import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddDriver } from "@/components/booking/add-driver";
import { DocumentUpload } from "@/components/booking/document-upload";
import { CancelBookingForm } from "@/components/booking/cancel-booking-form";
import { PayBookingForm } from "@/components/booking/pay-booking-form";
import { ReviewForm } from "@/components/booking/review-form";
import { AccountHead, AccountSection, BOOKING_NOTE, Facts, SubjectPhoto } from "@/components/dashboard/account-ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { STATUS_LABEL, STATUS_TONE, dayCount, isCancellable } from "@/lib/booking";
import { resolveBookingSubjectDetails } from "@/lib/booking-display";
import { bookingExtras } from "@/lib/booking-extras";
import { DOCUMENT_ACCEPT, DOCUMENT_LABELS, requiredDocuments } from "@/lib/booking-documents";
import { db } from "@/lib/db";
import { nextCharge, quotedDepositPercent, quotedInstalments } from "@/lib/deposit";
import { PaymentPlan } from "@/components/booking/payment-plan";
import { CHECKOUT_STATUSES } from "@/lib/payments";
import { bookingPaymentAvailability } from "@/lib/collections/checkout";
import { requireUser } from "@/lib/session";
import { getSite, getSiteSettings } from "@/lib/settings";
import { longDate } from "@/lib/account-rows";
import { formatDateRange, formatMoney, toDateInput } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Booking",
  robots: { index: false, follow: false },
};

// Historical gateway redirects only provide a hint. Verified totals come from the ledger.
const RETURN_NOTE: Record<
  string,
  { tone: "ok" | "warn" | "bad"; title: string; body: string }
> = {
  pending: {
    tone: "warn",
    title: "Payment still processing",
    body: "The totals below update once it's verified. If they don't, contact the desk and we'll trace it.",
  },
  failed: {
    tone: "bad",
    title: "That payment didn't go through",
    body: "If money left your account, contact the desk and we'll trace it.",
  },
  unknown: {
    tone: "warn",
    title: "We couldn't match that payment",
    body: "If money left your account, call us with your reference and we'll trace it straight away.",
  },
};

const NOTE_CLS = {
  ok: "border-forest-300 bg-forest-100 text-forest-900",
  warn: "border-clay-300 bg-clay-100 text-clay-900",
  bad: "border-red-200 bg-red-50 text-red-900",
} as const;

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const site = await getSite();
  const { reference } = await params;
  const { payment: paymentOutcome } = await searchParams;
  const user = await requireUser(`/account/bookings/${reference}`);

  // Scoped by customerId as well as reference: guessing another customer's
  // reference returns a 404, not their booking.
  const booking = await db.booking.findFirst({
    where: { reference, customerId: user.id },
    include: {
      provider: { select: { businessName: true, phone: true } },
      payments: { orderBy: { createdAt: "desc" } },
      paymentInvoice: { select: { id: true } },
      review: { select: { rating: true, status: true } },
      agreement: { select: { signedName: true, signedAt: true } },
      documents: { select: { id: true, kind: true, fileName: true } },
    },
  });

  if (!booking) notFound();

  const subject = (await resolveBookingSubjectDetails([booking])).get(
    booking.resourceId,
  );

  const paid = booking.payments
    .filter((p) => p.status === "SUCCEEDED" && p.currency === booking.currency)
    .reduce((sum, p) => sum + p.amountMinor, 0);
  const outstanding = Math.max(0, booking.totalMinor - paid);

  // A confirmed booking can still owe its balance after the deposit, so it stays payable.
  const payable = (CHECKOUT_STATUSES as readonly string[]).includes(booking.status);
  const depositSetting = (await getSiteSettings()).depositPercent;
  const charge = nextCharge(
    booking.totalMinor,
    paid,
    quotedDepositPercent(booking.details, depositSetting),
    booking.currency,
    quotedInstalments(booking.details),
  );
  const onlinePayments = Boolean(booking.paymentInvoice) || await bookingPaymentAvailability(booking, paid);

  // Car hire only: a driver can still be added while the booking is live.
  const details = booking.details as { withDriver?: boolean; terms?: unknown } | null;
  const termsAgreed = Boolean(details?.terms);
  const isTransfer = booking.serviceType === "TRANSFER";
  // Hotel stays are settled at the property, never online.
  const payAtProperty = booking.serviceType === "ROOM";
  const vehicle =
    booking.serviceType === "VEHICLE" && payable && !details?.withDriver && !booking.paymentInvoice
      ? await db.vehicle.findUnique({
          where: { id: booking.resourceId },
          select: { driverPerDayMinor: true },
        })
      : null;
  const hireDays = dayCount(booking.startDate, booking.endDate);
  const note = paymentOutcome ? RETURN_NOTE[paymentOutcome] : undefined;

  const people = isTransfer ? ["passenger", "passengers"] : ["guest", "guests"];
  const rows = [
    {
      // A transfer is one trip on one day; its time is listed with the route.
      label: isTransfer ? "Date" : "Dates",
      value: isTransfer ? longDate(booking.startDate, "UTC") : formatDateRange(booking.startDate, booking.endDate),
    },
    { label: isTransfer ? "Passengers" : "Guests", value: `${booking.guests} ${booking.guests === 1 ? people[0] : people[1]}` },
    ...(subject?.place ? [{ label: "Where", value: subject.place }] : []),
    { label: "Provider", value: booking.provider.businessName },
    // What they chose when booking: residency, driver, who is travelling.
    ...bookingExtras(booking.details).map((e) => ({ label: e.label, value: e.value })),
    { label: "Booked on", value: longDate(booking.createdAt) },
    { label: "Reference", value: booking.reference },
  ];

  return (
    <>
      <AccountHead
        back={{ href: "/account/bookings", label: "All bookings" }}
        title={subject?.title ?? "Booking"}
        lede={!termsAgreed && booking.status === "AWAITING_PAYMENT" ? "You haven't finished this booking. Your dates are held for a short time." : BOOKING_NOTE[booking.status]}
        action={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Badge tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</Badge>
            {/* On a phone the payment box sits below the details, so it is one tap away from here. */}
            {outstanding > 0 && payable ? (
              <a href="#payment" className="tnum inline-flex min-h-11 items-center font-medium underline underline-offset-4 lg:hidden">
                {formatMoney(outstanding, booking.currency)} still to pay
              </a>
            ) : null}
          </div>
        }
      />

      {note ? (
        <div role="status" className={`mb-8 border-l-4 p-5 ${NOTE_CLS[note.tone]}`}>
          <h2 className="font-sans text-base font-semibold tracking-normal">{note.title}</h2>
          <p className="mt-1 leading-relaxed">{note.body}</p>
        </div>
      ) : null}

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        <div className="min-w-0">
          {subject?.image ? (
            <SubjectPhoto image={subject.image} sizes="(min-width: 1024px) 56vw, 100vw" priority className="mb-10 aspect-[3/2] sm:aspect-[16/9]" />
          ) : null}

          <AccountSection
            title="Your booking"
            action={
              subject?.href ? (
                <Link href={subject.href} className="link-draw text-sm font-medium">
                  {booking.serviceType === "TOUR" ? "See the trip" : booking.serviceType === "ROOM" ? "See the hotel" : booking.serviceType === "VEHICLE" ? "See the car" : "About transfers"}
                </Link>
              ) : undefined
            }
          >
            <Facts rows={rows} />
          </AccountSection>

          {/* Car hire: licence and ID copies, replaceable while the booking is live. */}
          {booking.serviceType === "VEHICLE" ? (
            <AccountSection title="Your documents">
              <div className="space-y-4 pt-5">
              {requiredDocuments(booking.details).map((kind) => {
                const have = booking.documents.find((d) => d.kind === kind);
                return payable ? (
                  <DocumentUpload
                    key={kind}
                    reference={booking.reference}
                    kind={kind}
                    {...DOCUMENT_LABELS[kind]}
                    accept={DOCUMENT_ACCEPT}
                    initial={have ? { id: have.id, fileName: have.fileName } : undefined}
                  />
                ) : (
                  <p key={kind} className="text-sm">
                    {DOCUMENT_LABELS[kind].label}:{" "}
                    {have ? (
                      <a href={`/api/documents/${have.id}`} target="_blank" rel="noopener" className="link-draw text-clay-700">
                        {have.fileName}
                      </a>
                    ) : (
                      <span className="text-[var(--ink-muted)]">not uploaded</span>
                    )}
                  </p>
                );
              })}
              </div>
            </AccountSection>
          ) : null}

          {booking.customerNotes ? (
            <AccountSection title="What you told us">
              <p className="max-w-prose whitespace-pre-wrap break-words pt-5 leading-relaxed">{booking.customerNotes}</p>
            </AccountSection>
          ) : null}
        </div>

        <aside className="min-w-0 space-y-10">
          <div id="payment" className="scroll-mt-6 bg-[var(--paper-sunken)] p-6 sm:p-8">
            <h2 className="text-2xl sm:text-[1.75rem]">Payment</h2>
            <dl className="mt-5 space-y-2.5">
              <div className="flex justify-between">
                <dt className="text-[var(--ink-muted)]">Total</dt>
                <dd className="tnum">{formatMoney(booking.totalMinor, booking.currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--ink-muted)]">Paid</dt>
                <dd className="tnum">{formatMoney(paid, booking.currency)}</dd>
              </div>
              <div className="flex justify-between border-t border-[var(--line-strong)] pt-3 text-lg font-semibold">
                <dt>Still to pay</dt>
                <dd className="tnum">{formatMoney(outstanding, booking.currency)}</dd>
              </div>
            </dl>
            <PaymentPlan
              totalMinor={booking.totalMinor}
              percent={quotedDepositPercent(booking.details, depositSetting)}
              currency={booking.currency}
              instalments={quotedInstalments(booking.details)}
              startDate={toDateInput(booking.startDate)}
              bookedOn={toDateInput(booking.createdAt)}
              paidMinor={paid}
            />
            {/* Groups split the cost: one message the organiser forwards, with each person's share. */}
            {booking.guests > 1 && outstanding > 0 && payable && site.contact.whatsapp ? (
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `${subject?.title ?? "Our trip"} (${formatDateRange(booking.startDate, booking.endDate)}): each person's share is ${formatMoney(Math.ceil(booking.totalMinor / booking.guests), booking.currency)}. Pay ${site.name} by mobile money or card quoting booking ${booking.reference}, or message them on WhatsApp ${site.contact.whatsappNumber}.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-block text-sm font-medium underline underline-offset-4 hover:no-underline"
              >
                Send each person their share, {formatMoney(Math.ceil(booking.totalMinor / booking.guests), booking.currency)}, on WhatsApp
              </a>
            ) : null}

            {booking.paymentInvoice && (!payable || !outstanding) ? (
              <Button href={`/checkout/${booking.reference}/pay`} variant="outline" className="mt-5 w-full">View payment receipts</Button>
            ) : null}
            {outstanding > 0 && payable ? (
              // Held but never taken through checkout: finish there, where the terms are agreed.
              !termsAgreed ? (
                <Button href={`/checkout/${booking.reference}`} variant="accent" className="mt-5 w-full">
                  Finish booking
                </Button>
              ) : payAtProperty ? (
                <p className="mt-5 text-sm leading-relaxed">
                  Pay {formatMoney(outstanding, booking.currency)} at the property when you arrive.
                  Nothing is paid online for a hotel stay.
                </p>
              ) : onlinePayments ? (
                <PayBookingForm
                  reference={booking.reference}
                  amount={formatMoney(charge.amountMinor, booking.currency)}
                  kind={charge.kind}
                  balanceAfter={
                    charge.kind === "deposit"
                      ? formatMoney(outstanding - charge.amountMinor, booking.currency)
                      : undefined
                  }
                />
              ) : (
                <p className="mt-5 text-sm leading-relaxed">
                  Call or WhatsApp{" "}
                  <a href={site.contact.phoneHref} className="tnum whitespace-nowrap font-semibold underline underline-offset-4">{site.contact.phone}</a>{" "}
                  for payment instructions, and give your reference,{" "}
                  <span className="tnum whitespace-nowrap font-semibold">{booking.reference}</span>.
                </p>
              )
            ) : null}

            {booking.serviceType === "VEHICLE" ? (
              <div className="mt-6 border-t border-[var(--line-strong)] pt-6">
                <p>
                  <span>
                    <span className="block font-semibold">Hire agreement</span>
                    <span className="mt-1 block text-sm leading-relaxed text-[var(--ink-muted)]">
                      {booking.agreement
                        ? `Signed by ${booking.agreement.signedName} on ${new Intl.DateTimeFormat(
                            "en-GB",
                            { dateStyle: "medium", timeZone: "UTC" },
                          ).format(booking.agreement.signedAt)}.`
                        : "Please read and sign this before you collect the vehicle."}
                    </span>
                  </span>
                </p>
                <Button
                  href={`/account/bookings/${booking.reference}/agreement`}
                  variant={booking.agreement ? "quiet" : "outline"}
                  size="sm"
                  className="mt-3"
                >
                  {booking.agreement ? "View the agreement" : "Read and sign"}
                </Button>
              </div>
            ) : null}

            {vehicle?.driverPerDayMinor ? (
              <div className="mt-5">
                <AddDriver
                  reference={booking.reference}
                  perDay={formatMoney(vehicle.driverPerDayMinor, booking.currency)}
                  days={hireDays}
                  total={formatMoney(vehicle.driverPerDayMinor * hireDays, booking.currency)}
                />
              </div>
            ) : null}

            {outstanding === 0 ? (
              <p className="mt-5 text-sm leading-relaxed">
                Paid in full. Nothing more to pay.
              </p>
            ) : null}

            {outstanding > 0 && !payable ? (
              <p className="mt-5 text-sm leading-relaxed text-[var(--ink-muted)]">
                This booking can&rsquo;t be paid online any more. If you still owe something, call{" "}
                <a href={site.contact.phoneHref} className="tnum whitespace-nowrap font-semibold underline underline-offset-4">{site.contact.phone}</a>{" "}
                and give your reference, <span className="tnum whitespace-nowrap font-semibold">{booking.reference}</span>.
              </p>
            ) : null}
          </div>

          {/* A completed trip earns the review form; one review per booking. */}
          {booking.status === "COMPLETED" && !booking.review ? (
            <ReviewForm reference={booking.reference} />
          ) : null}

          {booking.review ? (
            <p className="leading-relaxed text-[var(--ink-muted)]">
              You gave this {booking.review.rating} out of 5.{" "}
              {booking.review.status === "PUBLISHED"
                ? "Your review is live on the listing."
                : "We read every review before it goes on the listing."}
            </p>
          ) : null}

          {isCancellable(booking.status) ? (
            <CancelBookingForm reference={booking.reference} />
          ) : (
            <p className="leading-relaxed text-[var(--ink-muted)]">
              This booking can&rsquo;t be cancelled online any more.{" "}
              <Link href="/contact" className="link-draw font-medium text-[var(--ink)]">
                Contact us
              </Link>{" "}
              if something needs to change.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
