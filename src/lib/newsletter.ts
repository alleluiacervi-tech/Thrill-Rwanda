import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { emailChannel } from "@/lib/email/smtp";
import { renderEmail, type RenderedEmail } from "@/lib/email/template";
import { NotificationDeliveryError, sendOutboxEmail, type EmailTransport } from "@/lib/notification-worker";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";
import type { SiteInfo } from "@/lib/site-config";

/**
 * The newsletter. Double opt-in, like fare alerts: signing up sends one email
 * with a confirm link, and nothing else is sent until it is used. Every
 * newsletter carries an unsubscribe link and the one-click header mail apps
 * show as their own Unsubscribe button.
 *
 * Sending is a queue: one NewsletterDelivery per person, worked through in
 * small batches (src/app/api/cron/newsletter), so a restart half way neither
 * loses nor repeats anyone.
 */
export const NEWSLETTER_CONSENT = "Email me the Thrill Rwanda newsletter: new trips, Tembera i Wacu dates and stories from Rwanda.";
export const NEWSLETTER_SOURCES = ["FOOTER", "BLOG"] as const;
export type NewsletterSource = (typeof NEWSLETTER_SOURCES)[number];

/** Per run; the job runs every five minutes, so a mailbox provider sees a steady trickle. */
export const BATCH = 40;
export const MAX_ATTEMPTS = 3;
const LEASE_MS = 10 * 60_000;
/** Sign-ups never confirmed are deleted after this long. */
export const UNCONFIRMED_DAYS = 30;

export const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;
/** People who confirmed and have not left. */
export const ACTIVE = { confirmedAt: { not: null }, unsubscribedAt: null } as const;

const normalEmail = (email: string) => email.trim().toLowerCase();

/** Emails the confirm link. Does nothing for someone already on the list, and the caller says the same either way. */
export async function subscribeNewsletter(rawEmail: string, source: NewsletterSource, send: EmailTransport = sendOutboxEmail, brand?: SiteInfo): Promise<void> {
  const email = normalEmail(rawEmail);
  const existing = await db.newsletterSubscriber.findUnique({ where: { email } });
  if (existing?.confirmedAt && !existing.unsubscribedAt) return;
  const token = randomBytes(24).toString("base64url");
  const row = await db.newsletterSubscriber.upsert({
    where: { email },
    // Someone who left stays off the list until they confirm again.
    // The date starts again too, or the clean-up below would delete a second try within minutes.
    update: { token, source, consentText: NEWSLETTER_CONSENT, confirmedAt: null, createdAt: new Date() },
    create: { email, token, source, consentText: NEWSLETTER_CONSENT },
  });
  const mail = renderEmail(
    {
      subject: "Confirm your subscription to Thrill Rwanda",
      preheader: "One click and you are on the list.",
      heading: "One last step",
      paragraphs: [
        "You asked for our newsletter: new trips, Tembera i Wacu dates and stories from Rwanda. Confirm below and you are on the list.",
        "If you did not ask for this, ignore this email: nothing more will be sent.",
      ],
      cta: { label: "Confirm my subscription", href: `/newsletter/${token}` },
    },
    brand ?? (await getSite()),
  );
  await send(email, mail, `newsletter-confirm-${row.id}-${token.slice(0, 8)}`);
}

export async function confirmNewsletter(token: string): Promise<boolean> {
  if (!TOKEN.test(token)) return false;
  const row = await db.newsletterSubscriber.findUnique({ where: { token } });
  if (!row) return false;
  if (row.confirmedAt) return !row.unsubscribedAt;
  await db.newsletterSubscriber.update({ where: { id: row.id }, data: { confirmedAt: new Date(), unsubscribedAt: null } });
  return true;
}

export async function leaveNewsletter(token: string): Promise<boolean> {
  if (!TOKEN.test(token)) return false;
  const row = await db.newsletterSubscriber.findUnique({ where: { token } });
  if (!row) return false;
  if (!row.unsubscribedAt) await db.newsletterSubscriber.update({ where: { id: row.id }, data: { unsubscribedAt: new Date() } });
  return true;
}

export type Letter = { subject: string; message: string; buttonLabel: string | null; buttonHref: string | null };

/** Blank lines separate paragraphs, as people type them. */
export const letterParagraphs = (message: string) => message.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

