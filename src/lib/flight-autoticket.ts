import "server-only";
import { progressFxportBooking, releaseExpiredFxportHold } from "@/lib/ticketing-fxport";
import { FxportError } from "@/lib/fxport/client";
import { OPEN_COLLECTIONS } from "@/lib/collections/rules";
import { db } from "@/lib/db";
import { DuffelError } from "@/lib/duffel/client";
import { advanceTicketing, deliverItinerary, ticketingFunding } from "@/lib/ticketing";
import { bookWithDuffel, payHeldBooking, refreshDuffelTickets } from "@/lib/ticketing-duffel";
import { TicketingError } from "@/lib/ticketing-rules";

/**
 * Carries online bookings from verified payment to e-ticket, unattended.
 *
 * Each step is the desk's own (same checks, same records, acting as the
 * booking's desk owner): funds verified → ready to ticket → book or pay the
 * hold with Duffel → ticket numbers → itinerary emailed. Any refusal stops the
 * file for the desk with the reason; nothing is retried blindly, because a
 * second attempt could buy a second ticket.
 */

/** Marks a file the worker has handed to the desk; it never touches it again. */
export const NEEDS_DESK = "NEEDS_DESK";

export type AutoTicketResult = { checked: number; ticketed: number; delivered: number; stopped: number };

const file = (enquiryId: string) =>
  db.flightTicketing.findUniqueOrThrow({
    where: { enquiryId },
    select: { id: true, status: true, version: true, externalProvider: true, externalStatus: true, externalOrderId: true, externalAttemptAt: true, deliveredAt: true },
  });

