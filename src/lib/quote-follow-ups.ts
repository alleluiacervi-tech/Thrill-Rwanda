import { db } from "@/lib/db";

/**
 * The follow-up cadence after a quote: most clients who go quiet were
 * undecided, not lost. On days 2, 5 and 10 after the latest quote, an
 * unanswered case is put back at the top of its owner's follow-up list with
 * the step to take. People do the contacting; this only makes sure nobody is
 * forgotten. A case someone already scheduled sooner is left alone.
 */

const DAY = 86_400_000;

export const FOLLOW_UP_STEPS = [
  { day: 2, note: "Day 2 after the quote: check in on WhatsApp. Any questions on the plan or the price?" },
  { day: 5, note: "Day 5: remind them when the quoted price expires, and offer to adjust dates or style." },
  { day: 10, note: "Day 10: last call. If they are not going ahead, record the reason as Lost." },
] as const;

/** The step due for a quote issued at `issuedAt`, on the Kigali day of `now`. */
export function followUpStepFor(issuedAt: Date, now: Date) {
  const days = Math.floor((now.getTime() - issuedAt.getTime()) / DAY);
  return FOLLOW_UP_STEPS.find((s) => s.day === days) ?? null;
}

export async function scheduleQuoteFollowUps(now = new Date()) {
  const cases = await db.enquiry.findMany({
    where: { status: "QUOTE_SENT", quoteAcceptance: null },
    select: {
      id: true,
      version: true,
      ownerId: true,
      nextFollowUp: true,
      quoteVersions: { orderBy: { number: "desc" }, take: 1, select: { issuedAt: true, expiresAt: true } },
    },
    take: 500,
  });
  let flagged = 0;
  for (const c of cases) {
    const quote = c.quoteVersions[0];
    if (!quote) continue;
    const step = followUpStepFor(quote.issuedAt, now);
    if (!step) continue;
    if (c.nextFollowUp && c.nextFollowUp <= now) continue; // already waiting on someone
    // Optimistic: a staff edit in the same moment wins, and this tries again tomorrow.
    const updated = await db.enquiry.updateMany({
      where: { id: c.id, version: c.version },
      data: { nextFollowUp: now, version: { increment: 1 } },
    });
    if (!updated.count) continue;
    if (c.ownerId)
      await db.enquiryActivity.create({
        data: {
          enquiryId: c.id,
          actorId: c.ownerId,
          kind: "FOLLOW_UP_REMINDER",
          body: step.note,
          changes: { nextFollowUp: { to: now.toISOString() }, automatic: true },
        },
      });
    flagged++;
  }
  return flagged;
}
