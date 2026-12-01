import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { db } from "@/lib/db";
import {
  daysBetween, dateChangeStage, FLEXIBILITY_LABEL, journeys, longDate, supplierRequestText, TIME_OF_DAY_LABEL, type ChangeRate, type DateChangeStage,
} from "@/lib/date-change-rules";
import { detailsOf, quoteOf } from "@/lib/date-changes";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { pricingProblem } from "@/lib/flight-shop-rules";
import { formatQuoteMoney } from "@/lib/quote-rules";
import { ticketingFunding, type TicketingFile } from "@/lib/ticketing";
import { cn } from "@/lib/utils";
import { CompleteForm, DeclineForm, QuoteForm, SupplierRequest } from "./date-change-desk";
import type { SegmentDraft } from "./ticketing-forms";
import { DeadlineChip, FlightCard } from "./ticketing-ui";

const STAGE_TEXT: Record<DateChangeStage, string> = {
  CHECKING: "Ask the supplier, then send the price", PRICE_READY: "Price sent · waiting for the client", PRICE_EXPIRED: "Price expired · requote",
  AWAITING_PAYMENT: "Approved · waiting for payment", PAID: "Paid · have the supplier reissue", DONE: "Completed", DECLINED: "Declined", WITHDRAWN: "Withdrawn by the client",
};
const fullName = (p: { title: string; givenNames: string; surname: string }) => `${p.title ? `${p.title} ` : ""}${p.givenNames} ${p.surname}`.toUpperCase();
const kigaliInput = (date: Date) => new Date(date.getTime() + 2 * 3_600_000).toISOString().slice(0, 16);
const Step = ({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) => (
  <section className="grid gap-3 sm:grid-cols-[2rem_1fr]">
    <span className={cn("grid size-7 place-items-center rounded-full text-xs font-bold", done ? "bg-forest-800 text-bone-50" : "bg-sun-500 text-forest-950")}>{n}</span>
    <div className="min-w-0 space-y-3"><h4 className="font-semibold">{title}</h4>{children}</div>
  </section>
);

/** One date change on the desk: what was asked, the supplier request, the price, payment and completion. */
export async function DeskDateChange({ file, request, version, reference, canEdit, enquiriesBase }: {
  file: TicketingFile; request: TicketingFile["requests"][number]; version: number; reference: string; canEdit: boolean; enquiriesBase: string;
}) {
  const d = detailsOf(request)!;
  const quote = quoteOf(request);
  const [payment, settings] = await Promise.all([
    request.paymentEnquiryId ? db.enquiry.findUnique({ where: { id: request.paymentEnquiryId }, select: { reference: true } }) : null,
    db.siteSettings.findUnique({ where: { id: 1 }, select: { flightUsdRwf: true, flightRateSetAt: true, flightFxBufferPercent: true, flightFeeRwf: true } }),
  ]);
  const paid = request.paymentEnquiryId ? (await ticketingFunding(db, request.paymentEnquiryId)).funded : false;
  const stage = dateChangeStage({ status: request.status, quote }, paid);
  const now = new Date();
  const rate: ChangeRate | null = settings?.flightUsdRwf && settings.flightRateSetAt && !pricingProblem({ usdRwf: settings.flightUsdRwf, rateSetAt: settings.flightRateSetAt }, now)
    ? { usdRwf: settings.flightUsdRwf, bufferPercent: settings.flightFxBufferPercent } : null;
  const option = file.options.find((o) => o.selected);
  const journey = option ? journeys(option.segments)[d.journey] : undefined;
  const travellers = file.passengers.filter((p) => request.passengerIds.includes(p.id));
  const head = { reference, version, requestId: request.id };
  const leavesIn = journey ? daysBetween(todayInRwanda(now), journey.departDate) : null;
  const open = ["REQUESTED", "QUOTED", "APPROVED"].includes(request.status);
  const asText = supplierRequestText({
    partner: file.partner, orderId: file.externalOrderId, pnr: file.pnr, details: d,
    travellers: travellers.map((p) => ({ name: fullName(p), ticketNumber: p.ticketNumber })), segments: journey?.segments ?? [],
  });
  // Starting point for the new flights: the current ones moved to the requested date, same times.
  const proposed: SegmentDraft[] = (quote?.segments ?? journey?.segments.map((s) => {
    const shift = daysBetween(journey.departDate, d.newDate);
    const move = (local: string) => { const day = new Date(`${local.slice(0, 10)}T00:00:00Z`); day.setUTCDate(day.getUTCDate() + shift); return `${day.toISOString().slice(0, 10)}${local.slice(10)}`; };
    return { ...s, departLocal: move(s.departLocal), arriveLocal: move(s.arriveLocal) };
  }) ?? []).map((s) => ({ airline: s.airline, flightNumber: s.flightNumber, origin: s.origin, destination: s.destination, departLocal: s.departLocal, arriveLocal: s.arriveLocal, cabin: s.cabin, bookingClass: s.bookingClass, terminal: s.terminal }));

  return (
    <article className={cn("rounded-2xl border bg-white", d.urgent && open ? "border-[#9b2c1f]" : "border-[var(--line-strong)]")}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] p-4">
        <div className="space-y-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            #{request.number} · Date change · {d.label}
            {d.urgent && open && <Badge tone="clay"><TriangleAlert className="mr-1 inline size-3.5" aria-hidden />Urgent</Badge>}
          </p>
          <p className="flex flex-wrap items-center gap-2 text-[15px]">
            {longDate(d.originalDate)}<ArrowRight className="size-4 text-[var(--ink-muted)]" aria-label="to" /><strong>{longDate(d.newDate)}</strong>
            <span className="text-sm text-[var(--ink-muted)]">· {FLEXIBILITY_LABEL[d.flexibility]} · {TIME_OF_DAY_LABEL[d.timeOfDay]}</span>
          </p>
          <p className="text-sm text-[var(--ink-muted)]">
            {travellers.map(fullName).join(", ")} · {request.origin === "CLIENT" ? "asked online" : "logged by the desk"} {request.createdAt.toLocaleDateString("en-GB", { timeZone: "Africa/Kigali" })}
            {open && leavesIn !== null && leavesIn >= 0 ? ` · current flight leaves ${leavesIn === 0 ? "today" : leavesIn === 1 ? "tomorrow" : `in ${leavesIn} days`}` : ""}
          </p>
          {d.note && <p className="text-sm">Client&apos;s note: {d.note}</p>}
          {option?.changeRule && <p className="text-sm text-[var(--ink-muted)]">Fare rule: {option.changeRule}</p>}
        </div>
        <Badge tone={stage === "PAID" || stage === "PRICE_EXPIRED" ? "sun" : open ? "outline" : "neutral"}>{STAGE_TEXT[stage]}</Badge>
      </header>

      <div className="space-y-6 p-4">
        {request.status === "REJECTED" && request.resolution && <p className="text-sm">Reason given: {request.resolution}</p>}
        {request.status === "COMPLETED" && <p className="text-sm">{request.resolution} {request.partnerEvidence && <span className="text-[var(--ink-muted)]">Evidence: {request.partnerEvidence}</span>}</p>}

        {quote && (
          <div className="grid gap-4 rounded-xl bg-[var(--paper-raised)] p-4 lg:grid-cols-[1fr_16rem]">
            <div className="space-y-2">
              <p className="text-sm font-semibold">Price {quote.round > 1 ? `(round ${quote.round}) ` : ""}sent {new Date(quote.quotedAt).toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "short" })}</p>
              {quote.segments.map((s, i) => <FlightCard key={i} segment={s} />)}
            </div>
            <div className="space-y-2 text-sm">
              {quote.lines.map((l) => <p key={l.kind} className="flex justify-between gap-2"><span className="text-[var(--ink-muted)]">{l.label}</span><span className="tabular-nums">{formatQuoteMoney(l.amountMinor, "RWF")}</span></p>)}
              <p className="flex justify-between gap-2 border-t border-[var(--line)] pt-2 font-semibold"><span>Total</span><span className="tabular-nums">{formatQuoteMoney(quote.totalMinor, "RWF")}</span></p>
              <p className="text-xs text-[var(--ink-muted)]">Supplier: {formatQuoteMoney(quote.supplierChangeFeeMinor, quote.supplierCurrency)} fee + {formatQuoteMoney(quote.supplierFareDifferenceMinor, quote.supplierCurrency)} difference{quote.rate ? ` at ${quote.rate.usdRwf} + ${quote.rate.bufferPercent}%` : ""}</p>
              {open && !paid && <p>Holds <DeadlineChip deadline={new Date(quote.validUntil)} /></p>}
              <p>{quote.acceptedAt ? `Approved by ${quote.acceptedName} ${new Date(quote.acceptedAt).toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "short" })}` : "Not approved yet"}</p>
              {payment && <p>Payment case <Link href={`${enquiriesBase}/${payment.reference}`} className="underline">{payment.reference}</Link> · {paid ? <strong className="text-forest-800">paid</strong> : "unpaid"}</p>}
            </div>
          </div>
        )}

        {canEdit && open && (
          <>
            {["REQUESTED", "QUOTED"].includes(request.status) && !paid && (
              <>
                <Step n={1} title="Ask the supplier for a price" done={!!d.askedSupplierAt}>
                  {quote ? (
                    <details><summary className="cursor-pointer text-sm underline">Show the request sent{d.supplierCase ? ` (case ${d.supplierCase})` : ""}</summary><div className="mt-3">
                      <SupplierRequest head={head} subject={asText.subject} body={asText.body} askedAt={d.askedSupplierAt ?? null} supplierCase={d.supplierCase ?? ""} />
                    </div></details>
                  ) : <SupplierRequest head={head} subject={asText.subject} body={asText.body} askedAt={d.askedSupplierAt ?? null} supplierCase={d.supplierCase ?? ""} />}
                </Step>
                <Step n={2} title={quote ? "Send a new price" : "Send the price to the client"} done={!!quote}>
                  {quote && stage !== "PRICE_EXPIRED" ? (
                    <details><summary className="cursor-pointer text-sm underline">The supplier changed the price or flights</summary><div className="mt-3">
                      <QuoteForm head={head} initialSegments={proposed} defaultServiceFee={settings?.flightFeeRwf ? settings.flightFeeRwf * travellers.length : 0} defaultValidUntil={kigaliInput(new Date(now.getTime() + 6 * 3_600_000))} rate={rate} replacing />
                    </div></details>
                  ) : (
                    <QuoteForm head={head} initialSegments={proposed} defaultServiceFee={settings?.flightFeeRwf ? settings.flightFeeRwf * travellers.length : 0} defaultValidUntil={kigaliInput(new Date(now.getTime() + 6 * 3_600_000))} rate={rate} replacing={!!quote} />
                  )}
                </Step>
              </>
            )}
            {request.status === "APPROVED" && (
              <Step n={3} title="Have the supplier reissue, then complete">
                <p className="text-sm text-[var(--ink-muted)]">{quote?.totalMinor ? "The client has paid." : "The client approved a change at no charge."} Tell the supplier to process the exchange you priced, then record what they issued. The client gets the new itinerary by email.</p>
                <CompleteForm head={head} travellers={travellers.map((p) => ({ id: p.id, name: fullName(p), ticket: p.ticketNumber }))} initialSegments={proposed} />
              </Step>
            )}
            <DeclineForm head={head} paid={paid} />
          </>
        )}
      </div>
    </article>
  );
}
