"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { safeHref } from "@/lib/blog-text";
import { db } from "@/lib/db";
import { emailChannel } from "@/lib/email/smtp";
import { queueIssue, renderLetter, runNewsletter } from "@/lib/newsletter";
import { sendOutboxEmail } from "@/lib/notification-worker";
import { requireAdmin } from "@/lib/session";
import { getSite } from "@/lib/settings";

export type LetterState = { status: "idle" | "ok" | "error"; message?: string };

const schema = z
  .object({
    id: z.uuid().or(z.literal("")),
    subject: z.string().trim().min(5, "Write a subject (5 letters or more)").max(120, "Keep the subject under 120 letters"),
    message: z.string().trim().min(20, "Write the message (20 letters or more)").max(10_000),
    buttonLabel: z.string().trim().max(40),
    buttonHref: z.string().trim().max(500),
    intent: z.enum(["save", "test"]).default("save"),
  })
  .refine((v) => !v.buttonLabel === !v.buttonHref, { message: "The button needs both its words and its link, or neither" })
  .refine((v) => !v.buttonHref || safeHref(v.buttonHref), { message: "The button's link must start with https:// or be a page on this site, such as /blog" });

const NO_EMAIL = "Email sending is not set up on this server yet, so nothing was sent.";

export async function saveLetter(_prev: LetterState, form: FormData): Promise<LetterState> {
  const admin = await requireAdmin("/admin/newsletter");
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the details." };
  const { id, intent, ...v } = parsed.data;
  const data = { ...v, buttonLabel: v.buttonLabel || null, buttonHref: v.buttonHref || null };
  let created: string | null = null;
  if (id) {
    // Only a draft can change: people already hold the sent one.
    const changed = await db.newsletterIssue.updateMany({ where: { id, status: "DRAFT" }, data });
    if (!changed.count) return { status: "error", message: "This newsletter has already been sent, so it can no longer be changed." };
  } else {
    created = (await db.newsletterIssue.create({ data, select: { id: true } })).id;
  }
  revalidatePath("/admin/newsletter");
  if (created) redirect(`/admin/newsletter/${created}?saved=1`);
  if (intent === "test") {
    if (!emailChannel()) return { status: "error", message: `Saved. ${NO_EMAIL}` };
    try {
      const mail = renderLetter(data, await getSite(), null);
      await sendOutboxEmail(admin.email, { ...mail, subject: `Test: ${mail.subject}` }, `newsletter-test-${id}-${Date.now()}`);
      return { status: "ok", message: `Saved, and a test is on its way to ${admin.email}.` };
    } catch {
      return { status: "error", message: "Saved, but the test email could not be sent. Try again in a few minutes." };
    }
  }
  return { status: "ok", message: "Draft saved." };
}

export async function sendLetter(_prev: LetterState, form: FormData): Promise<LetterState> {
  const admin = await requireAdmin("/admin/newsletter");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { status: "error", message: "That newsletter no longer exists." };
  const result = await queueIssue(id.data);
  if (!result.ok) {
    return {
      status: "error",
      message: { "no-email": NO_EMAIL, nobody: "Nobody has confirmed a subscription yet, so there is no one to send to.", already: "This newsletter has already been sent." }[result.reason],
    };
  }
  const issue = await db.newsletterIssue.findUnique({ where: { id: id.data }, select: { subject: true } });
  await logActivity(admin.id, {
    action: "newsletter.send",
    area: "Mail",
    target: issue?.subject,
    targetId: id.data,
    summary: `Sent newsletter "${issue?.subject}" to ${result.people} ${result.people === 1 ? "person" : "people"}`,
  });
  revalidatePath("/admin/newsletter");
  // The first few go at once; the five-minute job sends the rest.
  after(() => runNewsletter().catch(() => undefined));
  return { status: "ok", message: `On its way to ${result.people} ${result.people === 1 ? "person" : "people"}.` };
}

export async function deleteLetter(_prev: LetterState, form: FormData): Promise<LetterState> {
  await requireAdmin("/admin/newsletter");
  const id = z.uuid().safeParse(form.get("id"));
  const gone = id.success ? await db.newsletterIssue.deleteMany({ where: { id: id.data, status: "DRAFT" } }) : { count: 0 };
  revalidatePath("/admin/newsletter");
  return gone.count ? { status: "ok", message: "Draft deleted." } : { status: "error", message: "Only a draft can be deleted." };
}

/** For someone who asks, in person or by phone, for their details to be erased. */
export async function removeSubscriber(_prev: LetterState, form: FormData): Promise<LetterState> {
  const admin = await requireAdmin("/admin/newsletter");
  const id = z.uuid().safeParse(form.get("id"));
  const gone = id.success ? await db.newsletterSubscriber.deleteMany({ where: { id: id.data } }) : { count: 0 };
  // The log keeps the act, not the address.
  if (gone.count) await logActivity(admin.id, { action: "newsletter.remove", area: "Mail", targetId: id.data, summary: "Removed a newsletter subscriber" });
  revalidatePath("/admin/newsletter");
  return gone.count ? { status: "ok", message: "Removed from the list." } : { status: "error", message: "That person is no longer on the list." };
}