export function renderLetter(letter: Letter, brand: SiteInfo, token: string | null): RenderedEmail & { headers?: Record<string, string> } {
  const paragraphs = letterParagraphs(letter.message);
  const mail = renderEmail(
    {
      subject: letter.subject,
      preheader: paragraphs[0]?.slice(0, 140),
      paragraphs,
      ...(letter.buttonLabel && letter.buttonHref ? { cta: { label: letter.buttonLabel, href: letter.buttonHref } } : {}),
      footer: "You receive this because you subscribed on our website.",
      footerLink: { label: "Unsubscribe", href: token ? `/newsletter/${token}?leave=1` : "/" },
    },
    brand,
  );
  if (!token) return mail;
  return {
    ...mail,
    headers: {
      "List-Unsubscribe": `<${new URL(`/api/newsletter/${token}`, siteMeta.url)}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/** Puts a draft in the queue. Pressing Send twice queues it once. */
export async function queueIssue(id: string): Promise<{ ok: true; people: number } | { ok: false; reason: "no-email" | "nobody" | "already" }> {
  if (!emailChannel()) return { ok: false, reason: "no-email" };
  return db.$transaction(async (tx) => {
    const people = await tx.newsletterSubscriber.findMany({ where: ACTIVE, select: { id: true } });
    if (!people.length) return { ok: false as const, reason: "nobody" as const };
    const claimed = await tx.newsletterIssue.updateMany({ where: { id, status: "DRAFT" }, data: { status: "SENDING" } });
    if (!claimed.count) return { ok: false as const, reason: "already" as const };
    await tx.newsletterDelivery.createMany({ data: people.map((p) => ({ issueId: id, subscriberId: p.id })), skipDuplicates: true });
    return { ok: true as const, people: people.length };
  });
}

/** Sends the next few queued letters. Safe to run twice at once: each row is claimed before it is sent. */
export async function runNewsletter({ send = sendOutboxEmail, now = new Date(), limit = BATCH, brand: given }: { send?: EmailTransport; now?: Date; limit?: number; brand?: SiteInfo } = {}) {
  const stale = new Date(now.getTime() - LEASE_MS);
  const open = { OR: [{ status: "PENDING" }, { status: "SENDING", claimedAt: { lt: stale } }] };
  const rows = await db.newsletterDelivery.findMany({ where: open, orderBy: { id: "asc" }, take: limit, include: { issue: true, subscriber: true } });
  const brand = rows.length ? (given ?? (await getSite())) : null;
  let sent = 0;
  for (const row of rows) {
    const claimed = await db.newsletterDelivery.updateMany({ where: { id: row.id, ...open }, data: { status: "SENDING", claimedAt: now, attempts: { increment: 1 } } });
    if (!claimed.count) continue;
    // Read again: they may have left since the letter was queued.
    const person = await db.newsletterSubscriber.findFirst({ where: { id: row.subscriberId, ...ACTIVE } });
    if (!person) {
      await db.newsletterDelivery.update({ where: { id: row.id }, data: { status: "SKIPPED" } });
      continue;
    }
    try {
      await send(person.email, renderLetter(row.issue, brand!, person.token), `newsletter-${row.id}`);
      await db.newsletterDelivery.update({ where: { id: row.id }, data: { status: "SENT", sentAt: new Date() } });
      sent++;
    } catch (error) {
      const retry = !(error instanceof NotificationDeliveryError && !error.retryable) && row.attempts + 1 < MAX_ATTEMPTS;
      await db.newsletterDelivery.update({ where: { id: row.id }, data: { status: retry ? "PENDING" : "FAILED" } });
      // A temporary refusal is usually "too fast": leave the rest for the next run.
      if (retry) break;
    }
  }
  const finished = await db.newsletterIssue.updateMany({
    where: { status: "SENDING", deliveries: { none: { status: { in: ["PENDING", "SENDING"] } } } },
    data: { status: "SENT", sentAt: now },
  });
  const cutoff = new Date(now.getTime() - UNCONFIRMED_DAYS * 86_400_000);
  await db.newsletterSubscriber.deleteMany({ where: { confirmedAt: null, unsubscribedAt: null, createdAt: { lt: cutoff } } });
  return { sent, finished: finished.count };
}
