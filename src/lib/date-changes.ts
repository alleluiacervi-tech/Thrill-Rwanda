import { createHash, createHmac, randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { clientScope } from "@/lib/client-portal";
import { OPEN_COLLECTIONS } from "@/lib/collections/rules";
import { renderEmail } from "@/lib/email/template";
import { lockFinance } from "@/lib/finance-registry";
import { pricingProblem } from "@/lib/flight-shop-rules";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { canUseEnquiries, isFinance } from "@/lib/enquiry-workflow";
import { quoteContentHash } from "@/lib/quote-render";
import { formatQuoteMoney, type QuoteSnapshot } from "@/lib/quote-rules";
import { buildSite } from "@/lib/site-config";
import { bump, lockFile, note, notifyCase, selectedOption, ticketingFunding, type TicketingFile } from "@/lib/ticketing";
import { isServiceOpen, ticketNumberSchema, TicketingError, type SegmentInput } from "@/lib/ticketing-rules";
import {
  DATE_CHANGE, dateChangeQuoteSchema, dateChangeRequestSchema, dateChangeStage, describeRequest, isUrgent, journeyLabel, journeys,
  longDate, newDateProblems, priceChange, replaceJourney, replacementProblems,
  type DateChangeDetails, type DateChangeQuote, type DateChangeQuoteInput, type DateChangeRequestInput,
} from "@/lib/date-change-rules";

/**
 * Date changes on issued tickets. The supplier has no exchange API, so the
 * desk asks it by hand; everything else runs here: the traveller's request,
 * the desk's price, the traveller's approval with its own payment case, the
 * paid hand-off and the new itinerary. See docs/FLIGHT_DATE_CHANGES.md.
 */

type Tx = Prisma.TransactionClient;
type Request = TicketingFile["requests"][number];

export const DATE_CHANGE_TERMS_VERSION = "date-change-2026-12";
export const DATE_CHANGE_TERMS =
  "I approve this date change at the price shown. The new ticket follows the airline's fare rules. The price holds only until the time shown; if the airline's price changes before the new ticket is issued, the desk contacts me before anything more is charged or refunded.";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const json = (value: unknown) => value as Prisma.InputJsonValue;
export const detailsOf = (request: Pick<Request, "details">) => request.details as DateChangeDetails | null;
export const quoteOf = (request: Pick<Request, "quote">) => request.quote as DateChangeQuote | null;
const tripHref = (reference: string) => `/account/enquiries/${reference}/trip`;

function segmentsOf(file: Pick<TicketingFile, "options">): (SegmentInput & { id?: string })[] {
  const option = selectedOption(file);
  if (!option) throw new TicketingError("This trip has no chosen fare.");
  return option.segments.map((s) => ({
    airline: s.airline, flightNumber: s.flightNumber, origin: s.origin, destination: s.destination, departLocal: s.departLocal,
    arriveLocal: s.arriveLocal, cabin: s.cabin as SegmentInput["cabin"], bookingClass: s.bookingClass, terminal: s.terminal,
  }));
}

/* ------------------------------------------------------------------ payment links */

function linkToken(requestId: string, round: number) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new TicketingError("Online payment is not available right now. The desk will send payment instructions.");
  return createHmac("sha256", secret).update(`date-change-link:${requestId}:${round}`).digest("base64url");
}

/** The traveller's payment page for an approved, unpaid price that still holds. */
export function payPath(request: Pick<Request, "id" | "status" | "quote" | "paymentEnquiryId">, paid: boolean, now = new Date()) {
  const quote = quoteOf(request);
  if (request.status !== "QUOTED" || !quote?.acceptedAt || !request.paymentEnquiryId || paid || new Date(quote.validUntil) <= now) return null;
  try { return `/pay/${linkToken(request.id, quote.round)}`; } catch { return null; }
}

/** Money in for each date change: verified payments on its own payment case. */
export async function dateChangePayments(requests: Pick<Request, "id" | "kind" | "paymentEnquiryId">[], reader: Pick<Tx, "financialCase"> = db) {
  const paid = new Map<string, boolean>();
  for (const r of requests)
    if (r.kind === DATE_CHANGE && r.paymentEnquiryId) paid.set(r.id, (await ticketingFunding(reader, r.paymentEnquiryId)).funded);
  return paid;
}

async function moneyOnCase(tx: Tx, enquiryId: string) {
  const attempts = await tx.collectionAttempt.count({
    where: { invoice: { financialCase: { enquiryId } }, status: { in: [...OPEN_COLLECTIONS, "SUCCESSFUL"] } },
  });
  const receipts = await tx.financialEntry.count({ where: { financialCase: { enquiryId }, kind: "RECEIPT" } });
  return attempts + receipts > 0;
}

