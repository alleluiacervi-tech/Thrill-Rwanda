"use server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { requireEnquiryStaff } from "@/lib/enquiry-access";
import { FxportError, FxportProvider } from "@/lib/fxport/client";
import { fxportConfig } from "@/lib/fxport/config";
import { factorFor } from "@/lib/fxport/mapping";
import { readTicketingFile } from "@/lib/ticketing";

export type RefundQuoteState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "ok"; refund: string; expiresAt: string; quoteId: string };

/**
 * Asks FX-Port what the airline would refund if this ticket were cancelled now.
 * Read-only: nothing is cancelled. The quote lasts about an hour; confirming a
 * cancellation stays a deliberate step in FX-Port, after the client agrees.
 */
export async function quoteFxportRefund(_: RefundQuoteState, form: FormData): Promise<RefundQuoteState> {
  const actor = await requireEnquiryStaff();
  const reference = z.string().min(1).max(80).safeParse(form.get("reference"));
  if (!reference.success) return { status: "error", message: "Unknown file." };
  const data = await readTicketingFile(actor.id, reference.data);
  const file = data?.file;
  if (!data?.canEdit || !file || file.externalProvider !== "FXPORT" || !file.externalOrderId) return { status: "error", message: "This file has no FX-Port booking to quote." };
  if (!["ISSUED", "CLOSED"].includes(file.status)) return { status: "error", message: "A refund quote is available once the ticket is issued." };
  const config = fxportConfig();
  if (!config.ok) return { status: "error", message: config.message };
  const fx = new FxportProvider(config);
  try {
    const booking = await fx.booking(file.externalOrderId);
    const orderId = booking.orderId ?? file.externalOrderId;
    if (!orderId.startsWith("ord_")) return { status: "error", message: "FX-Port quotes refunds only for tickets from its Duffel supplier. Ask FX-Port for this one." };
    const quote = await fx.quoteCancellation(orderId);
    const refund = new Intl.NumberFormat("en-GB", { style: "currency", currency: quote.currency, maximumFractionDigits: factorFor(quote.currency) === 1 ? 0 : 2 })
      .format(quote.refundMinor / factorFor(quote.currency));
    await logActivity(actor.id, { action: "ticketing.refund_quote", area: "Enquiries", target: reference.data, summary: `FX-Port refund quote for ${reference.data}: ${refund}` });
    return { status: "ok", refund, expiresAt: quote.expiresAt, quoteId: quote.id };
  } catch (error) {
    if (error instanceof FxportError) return { status: "error", message: error.status === 422 || error.status === 400 ? "The airline does not allow a refund quote for this ticket. Ask FX-Port." : "FX-Port did not answer. Try again in a minute." };
    throw error;
  }
}
