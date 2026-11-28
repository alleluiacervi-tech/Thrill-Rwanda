"use server";

import { requireAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { FxportProvider } from "@/lib/fxport/client";
import { fxportConfig, selectedFlightProvider } from "@/lib/fxport/config";
import { fxReferenceParts } from "@/lib/fxport/mapping";

export async function testFxportBooking(offerId: string, _previous: string, form: FormData): Promise<string> {
  const admin = await requireAdmin("/admin/fares");
  const config = fxportConfig();
  const ref = fxReferenceParts(offerId);
  if (!config.ok || config.mode !== "sandbox" || selectedFlightProvider() !== "fxport" || !ref) return "Sandbox connection required.";
  const provider = new FxportProvider(config);
  const entityId = `fxport:sandbox:${ref.search_id}:${ref.offer_id}`;
  const mode = form.get("operation");

  try {
    const order = await db.operationsAudit.findFirst({ where: { entityId, action: "FXPORT_SANDBOX_BOOKED" }, orderBy: { createdAt: "desc" } });
    const record = order?.changes as { id?: string; hold?: boolean } | undefined;
    if (mode === "check") {
      if (!record?.id) return "No recorded supplier order. If the previous request timed out, reconcile it in FX-Port.";
      const booking = await provider.booking(record.id);
      const tickets = booking.status === "confirmed" ? await provider.tickets(record.id) : null;
      const pdf = tickets?.tickets.length ? await provider.ticketDocument(record.id) : null;
      return `Sandbox PNR ${booking.pnr || "pending"} · ${booking.status}${tickets ? ` · ${tickets.tickets.length} ticket number(s) returned · PDF ${pdf ? "ready" : "pending"}` : ""}`;
    }
    if (mode === "pay" || mode === "cancel") {
      if (!record?.id || !record.hold) return "Create a sandbox hold first.";
      await provider.quoteHold(record.id);
      const claimed = await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended(${entityId}, 0))`;
        if (await tx.operationsAudit.findFirst({ where: { entityId, action: "FXPORT_SANDBOX_HOLD_ATTEMPT" } })) return false;
        await tx.operationsAudit.create({ data: { entityId, actorId: admin.id, action: "FXPORT_SANDBOX_HOLD_ATTEMPT", evidence: "Administrator sandbox test", changes: { mode } } });
        return true;
      });
      if (!claimed) return "This hold already has a recorded payment or cancellation attempt. Check status.";
      if (mode === "pay") await provider.issueHold(record.id);
      else await provider.cancelHold(record.id);
      return mode === "pay" ? "Sandbox hold paid. Check status for the e-ticket." : "Sandbox hold released.";
    }
    if (mode !== "issue" && mode !== "hold") return "Choose a sandbox operation.";
    const fare = await provider.verify(offerId);
    if (!fare || fare.requiresDocumentsReview || fare.passengers.length !== 1 || fare.passengers[0].type !== "adult") return "Use a current fare for one adult without document review.";
    if (mode === "hold" && !fare.holdable) return "This fare supports instant issuance. Choose an offer that supports a hold to test that flow.";
    const claim = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended(${entityId}, 0))`;
      if (await tx.operationsAudit.findFirst({ where: { entityId, action: "FXPORT_SANDBOX_BOOK_ATTEMPT" } })) return null;
      return tx.operationsAudit.create({ data: { entityId, actorId: admin.id, action: "FXPORT_SANDBOX_BOOK_ATTEMPT", evidence: "Administrator sandbox test", changes: { mode } } });
    });
    if (!claim) return "A sandbox booking was already attempted for this offer. Check status or choose a fresh offer.";
    const hold = mode === "hold";
    const booking = await provider.reserve({
      offerId, reference: claim.id, email: "traveller@example.com", phone: "+12025550123",
      travellers: [{
        id: fare.passengers[0].id, kind: "ADULT", gender: "FEMALE", givenNames: "AMINA", surname: "TESTER", dateOfBirth: "1990-03-15",
        nationality: "RW", documentNumber: "TEST123456", documentExpiry: "2037-12-01",
      }],
    }, hold);
    await db.operationsAudit.create({ data: {
      entityId, actorId: admin.id, action: "FXPORT_SANDBOX_BOOKED", evidence: "FX-Port sandbox booking recorded",
      changes: { id: booking.id, pnr: booking.pnr, hold },
    } });
    return `Sandbox PNR ${booking.pnr} · ${hold ? "reservation held" : "issuance requested"}`;
  } catch {
    return "FX-Port did not confirm the sandbox operation. Check the booking status before starting a new test.";
  }
}