/** Closes a change's payment case that took no money: the link stops working and the case is cancelled. */
async function closePaymentCase(tx: Tx, enquiryId: string, actorId: string, reason: string) {
  await tx.paymentLink.updateMany({ where: { revokedAt: null, invoice: { financialCase: { enquiryId } } }, data: { revokedAt: new Date() } });
  await tx.enquiry.update({ where: { id: enquiryId }, data: { status: "CANCELLED", outcomeReason: reason, version: { increment: 1 } } });
  await tx.enquiryActivity.create({ data: { enquiryId, actorId, kind: "STATUS_CHANGED", body: reason, changes: { to: "CANCELLED" } } });
}

/* ------------------------------------------------------------------ messages */

async function notifyClient(tx: Tx, enquiryId: string, key: string, message: {
  title: string; body: string; email?: { subject: string; heading: string; paragraphs: string[]; details?: [string, string][]; cta?: string };
}) {
  const enquiry = await tx.enquiry.findUniqueOrThrow({
    where: { id: enquiryId },
    select: { reference: true, name: true, email: true, replyChannel: true, clientAccess: { where: { active: true }, select: { userId: true } } },
  });
  const href = tripHref(enquiry.reference);
  if (enquiry.clientAccess.length)
    await tx.notification.createMany({
      data: enquiry.clientAccess.map((a) => ({ userId: a.userId, type: "ticketing.date_change", title: message.title, body: message.body, href, channel: "in_app" })),
    });
  if (message.email && enquiry.email && enquiry.replyChannel === "EMAIL") {
    const brand = buildSite(await tx.siteSettings.findUnique({ where: { id: 1 } }));
    const email = renderEmail({
      subject: message.email.subject, heading: message.email.heading, name: enquiry.name, paragraphs: message.email.paragraphs,
      details: [...(message.email.details ?? []), ["Reference", enquiry.reference]],
      cta: { label: message.email.cta ?? "Open your trip", href },
    }, brand);
    await tx.notificationJob.create({
      data: {
        enquiryId, toEmail: enquiry.email, kind: "STAFF_EMAIL", channel: "EMAIL", dedupeKey: `date-change:${key}`,
        message: { ...email, replyTo: brand.contact.email },
      },
    });
  }
}

/* ------------------------------------------------------------------ the traveller's side */

/** Loads and locks a trip the signed-in client may see. */
async function clientFile(tx: Tx, userId: string, reference: string) {
  const user = await tx.user.findUnique({ where: { id: userId }, select: { isActive: true } });
  if (!user?.isActive) throw new TicketingError("Sign in to manage your trip.");
  const enquiry = await tx.enquiry.findFirst({ where: { reference, service: "FLIGHT", ...clientScope(userId) }, select: { id: true } });
  const row = enquiry && await tx.flightTicketing.findUnique({ where: { enquiryId: enquiry.id }, select: { id: true } });
  if (!enquiry || !row) throw new TicketingError("This trip is unavailable.");
  await tx.$queryRaw`SELECT id FROM flight_ticketing WHERE id = ${row.id}::uuid FOR UPDATE`;
  const file = await tx.flightTicketing.findUniqueOrThrow({
    where: { id: row.id },
    include: { options: { orderBy: { position: "asc" }, include: { segments: { orderBy: { position: "asc" } } } }, passengers: { orderBy: { position: "asc" } }, requests: { orderBy: { number: "desc" } } },
  });
  const access = await tx.clientCaseAccess.findFirst({ where: { enquiryId: enquiry.id, userId, active: true }, select: { canAccept: true } });
  const corporate = !access && await tx.corporateCaseAccess.count({
    where: { enquiryId: enquiry.id, active: true, account: { active: true, members: { some: { userId, active: true } } } },
  });
  return { enquiryId: enquiry.id, file, canApprove: access ? access.canAccept : !!corporate };
}

