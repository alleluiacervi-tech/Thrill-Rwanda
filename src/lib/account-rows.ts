import type { BookingRow, RequestRow } from "@/components/dashboard/account-ui";
import type { BookingStatus, ServiceType } from "@/generated/prisma/enums";
import { STATUS_LABEL } from "@/lib/booking";
import type { BookingSubject } from "@/lib/booking-display";
import { requestProgress, type EnquiryStatusCode } from "@/lib/request-progress";
import { formatDateRange, formatMoney } from "@/lib/utils";

/** Rows for My account's lists, formatted once so the overview and the full lists read the same. */
export function bookingRow(
  b: { reference: string; serviceType: ServiceType; startDate: Date; endDate: Date; guests: number; status: BookingStatus; totalMinor: number; currency: string },
  subject?: BookingSubject,
): BookingRow {
  const transfer = b.serviceType === "TRANSFER";
  const people = transfer ? ["passenger", "passengers"] : ["guest", "guests"];
  return {
    reference: b.reference,
    title: subject?.title ?? "Booking",
    image: subject?.image,
    // A transfer is one trip on one day.
    dates: transfer ? longDate(b.startDate, "UTC") : formatDateRange(b.startDate, b.endDate),
    party: `${b.guests} ${b.guests === 1 ? people[0] : people[1]}`,
    status: STATUS_LABEL[b.status],
    total: formatMoney(b.totalMinor, b.currency),
  };
}

export function requestRow(r: { reference: string; title: string; status: EnquiryStatusCode; createdAt: Date }): RequestRow {
  const p = requestProgress(r.status);
  return { reference: r.reference, title: r.title, sent: longDate(r.createdAt), label: p.label, waitingOnYou: !p.closed && p.waitingOnYou };
}

export const longDate = (date: Date, timeZone = "Africa/Kigali") =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone }).format(date);