export async function runOnlineTicketing(): Promise<AutoTicketResult> {
  const result: AutoTicketResult = { checked: 0, ticketed: 0, delivered: 0, stopped: 0 };
  const now = new Date();
  const stale = new Date(now.getTime() - 5 * 60_000);
  const open = await db.flightTicketing.findMany({
    where: {
      enquiry: { source: "ONLINE" },
      OR: [
        { status: "READY_TO_TICKET", OR: [{ externalStatus: null }, { externalStatus: "HELD" }] },
        {
          status: "AWAITING_PAYMENT",
          AND: [
            { OR: [{ externalStatus: null }, { externalStatus: "HELD" }] },
            { OR: [
              { enquiry: { financialCase: { OR: [
                { paymentInvoice: { attempts: { some: { status: "SUCCESSFUL" } } } },
                { entries: { some: { kind: "RECEIPT" } } },
              ] } } },
              { externalProvider: "FXPORT", externalStatus: "HELD", ticketTimeLimit: { lte: now },
                enquiry: { financialCase: { paymentInvoice: { attempts: { none: { status: { in: OPEN_COLLECTIONS } } } } } } },
            ] },
          ],
        },
        { status: "TICKETING", externalStatus: "BOOKED" },
        { status: { in: ["AWAITING_PAYMENT", "READY_TO_TICKET"] }, externalProvider: "FXPORT",
          externalStatus: { in: ["HOLD_ATTEMPTING", "RELEASE_ATTEMPTING", "ATTEMPTING"] }, externalAttemptAt: { lt: stale },
          enquiry: { activities: { none: { kind: "ONLINE_TICKETING_STOPPED" } } } },
        { status: "READY_TO_TICKET", externalStatus: "BOOKED", externalProvider: "FXPORT" },
        { status: "ISSUED", deliveredAt: null, NOT: { externalStatus: NEEDS_DESK } },
      ],
    },
    select: { enquiryId: true, enquiry: { select: { reference: true, ownerId: true } } },
    orderBy: { updatedAt: "asc" },
    take: 25,
  });

  const startedAt = Date.now();
  for (const row of open) {
    if (Date.now() - startedAt > 100_000) break;
    const { reference, ownerId } = row.enquiry;
    if (!ownerId) continue;
    result.checked++;
    try {
      let current = await file(row.enquiryId);
      if (current.externalProvider === "FXPORT" && ["ATTEMPTING", "HOLD_ATTEMPTING", "RELEASE_ATTEMPTING"].includes(current.externalStatus ?? "")) {
        if (current.externalAttemptAt && current.externalAttemptAt < stale) throw new TicketingError("Reconcile the last FX-Port request in the supplier dashboard before taking further action.");
        continue;
      }
      if (current.status === "AWAITING_PAYMENT") {
        if (!(await ticketingFunding(db, row.enquiryId)).funded) {
          if (current.externalProvider === "FXPORT" && current.externalStatus === "HELD") await releaseExpiredFxportHold(ownerId, reference);
          continue;
        }
        try {
          await advanceTicketing(ownerId, { reference, version: current.version, move: { to: "READY_TO_TICKET" } });
        } catch (error) {
          if (error instanceof TicketingError && (await file(row.enquiryId)).version !== current.version) continue;
          throw error;
        }
        current = await file(row.enquiryId);
      }
      if (current.externalProvider === "FXPORT" && ["READY_TO_TICKET", "TICKETING"].includes(current.status)) {
        if (await progressFxportBooking(ownerId, reference)) result.ticketed++;
        current = await file(row.enquiryId);
      } else if (current.status === "READY_TO_TICKET") {
        const outcome = current.externalStatus === "HELD"
          ? await payHeldBooking(ownerId, { reference, version: current.version })
          : await bookWithDuffel(ownerId, { reference, version: current.version });
        if (outcome.issued) result.ticketed++;
        current = await file(row.enquiryId);
      } else if (current.status === "TICKETING" && current.externalOrderId) {
        // Some airlines issue the ticket numbers a little after the booking.
        if ((await refreshDuffelTickets(ownerId, { reference })).issued) result.ticketed++;
        current = await file(row.enquiryId);
      }
      if (current.status === "ISSUED" && !current.deliveredAt) {
        await deliverItinerary(ownerId, { reference, version: current.version, channel: "EMAIL" });
        result.delivered++;
      }
    } catch (error) {
      if (!(error instanceof TicketingError || error instanceof DuffelError || error instanceof FxportError)) throw error;
      const latest = await file(row.enquiryId);
      if (latest.status === "ISSUED" && latest.deliveredAt) continue;
      await stopForDesk(row.enquiryId, ownerId, error.message, latest.version);
      result.stopped++;
    }
  }
  return result;
}

/** Hands the file to the desk with the reason, once, and tells them. */
async function stopForDesk(enquiryId: string, ownerId: string, reason: string, version: number) {
  await db.$transaction(async (tx) => {
    const current = await tx.flightTicketing.findUniqueOrThrow({ where: { enquiryId }, select: { id: true, externalStatus: true } });
    const updated = await tx.flightTicketing.updateMany({ where: { id: current.id, version }, data: {
      externalStatus: current.externalStatus === "ATTEMPTING" ? "ATTEMPTING" : NEEDS_DESK, version: { increment: 1 },
    } });
    if (!updated.count || await tx.enquiryActivity.findFirst({ where: { enquiryId, kind: "ONLINE_TICKETING_STOPPED" } })) return;
    await tx.enquiryActivity.create({
      data: { enquiryId, actorId: ownerId, kind: "ONLINE_TICKETING_STOPPED", body: `Online ticketing stopped for the desk: ${reason}`, changes: {} },
    });
    const staff = await tx.user.findMany({ where: { isActive: true, OR: [{ role: "ADMIN" }, { id: ownerId }] }, select: { id: true } });
    await tx.notificationJob.createMany({
      data: staff.map((user) => ({ enquiryId, dedupeKey: `${enquiryId}:online-stop:${user.id}`, kind: "STAFF_ALERT", channel: "IN_APP", recipientId: user.id })),
      skipDuplicates: true,
    });
  });
}