/** Raises a date change, from the traveller's trip page or logged by the desk from a call. */
export async function requestDateChange(userId: string, raw: DateChangeRequestInput, origin: "CLIENT" | "STAFF" = "CLIENT", now = new Date()) {
  const input = dateChangeRequestSchema.parse(raw);
  return db.$transaction(async (tx) => {
    let file: TicketingFile;
    let enquiryId: string;
    if (origin === "STAFF") {
      const loaded = await lockFile(tx, userId, input.reference);
      file = loaded.file; enquiryId = loaded.enquiry.id;
    } else {
      const loaded = await clientFile(tx, userId, input.reference);
      file = loaded.file; enquiryId = loaded.enquiryId;
    }
    if (file.status !== "ISSUED") throw new TicketingError("Dates can be changed once your tickets are issued.");
    const list = journeys(segmentsOf(file));
    const today = todayInRwanda(now);
    const problems = newDateProblems(list, input.journey, input.newDate, today);
    if (problems.length) throw new TicketingError(problems.join(" "));
    const journey = list[input.journey];
    const active = new Set(file.passengers.filter((p) => p.status === "ACTIVE").map((p) => p.id));
    const ids = input.passengerIds.length ? input.passengerIds : [...active];
    if (!ids.length || ids.some((id) => !active.has(id))) throw new TicketingError("Choose travellers with an active ticket.");
    const open = file.requests.filter((r) => isServiceOpen(r.status));
    if (open.length >= 5) throw new TicketingError("There are already several open requests on this trip. Wait for the desk to respond.");
    if (open.some((r) => r.kind === DATE_CHANGE && detailsOf(r)?.journey === input.journey))
      throw new TicketingError("There is already an open date change for this flight. Follow it below or withdraw it first.");
    const details: DateChangeDetails = {
      journey: input.journey, label: journeyLabel(list, input.journey), from: journey.from, to: journey.to,
      originalDate: journey.departDate, newDate: input.newDate, flexibility: input.flexibility, timeOfDay: input.timeOfDay,
      note: input.note, urgent: isUrgent(journey, today),
    };
    const created = await tx.flightServiceRequest.create({
      data: {
        ticketingId: file.id, number: (file.requests[0]?.number ?? 0) + 1, kind: DATE_CHANGE, origin, requestedById: userId,
        description: describeRequest(details), passengerIds: ids, currency: "RWF", details: json(details),
      },
    });
    await bump(tx, file.id);
    await note(tx, enquiryId, userId, "TICKETING_REQUEST_RAISED", created.description, { number: created.number, kind: DATE_CHANGE, origin, urgent: details.urgent });
    await notifyCase(tx, enquiryId, details.urgent ? "URGENT date change" : "Date change requested",
      `${details.label}, ${longDate(details.originalDate)} to ${longDate(details.newDate)}.${details.urgent ? " The flight leaves within a day." : ""}`);
    return created.number;
  });
}

