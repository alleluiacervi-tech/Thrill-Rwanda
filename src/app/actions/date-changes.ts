"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { requireEnquiryStaff } from "@/lib/enquiry-access";
import { requireUser } from "@/lib/session";
import { processNotificationBatch } from "@/lib/notification-worker";
import { toQuoteMinor } from "@/lib/quote-rules";
import {
  acceptDateChange, completeDateChange, declineDateChange, markSupplierAsked, quoteDateChange, requestDateChange, withdrawDateChange,
} from "@/lib/date-changes";
import { dateChangeRequestSchema, SUPPLIER_CURRENCIES } from "@/lib/date-change-rules";
import { segmentSchema, TicketingError } from "@/lib/ticketing-rules";

export type DateChangeState = { status: "idle" | "ok" | "error"; message?: string };
const fail = (message: string): DateChangeState => ({ status: "error", message });
const ok = (message: string): DateChangeState => ({ status: "ok", message });
const issues = (error: z.ZodError) => error.issues.map((i) => i.message).join(" ");
const json = (form: FormData, key: string) => {
  try { return JSON.parse(String(form.get(key) ?? "")); } catch { return undefined; }
};
const desk = z.object({ reference: z.string().min(1).max(80), version: z.coerce.number().int().min(0), requestId: z.string().uuid() });

function refresh(reference: string) {
  for (const root of ["/staff/ticketing", "/admin/ticketing"]) { revalidatePath(root); revalidatePath(`${root}/${reference}`); }
  revalidatePath(`/account/enquiries/${reference}/trip`);
}
/** Sends any queued email straight away instead of waiting for the worker. */
const sendSoon = () => after(async () => { await processNotificationBatch({ limit: 5 }); });

async function attempt(work: () => Promise<unknown>, fallback: string): Promise<DateChangeState | null> {
  try {
    await work();
    return null;
  } catch (error) {
    if (error instanceof TicketingError) return fail(error.message);
    console.error("[date change] action failed", error instanceof Error ? error.name : "UnknownError");
    return fail(fallback);
  }
}

const requestFields = (form: FormData) => ({ ...Object.fromEntries(form), passengerIds: form.getAll("passengerIds").map(String) });

/* ------------------------------------------------------------------ traveller */

export async function clientRequestDateChange(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const user = await requireUser("/account/enquiries");
  const parsed = dateChangeRequestSchema.safeParse(requestFields(form));
  if (!parsed.success) return fail(issues(parsed.error));
  const failed = await attempt(() => requestDateChange(user.id, parsed.data, "CLIENT"), "Your request could not be sent. Reload the page before trying again.");
  if (failed) return failed;
  refresh(parsed.data.reference);
  return ok("Request sent. We are checking your new date with the airline and will send you the price here and by email.");
}

