import { documentDeadline } from "@/lib/document-access";
import { currentPhotos } from "@/lib/photo-updates";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { AgreementText } from "@/components/booking/agreement-text";
import { CheckoutForm, type CheckoutMode } from "@/components/booking/checkout-form";
import { agreementForBooking } from "@/lib/agreement-booking";
import { DOCUMENT_ACCEPT, DOCUMENT_LABELS, requiredDocuments } from "@/lib/booking-documents";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { dayCount } from "@/lib/booking";
import { resolveBookingSubjectDetails } from "@/lib/booking-display";
import { bookingExtras, transferPriceLines } from "@/lib/booking-extras";
import { tourIncludes } from "@/lib/content";
import { db } from "@/lib/db";
import { nextCharge, quotedDepositPercent, quotedInstalments } from "@/lib/deposit";
import { PaymentPlan } from "@/components/booking/payment-plan";
import { CHECKOUT_STATUSES } from "@/lib/payments";
import { bookingPaymentAvailability } from "@/lib/collections/checkout";
import { requireUser } from "@/lib/session";
import { getSiteSettings } from "@/lib/settings";
import { formatDateRange, formatMoney, toDateInput } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Confirm your booking",
  robots: { index: false, follow: false },
};

/** The listing's photo and what the price includes, for the order summary. */
async function summaryExtras(serviceType: string, resourceId: string) {
  if (serviceType === "TOUR") {
    const t = await db.tour.findUnique({ where: { id: resourceId }, select: { slug: true, images: true, inclusions: true } });
    // The trip's own inclusions; the generic list only for older offers that set none.
    return { image: t ? currentPhotos(t.slug, t.images)[0] : undefined, includes: t?.inclusions.length ? t.inclusions : tourIncludes };
  }
  if (serviceType === "ROOM") {
    const r = await db.room.findUnique({
      where: { id: resourceId },
      select: { images: true, hotel: { select: { images: true, amenities: true } } },
    });
    return { image: r?.images[0] ?? r?.hotel.images[0], includes: r?.hotel.amenities ?? [] };
  }
  if (serviceType === "VEHICLE") {
    const v = await db.vehicle.findUnique({ where: { id: resourceId }, select: { images: true, features: true } });
    return { image: v?.images[0], includes: v?.features ?? [] };
  }
  return { image: undefined, includes: [] as string[] };
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const user = await requireUser(`/checkout/${reference}`);

  const booking = await db.booking.findFirst({
    where: { reference, customerId: user.id },
    include: {
      payments: { where: { status: "SUCCEEDED" }, select: { amountMinor: true } },
      agreement: { select: { id: true } },
      // Never the file bytes here, only what the form needs to show.
      documents: { select: { id: true, kind: true, fileName: true, uploadedAt: true, expiresAt: true } },
    },
  });
  if (!booking) notFound();

  // Once money has moved, or the booking has ended, the booking page takes over.
  const paid = booking.payments.reduce((s, p) => s + p.amountMinor, 0);
  const open = (CHECKOUT_STATUSES as readonly string[]).includes(booking.status);
  if (paid > 0 || !open) redirect(`/account/bookings/${reference}`);

  const [subjects, extras, settings] = await Promise.all([
    resolveBookingSubjectDetails([booking]),
    summaryExtras(booking.serviceType, booking.resourceId),
    getSiteSettings(),
  ]);
  const subject = subjects.get(booking.resourceId);

  const details = (booking.details ?? {}) as {
    ratePerPersonMinor?: number;
    driverTotalMinor?: number;
  };
  const charge = nextCharge(
    booking.totalMinor,
    0,
    quotedDepositPercent(booking.details, settings.depositPercent),
    booking.currency,
    quotedInstalments(booking.details),
  );
  const amount = formatMoney(charge.amountMinor, booking.currency);
  // Online needs the gateway set up and the admin's switch on for this service.
  const online = await bookingPaymentAvailability(booking, paid);
  // Hotels are never paid online; everything else is, once the gateway is on.
  const mode: CheckoutMode =
    booking.serviceType === "ROOM" ? "property" : online ? "online" : "phone";

  // Car hire signs the agreement here, unless it was signed already.
  const documentPolicy = await db.operationsPolicy.findUnique({ where: { id: 1 } });
  const agreement =
    booking.serviceType === "VEHICLE" && !booking.agreement
      ? await agreementForBooking(booking.id)
      : null;

  const transfer = (booking.details as { transfer?: { time?: string } } | null)?.transfer;
  const when = transfer
    ? `${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(booking.startDate)}${transfer.time ? ` at ${transfer.time}` : ""}`
    : formatDateRange(booking.startDate, booking.endDate);

  // The priced lines, mirroring how the server worked out the total.
  const days = dayCount(booking.startDate, booking.endDate);
  const driver = details.driverTotalMinor ?? 0;
  const base = booking.totalMinor - driver;
  const perHead = booking.serviceType === "TOUR" || booking.serviceType === "TRANSFER";
  const unitCount = perHead ? booking.guests : days;
  const unitWord =
    booking.serviceType === "TRANSFER"
      ? booking.guests === 1 ? "passenger" : "passengers"
      : booking.serviceType === "TOUR"
      ? booking.guests === 1 ? "guest" : "guests"
      : booking.serviceType === "ROOM"
        ? days === 1 ? "night" : "nights"
        : days === 1 ? "day" : "days";
  // Zone-priced transfers are per vehicle, not per head.
  const transferLines = transferPriceLines(booking.details);
  const lines = transferLines
    ? transferLines.map((l) => ({ label: l.label, value: formatMoney(l.minor, booking.currency) }))
    : [
        {
          label: `${formatMoney(Math.round(base / Math.max(1, unitCount)), booking.currency)} × ${unitCount} ${unitWord}`,
          value: formatMoney(base, booking.currency),
        },
        ...(driver ? [{ label: "Driver", value: formatMoney(driver, booking.currency) }] : []),
      ];

  return (
    <PageShell>
      <Container wide className="py-12 lg:py-16">
        <h1 className="text-display-sm">Confirm your booking</h1>
        <p className="mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
          Your dates are held while you finish. Check the summary, then agree to the terms.
        </p>

        <div className="mt-10 grid gap-x-16 gap-y-12 lg:mt-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
          <CheckoutForm
            reference={booking.reference}
            mode={mode}
            agreement={agreement ? <AgreementText body={agreement.body} /> : undefined}
            documents={
              booking.serviceType === "VEHICLE"
                ? requiredDocuments(booking.details).map((kind) => {
                    const have = documentPolicy?.documentsEnabled ? booking.documents.find((d) => d.kind === kind && documentDeadline(d.uploadedAt, d.expiresAt, documentPolicy.documentDays) > new Date()) : undefined;
                    return {
                      kind,
                      ...DOCUMENT_LABELS[kind],
                      uploaded: have ? { id: have.id, fileName: have.fileName } : undefined,
                    };
                  })
                : []
            }
            documentNotice={documentPolicy?.documentsEnabled ? `${documentPolicy.documentPurpose} Maximum retention: ${documentPolicy.documentDays} days from upload. Copies are restricted to you, the approved booking provider and administrators. Expired files cannot be downloaded; contact support about deletion.` : undefined}
            documentAccept={DOCUMENT_ACCEPT}
            buttonLabel={
              mode === "property"
                ? "Confirm booking"
                : mode === "phone"
                  ? "Confirm booking request"
                  : charge.kind === "deposit"
                  ? `Confirm and pay ${amount} deposit`
                  : `Confirm and pay ${amount}`
            }
            note={
              mode !== "property" && charge.kind === "deposit"
                ? `You pay the remaining ${formatMoney(booking.totalMinor - charge.amountMinor, booking.currency)} later, from your booking page.`
                : undefined
            }
          />

          {/* On a phone the summary comes first: people check what they are agreeing to before they agree. */}
          <aside className="order-first min-w-0 bg-[var(--paper-sunken)] lg:sticky lg:top-28 lg:order-none">
            {extras.image ? (
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image src={extras.image} alt="" fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
              </div>
            ) : null}
            <div className="p-6 sm:p-8">
            <h2 className="text-2xl leading-tight sm:text-[1.75rem]">{subject?.title ?? "Your booking"}</h2>
            <p className="tnum mt-3 leading-relaxed">
              {when}
              {subject?.place ? `, ${subject.place}` : ""}
            </p>
            <p className="tnum text-sm text-[var(--ink-muted)]">Reference {booking.reference}</p>

            <dl className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line-strong)]">
              {bookingExtras(booking.details).map((e) => (
                <div key={e.key} className="flex justify-between gap-4 py-3">
                  <dt className="text-[var(--ink-muted)]">{e.label}</dt>
                  <dd className="text-right font-medium">{e.value}</dd>
                </div>
              ))}
              {lines.map((l) => (
                <div key={l.label} className="tnum flex justify-between gap-4 py-3">
                  <dt className="text-[var(--ink-muted)]">{l.label}</dt>
                  <dd>{l.value}</dd>
                </div>
              ))}
              <div className="tnum flex justify-between gap-4 py-3 text-lg font-semibold">
                <dt>Total</dt>
                <dd>{formatMoney(booking.totalMinor, booking.currency)}</dd>
              </div>
              {mode !== "property" && charge.kind === "deposit" ? (
                <div className="tnum flex justify-between gap-4 py-3">
                  <dt className="text-[var(--ink-muted)]">Deposit to pay now</dt>
                  <dd className="font-medium">{amount}</dd>
                </div>
              ) : null}
            </dl>
            {mode !== "property" && charge.kind === "deposit" ? (
              <PaymentPlan
                totalMinor={booking.totalMinor}
                percent={quotedDepositPercent(booking.details, settings.depositPercent)}
                currency={booking.currency}
                instalments={quotedInstalments(booking.details)}
                startDate={toDateInput(booking.startDate)}
                bookedOn={toDateInput(booking.createdAt)}
              />
            ) : null}

            {extras.includes.length ? (
              <>
                <h3 className="mt-7 text-lg">What&rsquo;s included</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed text-[var(--ink-muted)] marker:text-forest-500">
                  {extras.includes.slice(0, 8).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : null}
            </div>
          </aside>
        </div>
      </Container>
    </PageShell>
  );
}