/** The traveller approves the desk's price. A paid change gets its own payment case and link; a free one is approved at once. */
export async function acceptDateChange(userId: string, input: { reference: string; requestId: string; round: number; signedName: string }, context: { ip: string; userAgent: string }, now = new Date()) {
  const signedName = input.signedName.trim();
  if (signedName.length < 3) throw new TicketingError("Type your full name to approve.");
  return db.$transaction(async (tx) => {
    const { enquiryId, file, canApprove } = await clientFile(tx, userId, input.reference);
    if (!canApprove) throw new TicketingError("Your account can view this trip but not approve prices. Ask the desk.");
    const request = file.requests.find((r) => r.id === input.requestId && r.kind === DATE_CHANGE);
    const quote = request && quoteOf(request);
    if (!request || !quote) throw new TicketingError("This price is unavailable. Reload the page.");
    if (quote.acceptedAt && request.status === "QUOTED") return { payPath: payPath(request, false, now) };
    if (request.status !== "QUOTED" || quote.round !== input.round) throw new TicketingError("This price was replaced or closed. Reload the page to see the current one.");
    if (new Date(quote.validUntil) <= now) throw new TicketingError("This price has expired. Ask the desk for a new one.");
    const details = detailsOf(request)!;
    const accepted: DateChangeQuote = { ...quote, acceptedAt: now.toISOString(), acceptedById: userId, acceptedName: signedName };

    if (quote.totalMinor === 0) {
      await tx.flightServiceRequest.update({ where: { id: request.id }, data: { status: "APPROVED", quote: json(accepted) } });
      await bump(tx, file.id);
      await note(tx, enquiryId, userId, "TICKETING_DATE_CHANGE_ACCEPTED", `Approved by ${signedName}. No charge.`, { number: request.number, round: quote.round });
      await notifyCase(tx, enquiryId, "Date change approved", `${details.label}: approved at no charge. Ask the supplier to reissue.`);
      return { payPath: null };
    }

    const parent = await tx.enquiry.findUniqueOrThrow({
      where: { id: enquiryId },
      select: { reference: true, ownerId: true, name: true, phone: true, email: true, replyChannel: true, contactKey: true },
    });
    const owner = parent.ownerId ? await tx.user.findUnique({ where: { id: parent.ownerId }, select: { id: true, isActive: true, role: true, staffRole: true } }) : null;
    if (!owner?.isActive || !canUseEnquiries(owner) || isFinance(owner)) throw new TicketingError("The desk must assign this trip to a team member before you can pay. Contact us.");
    const brand = buildSite(await tx.siteSettings.findUnique({ where: { id: 1 } }));
    const privacy = await tx.legalDocument.findUnique({ where: { slug: "privacy" }, select: { version: true } });
    const token = linkToken(request.id, quote.round);
    const reference = `${parent.reference}-DC${request.number}${quote.round > 1 ? `-${quote.round}` : ""}`;
    const deadline = new Date(quote.validUntil);

    const payment = await tx.enquiry.create({
      data: {
        reference, submissionKey: randomUUID(), fingerprint: hash(`${request.id}:${quote.round}`), contactKey: parent.contactKey,
        status: "AWAITING_PAYMENT", ownerId: owner.id, service: "FLIGHT_CHANGE", source: "ACCOUNT",
        name: parent.name, phone: parent.phone, email: parent.email, replyChannel: parent.replyChannel,
        consentVersion: DATE_CHANGE_TERMS_VERSION, consentText: DATE_CHANGE_TERMS, privacyVersion: privacy?.version ?? 0,
        details: { parentReference: parent.reference, requestNumber: request.number, round: quote.round, from: details.from, to: details.to, newDate: details.newDate },
      },
    });
    const travel = quote.segments.map((s) => `${s.airline}${s.flightNumber} ${s.origin}-${s.destination} ${s.departLocal.replace("T", " ")}`).join("; ");
    const snapshot: QuoteSnapshot = {
      reference, version: 1, customerName: parent.name, preparedBy: "Thrill Rwanda flight desk",
      company: { name: brand.legalName, email: brand.contact.email, phone: brand.contact.phone, address: brand.contact.address },
      issuedAt: quote.quotedAt, expiresAt: quote.validUntil, paymentDeadline: quote.validUntil, currency: "RWF",
      serviceDescription: `Date change on booking ${parent.reference}: ${details.label}, moved from ${longDate(details.originalDate)} to ${longDate(quote.segments[0]!.departLocal.slice(0, 10))}.`,
      travelSummary: travel.slice(0, 2000),
      supplierConditions: "The new ticket follows the airline's fare rules. Airline change fees and fare differences are not refundable once the ticket is reissued.",
      taxTreatment: "Airline taxes and charges are included in the airline amounts.",
      terms: DATE_CHANGE_TERMS,
      items: quote.lines.map((line) => ({
        kind: line.kind === "SERVICE_FEE" ? "SERVICE_FEE" : "SUPPLIER", description: line.label, quantity: 1, unitMinor: line.amountMinor, totalMinor: line.amountMinor,
      })) as QuoteSnapshot["items"],
      totalMinor: quote.totalMinor,
    };
    const quoteRow = await tx.quoteVersion.create({
      data: {
        enquiryId: payment.id, number: 1, intentKey: randomUUID(), inputHash: hash(JSON.stringify({ request: request.id, round: quote.round })),
        contentHash: quoteContentHash(snapshot), snapshot, currency: "RWF", totalMinor: quote.totalMinor,
        internalNotes: `Date change #${request.number} on ${parent.reference}. Supplier: ${quote.supplierCurrency} ${quote.supplierChangeFeeMinor} fee + ${quote.supplierFareDifferenceMinor} fare difference (minor units).`,
        issuedAt: new Date(quote.quotedAt), expiresAt: deadline, paymentDeadline: deadline, createdById: quote.quotedById,
      },
    });
    const acceptance = await tx.quoteAcceptance.create({
      data: {
        enquiryId: payment.id, quoteId: quoteRow.id, customerName: signedName, channel: "ACCOUNT", actorId: userId, acceptedAt: now,
        evidence: `Approved in the account by ${signedName} at ${now.toISOString()} from ${context.ip}, terms ${DATE_CHANGE_TERMS_VERSION}. Browser: ${context.userAgent.slice(0, 200)}`,
      },
    });
    await tx.enquiryActivity.createMany({
      data: [
        { enquiryId: payment.id, actorId: owner.id, kind: "QUOTE_ISSUED", changes: { quoteId: quoteRow.id, version: 1, contentHash: quoteRow.contentHash, dateChange: request.number } },
        { enquiryId: payment.id, actorId: userId, kind: "QUOTE_ACCEPTED", changes: { quoteId: quoteRow.id, version: 1, contentHash: quoteRow.contentHash, channel: "ACCOUNT", acceptanceId: acceptance.id } },
      ],
    });
    await lockFinance(tx);
    const fees = quote.lines.filter((l) => l.kind === "SERVICE_FEE").reduce((sum, l) => sum + l.amountMinor, 0);
    const financialCase = await tx.financialCase.create({
      data: { enquiryId: payment.id, quoteId: quoteRow.id, currency: "RWF", customerChargeMinor: quote.totalMinor, requiredFundingMinor: quote.totalMinor, serviceFeeMinor: fees, taxReserveMinor: 0 },
    });
    const invoice = await tx.paymentInvoice.create({
      data: { number: `TR-INV-${randomUUID().toUpperCase()}`, caseId: financialCase.id, currency: "RWF", totalMinor: quote.totalMinor, depositMinor: quote.totalMinor, dueAt: deadline },
    });
    await tx.paymentLink.create({ data: { invoiceId: invoice.id, tokenHash: hash(token), createdBy: owner.id, createdAt: now, expiresAt: deadline } });

    await tx.flightServiceRequest.update({ where: { id: request.id }, data: { quote: json(accepted), paymentEnquiryId: payment.id } });
    await bump(tx, file.id);
    await note(tx, enquiryId, userId, "TICKETING_DATE_CHANGE_ACCEPTED", `Approved by ${signedName} for ${formatQuoteMoney(quote.totalMinor, "RWF")}. Payment case ${reference}.`, { number: request.number, round: quote.round, paymentReference: reference });
    await notifyCase(tx, enquiryId, "Date change approved", `${details.label}: the client approved ${formatQuoteMoney(quote.totalMinor, "RWF")} and is paying.`);
    return { payPath: `/pay/${token}` };
  });
}

