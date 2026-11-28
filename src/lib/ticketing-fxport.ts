import "server-only";
import { z } from "zod";
import { lockFinance } from "@/lib/finance-registry";
import { OPEN_COLLECTIONS } from "@/lib/collections/rules";
import { db } from "@/lib/db";
import { isFxportProductionApproved } from "@/lib/fxport/approval";
import { FxportError, FxportProvider } from "@/lib/fxport/client";
import { fxportConfig, productionBookingEnabled, selectedFlightProvider } from "@/lib/fxport/config";
import { advanceTicketing, bump, issueTickets, lockFile, note, readTicketingFile, selectedOption, ticketingFunding } from "@/lib/ticketing";
import { ticketNumberSchema, TicketingError } from "@/lib/ticketing-rules";

const bookingMetadata = z.object({ online: z.object({
  mode: z.literal("live"), provider: z.literal("fxport"), genders: z.array(z.enum(["MALE", "FEMALE", "X"])),
}) });
const nameKey = (given: string, surname: string) => (given + "|" + surname).trim().toUpperCase().replace(/[^A-Z|]/g, "");

export async function progressFxportBooking(actorId: string, reference: string) {
  const config = fxportConfig();
  const data = await readTicketingFile(actorId, reference);
  const file = data?.file;
  if (!file || file.externalProvider !== "FXPORT") return false;
  if (!config.ok || config.mode !== "live") throw new TicketingError("FX-Port production credentials are needed to reconcile this booking.");
  const provider = new FxportProvider(config);

  if (file.status === "READY_TO_TICKET" && (!file.externalStatus || file.externalStatus === "HELD")) {
    if (selectedFlightProvider() !== "fxport" || !productionBookingEnabled()) throw new TicketingError("Production booking disabled.");
    const active = await db.siteSettings.findUnique({ where: { id: 1 }, select: { flightOnline: true } });
    if (!active?.flightOnline || !(await isFxportProductionApproved())) throw new TicketingError("Online booking was paused by an administrator.");
    const option = selectedOption(file);
    const metadata = bookingMetadata.safeParse(data.enquiry.details);
    if (option?.source !== "FXPORT" || !option.externalId || !metadata.success || file.passengers.length !== metadata.data.online.genders.length) {
      throw new TicketingError("The desk must verify the accepted FX-Port fare and traveller details.");
    }
    if (option.validUntil <= new Date()) throw new TicketingError("The accepted fare expired before ticketing.");
    const held = file.externalStatus === "HELD";
    const orderId = file.externalOrderId;
    if (held && (!orderId || !file.ticketTimeLimit || file.ticketTimeLimit <= new Date())) throw new TicketingError("The FX-Port hold expired before ticketing.");
    const heldQuote = held && orderId ? await provider.quoteHold(orderId) : null;
    const verified = held ? null : await provider.verify(option.externalId);
    const seats = verified?.passengers.filter(p => p.type).map(p => p.type).sort().join(",");
    const types = file.passengers.map(p => p.kind === "INFANT" ? "infant_without_seat" : p.kind.toLowerCase()).sort().join(",");
    const routeKey = (segments: Pick<(typeof option.segments)[number], "airline" | "flightNumber" | "origin" | "destination" | "departLocal" | "arriveLocal" | "cabin">[]) => JSON.stringify(segments.map(s => [s.airline, s.flightNumber, s.origin, s.destination, s.departLocal, s.arriveLocal, s.cabin]));
    if (held ? !heldQuote || heldQuote.currency !== option.currency || heldQuote.totalMinor !== option.totalMinor : !verified || verified.requiresDocumentsReview || verified.currency !== option.currency || verified.totalMinor !== option.totalMinor || seats !== types ||
        routeKey(verified.option.segments) !== routeKey(option.segments) ||
        verified.baggage !== option.baggage || verified.changeRule !== option.changeRule || verified.refundRule !== option.refundRule) {
      throw new TicketingError("The accepted fare changed or expired. The flight desk must review this payment before ticketing.");
    }
    const balances = await provider.balances();
    if (balances.filter(b => b.currency === option.currency).reduce((total, b) => total + b.availableMinor, 0) < option.totalMinor) {
      throw new TicketingError("FX-Port balance is insufficient for this fare. Finance must review the booking.");
    }
    const claimed = await db.$transaction(async tx => {
      await lockFinance(tx);
      const locked = await lockFile(tx, actorId, reference);
      if (locked.file.version !== file.version || locked.file.externalStatus !== file.externalStatus || locked.file.status !== "READY_TO_TICKET") return false;
      if (!(await ticketingFunding(tx, locked.enquiry.id)).funded) throw new TicketingError("Verified payment is required for airline ticketing.");
      await bump(tx, file.id, { externalStatus: "ATTEMPTING", externalAttemptAt: new Date() });
      await note(tx, locked.enquiry.id, actorId, "TICKETING_FXPORT_ATTEMPT", "Issuance requested from FX-Port.");
      return true;
    });
    if (!claimed) return false;
    try {
      const order = held && orderId
        ? await provider.issueHold(orderId).then(() => ({ id: orderId, pnr: file.pnr }))
        : await provider.reserve({
          offerId: option.externalId, reference, email: data.enquiry.email ?? "", phone: data.enquiry.phone,
          travellers: file.passengers.map((p, position) => ({ ...p, gender: metadata.data.online.genders[position] })),
        }, false);
      await db.flightTicketing.update({ where: { id: file.id }, data: {
        externalStatus: "BOOKED", externalOrderId: order.id, pnr: order.pnr, version: { increment: 1 },
      } });
    } catch (error) {
      if (!(error instanceof FxportError)) throw error;
      throw new TicketingError("FX-Port issuance could not be confirmed. Reconcile this reference against the FX-Port dashboard before any new booking.");
    }
  }

  let current = await db.flightTicketing.findUniqueOrThrow({ where: { id: file.id }, include: { passengers: true } });
  if (current.externalStatus !== "BOOKED" || !current.externalOrderId || !current.pnr) return false;
  if (current.status === "READY_TO_TICKET") {
    try {
      await advanceTicketing(actorId, { reference, version: current.version, move: {
        to: "TICKETING", pnr: current.pnr, partner: "FX-Port", ticketTimeLimit: new Date(Date.now() + 24 * 3_600_000),
      } });
    } catch (error) {
      const latest = await db.flightTicketing.findUniqueOrThrow({ where: { id: file.id } });
      if (latest.version !== current.version) return false;
      throw error;
    }
    current = await db.flightTicketing.findUniqueOrThrow({ where: { id: file.id }, include: { passengers: true } });
  }
  if (current.status !== "TICKETING" || !current.externalOrderId || !current.pnr) return false;
  if (current.ticketTimeLimit && current.ticketTimeLimit <= new Date()) throw new TicketingError("Ticket numbers are still pending in FX-Port. Review the booking with the supplier.");
  let result;
  try {
    result = await provider.tickets(current.externalOrderId);
  } catch (error) {
    if (error instanceof FxportError && (error.status === 404 || error.status === 429 || error.status >= 500)) return false;
    throw error;
  }
  if (["failed", "cancelled", "partial_refund"].includes(result.status)) throw new TicketingError("FX-Port reported a booking status that requires desk review.");
  const matches = current.passengers.map(p => {
    const candidates = result.tickets.filter(t => nameKey(t.givenName, t.surname) === nameKey(p.givenNames, p.surname));
    return candidates.length === 1 ? ticketNumberSchema.safeParse(candidates[0].number) : null;
  });
  if (!matches.length || matches.some(m => !m?.success)) return false;
  const tickets = current.passengers.map((p, i) => ({ passengerId: p.id, ticketNumber: matches[i]!.data! }));
  if (new Set(tickets.map(t => t.ticketNumber)).size !== tickets.length) return false;
  try {
    await issueTickets(actorId, { reference, version: current.version, issue: {
      pnr: current.pnr, partner: "FX-Port", partnerReference: current.externalOrderId,
      evidence: "Passenger e-ticket numbers verified with FX-Port.", tickets,
    } });
  } catch (error) {
    const latest = await db.flightTicketing.findUniqueOrThrow({ where: { id: file.id } });
    if (latest.version !== current.version) return false;
    throw error;
  }
  return true;
}