export async function clientAcceptDateChange(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const user = await requireUser("/account/enquiries");
  const parsed = z.object({
    reference: z.string().min(1).max(80), requestId: z.string().uuid(), round: z.coerce.number().int().min(1),
    signedName: z.string().trim().min(3, "Type your full name to approve.").max(120),
    agree: z.literal("on", { error: "Tick the box to confirm you accept the airline's rules for the new ticket." }),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(issues(parsed.error));
  const list = await headers();
  let result: { payPath: string | null } = { payPath: null };
  const failed = await attempt(async () => {
    result = await acceptDateChange(user.id, parsed.data, {
      ip: list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown",
      userAgent: list.get("user-agent") ?? "",
    });
  }, "Your approval could not be saved. Nothing has been charged. Reload the page and try again.");
  if (failed) return failed;
  refresh(parsed.data.reference);
  if (result.payPath) redirect(result.payPath);
  return ok("Approved. There is nothing to pay; we are asking the airline to issue your new ticket.");
}

export async function clientWithdrawDateChange(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const user = await requireUser("/account/enquiries");
  const parsed = z.object({ reference: z.string().min(1).max(80), requestId: z.string().uuid() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("Reload the page.");
  const failed = await attempt(() => withdrawDateChange(user.id, parsed.data), "The request could not be withdrawn. Reload the page.");
  if (failed) return failed;
  refresh(parsed.data.reference);
  return ok("Request withdrawn. Your tickets stay as they are.");
}

/* ------------------------------------------------------------------ desk */

async function deskRun(reference: string, actorId: string, action: string, summary: string, work: () => Promise<unknown>, success: string) {
  const failed = await attempt(work, "The change could not be saved. Refresh the file to check its state before retrying.");
  if (failed) return failed;
  await logActivity(actorId, { action, area: "Enquiries", target: reference, summary });
  refresh(reference);
  sendSoon();
  return ok(success);
}

export async function staffRequestDateChange(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const actor = await requireEnquiryStaff();
  const parsed = dateChangeRequestSchema.safeParse(requestFields(form));
  if (!parsed.success) return fail(issues(parsed.error));
  return deskRun(parsed.data.reference, actor.id, "ticketing.date_change.request", `Logged a date change on ${parsed.data.reference}`,
    () => requestDateChange(actor.id, parsed.data, "STAFF"), "Date change logged. Ask the supplier next.");
}

export async function deskMarkAsked(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const actor = await requireEnquiryStaff();
  const parsed = desk.extend({ supplierCase: z.string().trim().max(80).default("") }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("Reload the file.");
  return deskRun(parsed.data.reference, actor.id, "ticketing.date_change.asked", `Sent a date change to the supplier for ${parsed.data.reference}`,
    () => markSupplierAsked(actor.id, parsed.data), "Recorded as sent to the supplier.");
}

export async function deskQuoteDateChange(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const actor = await requireEnquiryStaff();
  const head = desk.extend({
    supplierCurrency: z.enum(SUPPLIER_CURRENCIES), changeFee: z.string().trim().default("0"), fareDifference: z.string().trim().default("0"),
    serviceFee: z.string().trim().default("0"), validUntil: z.string().min(1, "Set how long the price holds."), note: z.string().trim().max(1000).default(""),
  }).safeParse(Object.fromEntries(form));
  if (!head.success) return fail(issues(head.error));
  const segments = z.array(segmentSchema).min(1, "Add the new flights").max(8).safeParse(json(form, "segments"));
  if (!segments.success) return fail(segments.error.issues.map((i) => `${i.path.length ? `Flight ${Number(i.path[0]) + 1}: ` : ""}${i.message}`).join(" "));
  let amounts;
  try {
    amounts = {
      changeFeeMinor: toQuoteMinor(head.data.changeFee || "0", head.data.supplierCurrency),
      fareDifferenceMinor: toQuoteMinor(head.data.fareDifference || "0", head.data.supplierCurrency),
      serviceFeeRwf: toQuoteMinor(head.data.serviceFee || "0", "RWF"),
    };
  } catch (error) { return fail(error instanceof Error ? error.message : "Check the amounts."); }
  const { reference, version, requestId, supplierCurrency, note, validUntil } = head.data;
  return deskRun(reference, actor.id, "ticketing.date_change.quote", `Priced a date change on ${reference}`,
    () => quoteDateChange(actor.id, { reference, version, requestId, supplierCurrency, note, validUntil: new Date(validUntil), segments: segments.data, ...amounts }),
    "Price sent. The client can approve and pay from their trip page.");
}

export async function deskDeclineDateChange(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const actor = await requireEnquiryStaff();
  const parsed = desk.extend({ reason: z.string().trim().min(10, "Tell the client why, in a sentence.").max(1000) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(issues(parsed.error));
  return deskRun(parsed.data.reference, actor.id, "ticketing.date_change.decline", `Declined a date change on ${parsed.data.reference}`,
    () => declineDateChange(actor.id, parsed.data), "Declined. The client has been told.");
}

export async function deskCompleteDateChange(_: DateChangeState, form: FormData): Promise<DateChangeState> {
  const actor = await requireEnquiryStaff();
  const head = desk.extend({ evidence: z.string().trim().min(10, "Record what the supplier confirmed.").max(1000), keepTickets: z.string().optional() }).safeParse(Object.fromEntries(form));
  if (!head.success) return fail(issues(head.error));
  const segments = z.array(segmentSchema).min(1).max(8).safeParse(json(form, "segments"));
  const tickets = z.array(z.object({ passengerId: z.string().uuid(), ticketNumber: z.string().max(40) })).max(20).safeParse(json(form, "tickets"));
  if (!segments.success) return fail(segments.error.issues.map((i) => i.message).join(" "));
  if (!tickets.success) return fail("Check the ticket numbers.");
  const { reference, version, requestId, evidence } = head.data;
  return deskRun(reference, actor.id, "ticketing.date_change.complete", `Completed a date change on ${reference}`,
    () => completeDateChange(actor.id, { reference, version, requestId, evidence, keepTickets: head.data.keepTickets === "on", tickets: tickets.data, segments: segments.data }),
    "Date change completed. The trip shows the new flights and the client has been told.");
}