/** The traveller drops a request they have not paid for. */
export async function withdrawDateChange(userId: string, input: { reference: string; requestId: string }) {
  return db.$transaction(async (tx) => {
    const { enquiryId, file } = await clientFile(tx, userId, input.reference);
    const request = file.requests.find((r) => r.id === input.requestId && r.kind === DATE_CHANGE);
    if (!request || !["REQUESTED", "QUOTED"].includes(request.status)) throw new TicketingError("This request can no longer be withdrawn.");
    if (request.paymentEnquiryId) {
      if (await moneyOnCase(tx, request.paymentEnquiryId)) throw new TicketingError("A payment was made or is being checked for this change. Contact the desk.");
      await closePaymentCase(tx, request.paymentEnquiryId, userId, "Date change withdrawn by the client before payment.");
    }
    await tx.flightServiceRequest.update({ where: { id: request.id }, data: { status: "WITHDRAWN", closedAt: new Date(), resolution: "Withdrawn by the traveller." } });
    await bump(tx, file.id);
    await note(tx, enquiryId, userId, "TICKETING_REQUEST_WITHDRAWN", "Date change withdrawn by the client.", { number: request.number, kind: DATE_CHANGE });
    await notifyCase(tx, enquiryId, "Date change withdrawn", `Request #${request.number} was withdrawn by the client. Tell the supplier not to proceed.`);
  });
}

/* ------------------------------------------------------------------ the desk's side */

async function deskRequest(tx: Tx, actorId: string, reference: string, version: number, requestId: string) {
  const loaded = await lockFile(tx, actorId, reference, version);
  const request = loaded.file.requests.find((r) => r.id === requestId && r.kind === DATE_CHANGE);
  if (!request) throw new TicketingError("This date change is not on this file.");
  return { ...loaded, request, details: detailsOf(request)!, quote: quoteOf(request) };
}

/** Records that the request went to the supplier (FX-Port has no exchange API). */
export async function markSupplierAsked(actorId: string, input: { reference: string; version: number; requestId: string; supplierCase: string }) {
  return db.$transaction(async (tx) => {
    const { actor, enquiry, file, request, details } = await deskRequest(tx, actorId, input.reference, input.version, input.requestId);
    if (!["REQUESTED", "QUOTED"].includes(request.status)) throw new TicketingError("This request is no longer waiting for the supplier.");
    const next: DateChangeDetails = { ...details, askedSupplierAt: new Date().toISOString(), supplierCase: input.supplierCase.trim().slice(0, 80) || details.supplierCase };
    await tx.flightServiceRequest.update({ where: { id: request.id }, data: { details: json(next) } });
    await bump(tx, file.id);
    await note(tx, enquiry.id, actor.id, "TICKETING_DATE_CHANGE_ASKED", `Sent to ${file.partner || "the supplier"}${next.supplierCase ? `, case ${next.supplierCase}` : ""}.`, { number: request.number });
  });
}

async function dayRate(tx: Tx, now: Date) {
  const s = await tx.siteSettings.findUnique({ where: { id: 1 }, select: { flightUsdRwf: true, flightRateSetAt: true, flightFxBufferPercent: true } });
  if (!s?.flightUsdRwf || !s.flightRateSetAt || pricingProblem({ usdRwf: s.flightUsdRwf, rateSetAt: s.flightRateSetAt }, now)) return null;
  return { usdRwf: s.flightUsdRwf, bufferPercent: s.flightFxBufferPercent };
}