/** Releases an expired hold only once and only while no collection is pending or funded. */
export async function releaseExpiredFxportHold(actorId: string, reference: string) {
  const config = fxportConfig();
  if (!config.ok || config.mode !== "live") return false;
  const claim = await db.$transaction(async tx => {
    await lockFinance(tx);
    const { file, enquiry } = await lockFile(tx, actorId, reference);
    if (file.externalProvider !== "FXPORT" || file.externalStatus !== "HELD" || !file.externalOrderId ||
        !file.ticketTimeLimit || file.ticketTimeLimit > new Date() || file.status !== "AWAITING_PAYMENT") return null;
    const paid = await ticketingFunding(tx, enquiry.id);
    if (paid.paidMinor > 0) throw new TicketingError("The FX-Port hold expired with a partial payment. Finance must review the payment.");
    const pending = await tx.collectionAttempt.count({
      where: { invoice: { financialCase: { enquiryId: enquiry.id } }, status: { in: [...OPEN_COLLECTIONS, "SUCCESSFUL"] } },
    });
    const bankPending = await tx.receiptAllocation.count({ where: { financialCase: { enquiryId: enquiry.id }, status: "ACTIVE", receipt: { status: "PENDING" } } });
    if (pending || bankPending) return null;
    await bump(tx, file.id, { externalStatus: "RELEASE_ATTEMPTING", externalAttemptAt: new Date() });
    return { orderId: file.externalOrderId, id: file.id, enquiryId: enquiry.id };
  });
  if (!claim) return false;
  await new FxportProvider(config).cancelHold(claim.orderId);
  await db.$transaction(async tx => {
    await bump(tx, claim.id, { externalStatus: "RELEASED", status: "CANCELLED" });
    await note(tx, claim.enquiryId, actorId, "TICKETING_FXPORT_RELEASED", "Expired unpaid reservation released by FX-Port.");
  });
  return true;
}