/** The desk's price for the change, as the supplier quoted it plus our fee. Replaces an earlier, unpaid price. */
export async function quoteDateChange(actorId: string, raw: DateChangeQuoteInput, now = new Date()) {
  const input = dateChangeQuoteSchema.parse(raw);
  return db.$transaction(async (tx) => {
    const { actor, enquiry, file, request, details, quote: previous } = await deskRequest(tx, actorId, input.reference, input.version, input.requestId);
    if (!["REQUESTED", "QUOTED"].includes(request.status)) throw new TicketingError("Only an open request can be priced.");
    if (input.validUntil.getTime() < now.getTime() + 15 * 60_000) throw new TicketingError("Give the client at least 15 minutes to approve and pay.");
    const journey = journeys(segmentsOf(file))[details.journey];
    if (!journey || journey.from !== details.from || journey.to !== details.to) throw new TicketingError("The flights on this trip changed since the request. Decline it and ask the client to send a new one.");
    const problems = replacementProblems(journey, input.segments);
    if (problems.length) throw new TicketingError(problems.join(" "));
    if (request.paymentEnquiryId) {
      if (await moneyOnCase(tx, request.paymentEnquiryId)) throw new TicketingError("The client has paid or is paying the current price. Complete or decline this change instead.");
      await closePaymentCase(tx, request.paymentEnquiryId, actor.id, "Replaced by a new price for the date change.");
    }
    const rate = input.supplierCurrency === "USD" ? await dayRate(tx, now) : null;
    const price = priceChange({ ...input, rate });
    const quote: DateChangeQuote = {
      round: (previous?.round ?? 0) + 1, currency: "RWF", lines: price.lines, totalMinor: price.totalMinor,
      validUntil: input.validUntil.toISOString(), note: input.note, segments: input.segments,
      supplierCurrency: input.supplierCurrency, supplierChangeFeeMinor: input.changeFeeMinor, supplierFareDifferenceMinor: input.fareDifferenceMinor,
      rate, quotedAt: now.toISOString(), quotedById: actor.id,
    };
    await tx.flightServiceRequest.update({
      where: { id: request.id },
      data: { status: "QUOTED", quote: json(quote), paymentEnquiryId: null, feeMinor: price.totalMinor, currency: "RWF" },
    });
    await bump(tx, file.id);
    const total = formatQuoteMoney(price.totalMinor, "RWF");
    await note(tx, enquiry.id, actor.id, "TICKETING_DATE_CHANGE_QUOTED", `${total}, valid until ${input.validUntil.toISOString()}.${input.note ? ` ${input.note}` : ""}`, { number: request.number, round: quote.round, totalMinor: price.totalMinor });
    const until = input.validUntil.toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "short" });
    await notifyClient(tx, enquiry.id, `${request.id}:quote:${quote.round}`, {
      title: "Your new dates are priced",
      body: `${details.label}: ${total}. Approve and pay by ${until} Kigali time to keep this price.`,
      email: {
        subject: `Your date change is priced · ${total}`,
        heading: "The airline has answered",
        paragraphs: [
          `We checked your new date with the airline. ${price.totalMinor ? `The change costs ${total} in total.` : "The airline will make this change at no charge."}`,
          `Approve it from your trip page before ${until} Kigali time. After that the airline can change its price or release the seats.`,
          ...(input.note ? [input.note] : []),
        ],
        details: [["Flight", details.label], ["Current date", longDate(details.originalDate)], ["New flights", input.segments.map((s) => `${s.airline}${s.flightNumber} ${s.departLocal.replace("T", " ")}`).join(", ")], ["Total", total]],
        cta: "Review and approve",
      },
    });
  });
}

/** Declines the change with a reason. If the client already paid, Finance is told to refund. */
export async function declineDateChange(actorId: string, input: { reference: string; version: number; requestId: string; reason: string }) {
  const reason = input.reason.trim();
  if (reason.length < 10) throw new TicketingError("Tell the client why, in a sentence.");
  return db.$transaction(async (tx) => {
    const { actor, enquiry, file, request, details } = await deskRequest(tx, actorId, input.reference, input.version, input.requestId);
    if (!isServiceOpen(request.status)) throw new TicketingError("This request is already closed.");
    let refund = false;
    if (request.paymentEnquiryId) {
      refund = await moneyOnCase(tx, request.paymentEnquiryId);
      if (refund) {
        await tx.paymentLink.updateMany({ where: { revokedAt: null, invoice: { financialCase: { enquiryId: request.paymentEnquiryId } } }, data: { revokedAt: new Date() } });
        const funds = await ticketingFunding(tx, request.paymentEnquiryId);
        const body = funds.paidMinor > 0
          ? `Date change #${request.number} was declined after payment. Finance must refund ${formatQuoteMoney(funds.paidMinor, "RWF")} to the client.`
          : `Date change #${request.number} was declined while a payment was being checked. Finance must confirm the outcome and refund anything received.`;
        await note(tx, enquiry.id, actor.id, "TICKETING_REFUND_REVIEW", body, { number: request.number, paymentEnquiryId: request.paymentEnquiryId });
        await tx.enquiryActivity.create({ data: { enquiryId: request.paymentEnquiryId, actorId: actor.id, kind: "REFUND_REVIEW", body, changes: {} } });
      } else await closePaymentCase(tx, request.paymentEnquiryId, actor.id, "Date change declined by the desk.");
    }
    await tx.flightServiceRequest.update({ where: { id: request.id }, data: { status: "REJECTED", resolution: reason, closedAt: new Date(), closedById: actor.id } });
    await bump(tx, file.id);
    await note(tx, enquiry.id, actor.id, "TICKETING_REQUEST_REJECTED", reason, { number: request.number, kind: DATE_CHANGE, refund });
    await notifyClient(tx, enquiry.id, `${request.id}:declined`, {
      title: "Your date change could not be made",
      body: `${details.label}: ${reason}`,
      email: {
        subject: "About your date change",
        heading: "We could not change your dates",
        paragraphs: [reason, refund ? "You will be refunded what you paid for this change. Our finance team will contact you." : "Your current ticket and dates stay as they are.", "Call or message us if you would like to look at other options."],
        details: [["Flight", details.label], ["Current date", longDate(details.originalDate)]],
      },
    });
  });
}

/**
 * Moves paid changes on to the supplier. Run by the two-minute online
 * ticketing job; also safe to call any time.
 */
export async function sweepPaidDateChanges(now = new Date()) {
  const waiting = await db.flightServiceRequest.findMany({
    where: { kind: DATE_CHANGE, status: "QUOTED", paymentEnquiryId: { not: null } },
    select: { id: true, paymentEnquiryId: true },
    take: 50,
  });
  let moved = 0;
  for (const row of waiting) {
    if (!(await ticketingFunding(db, row.paymentEnquiryId!)).funded) continue;
    const done = await db.$transaction(async (tx) => {
      const request = await tx.flightServiceRequest.findUniqueOrThrow({ where: { id: row.id }, include: { ticketing: { select: { id: true, enquiryId: true, enquiry: { select: { ownerId: true } } } } } });
      await tx.$queryRaw`SELECT id FROM flight_ticketing WHERE id = ${request.ticketingId}::uuid FOR UPDATE`;
      const fresh = await tx.flightServiceRequest.findUniqueOrThrow({ where: { id: row.id } });
      const quote = quoteOf(fresh);
      if (fresh.status !== "QUOTED" || !quote || fresh.paymentEnquiryId !== row.paymentEnquiryId || !(await ticketingFunding(tx, row.paymentEnquiryId!)).funded) return false;
      const actorId = request.ticketing.enquiry.ownerId ?? quote.quotedById;
      const details = detailsOf(fresh)!;
      await tx.flightServiceRequest.update({ where: { id: fresh.id }, data: { status: "APPROVED", quote: json({ ...quote, paidAt: now.toISOString() }) } });
      await tx.enquiry.update({ where: { id: row.paymentEnquiryId! }, data: { status: "PARTNER_PROCESSING", version: { increment: 1 } } });
      await bump(tx, request.ticketingId);
      await note(tx, request.ticketing.enquiryId, actorId, "TICKETING_DATE_CHANGE_PAID", `Payment verified for ${formatQuoteMoney(quote.totalMinor, "RWF")}.`, { number: fresh.number });
      await notifyCase(tx, request.ticketing.enquiryId, "Date change paid", `${details.label}: the client paid. Ask the supplier to reissue now, then record the new tickets.`);
      await notifyClient(tx, request.ticketing.enquiryId, `${fresh.id}:paid`, {
        title: "Payment received for your date change",
        body: `${details.label}: we are asking the airline to issue your new ticket.`,
      });
      return true;
    });
    if (done) moved++;
  }
  return { checked: waiting.length, moved };
}

/** The supplier has reissued: the trip gets its new flights and tickets, and the traveller the new itinerary. */
export async function completeDateChange(actorId: string, input: {
  reference: string; version: number; requestId: string; evidence: string; keepTickets: boolean;
  tickets: { passengerId: string; ticketNumber: string }[]; segments: SegmentInput[];
}) {
  const evidence = input.evidence.trim();
  if (evidence.length < 10) throw new TicketingError("Record what the supplier confirmed (at least a sentence).");
  return db.$transaction(async (tx) => {
    const { actor, enquiry, file, request, details, quote } = await deskRequest(tx, actorId, input.reference, input.version, input.requestId);
    if (request.status !== "APPROVED" || !quote) throw new TicketingError("A change is completed once the client has approved and paid.");
    if (quote.totalMinor > 0 && !(request.paymentEnquiryId && (await ticketingFunding(tx, request.paymentEnquiryId)).funded))
      throw new TicketingError("The client's payment for this change is not verified.");
    const option = selectedOption(file)!;
    const current = segmentsOf(file);
    const journey = journeys(current)[details.journey];
    if (!journey || journey.from !== details.from || journey.to !== details.to) throw new TicketingError("The flights on this trip changed since the request. Check the file before completing.");
    const problems = replacementProblems(journey, input.segments);
    if (problems.length) throw new TicketingError(problems.join(" "));
    const next = replaceJourney(current, details.journey, input.segments);

    if (!input.keepTickets) {
      const targets = new Set(request.passengerIds);
      const given = new Map<string, string>();
      for (const t of input.tickets) {
        const parsed = ticketNumberSchema.safeParse(t.ticketNumber);
        if (!parsed.success) throw new TicketingError(parsed.error.issues[0]?.message ?? "Check the ticket numbers.");
        given.set(t.passengerId, parsed.data);
      }
      if ([...targets].some((id) => !given.has(id)) || [...given.keys()].some((id) => !targets.has(id))) throw new TicketingError("Enter the new ticket number for each traveller on this change.");
      if (new Set(given.values()).size !== given.size) throw new TicketingError("Each traveller needs their own ticket number.");
      for (const [passengerId, ticketNumber] of given) {
        const passenger = file.passengers.find((p) => p.id === passengerId)!;
        if (passenger.ticketNumber === ticketNumber) continue;
        try {
          await tx.flightPassenger.update({
            where: { id: passenger.id },
            data: { ticketNumber, ticketedAt: new Date(), previousTickets: passenger.ticketNumber ? [...passenger.previousTickets, passenger.ticketNumber] : passenger.previousTickets },
          });
        } catch (error) {
          if ((error as { code?: string }).code === "P2002") throw new TicketingError("One of these ticket numbers is already recorded elsewhere.");
          throw error;
        }
      }
    }
    await tx.flightSegment.deleteMany({ where: { optionId: option.id } });
    await tx.flightSegment.createMany({ data: next.map((segment, position) => ({ ...segment, optionId: option.id, position })) });
    await tx.flightServiceRequest.update({
      where: { id: request.id },
      data: { status: "COMPLETED", partnerEvidence: evidence, resolution: `New dates confirmed: ${longDate(input.segments[0].departLocal.slice(0, 10))}.`, closedAt: new Date(), closedById: actor.id },
    });
    if (request.paymentEnquiryId) await tx.enquiry.update({ where: { id: request.paymentEnquiryId }, data: { status: "CONFIRMED", version: { increment: 1 } } });

    const emailed = !!enquiry.email && enquiry.replyChannel === "EMAIL";
    await bump(tx, file.id, { deliveredAt: emailed ? new Date() : null });
    await note(tx, enquiry.id, actor.id, "TICKETING_DATE_CHANGE_COMPLETED", evidence, { number: request.number, keepTickets: input.keepTickets, segments: input.segments.length });
    const flights = input.segments.map((s) => `${s.airline}${s.flightNumber} · ${s.origin} ${s.departLocal.replace("T", " ")} → ${s.destination} ${s.arriveLocal.replace("T", " ")}`);
    await notifyClient(tx, enquiry.id, `${request.id}:done`, {
      title: "Your new dates are confirmed",
      body: `${details.label}: your new ticket is issued. Download the updated itinerary from your trip.`,
      email: {
        subject: `Your new travel dates are confirmed · ${input.reference}`,
        heading: "Your new dates are confirmed",
        paragraphs: [
          "The airline has issued your ticket for the new flights below. Your updated itinerary is ready to download from your trip.",
          ...flights,
          input.keepTickets ? "Your ticket numbers stay the same." : "Your ticket number has changed; the new one is on the itinerary.",
          "Please check that your visa or permitted stay covers your new dates.",
        ],
        details: [["Booking reference (PNR)", file.pnr ?? ""], ["Flight", details.label]],
        cta: "Download your itinerary",
      },
    });
    if (!emailed) await notifyCase(tx, enquiry.id, "Send the new itinerary", `${details.label}: the client did not choose email. Send the itinerary on their channel and mark it delivered.`);
  });
}

/* ------------------------------------------------------------------ reads */

/** What a traveller sees of each date change: never supplier amounts or the exchange rate. */
export async function clientDateChanges(requests: Pick<Request, "id" | "kind" | "number" | "status" | "details" | "quote" | "paymentEnquiryId" | "resolution" | "createdAt">[], now = new Date()) {
  const paid = await dateChangePayments(requests);
  return requests.filter((r) => r.kind === DATE_CHANGE).map((r) => {
    const quote = quoteOf(r);
    const isPaid = paid.get(r.id) ?? false;
    return {
      id: r.id, number: r.number, status: r.status, details: detailsOf(r)!, resolution: r.resolution, createdAt: r.createdAt,
      stage: dateChangeStage({ status: r.status, quote }, isPaid, now),
      payPath: payPath(r, isPaid, now),
      quote: quote ? { round: quote.round, lines: quote.lines, totalMinor: quote.totalMinor, validUntil: quote.validUntil, note: quote.note, segments: quote.segments, acceptedAt: quote.acceptedAt ?? null } : null,
    };
  });
}
export type ClientDateChange = Awaited<ReturnType<typeof clientDateChanges>>[number];
