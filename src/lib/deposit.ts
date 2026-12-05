
export const DEFAULT_DEPOSIT_PERCENT = 30;

export function depositMinor(totalMinor: number, percent: number) {
  if (percent >= 100) return totalMinor;
  const wholeShillings = Math.ceil((totalMinor * percent) / 100 / 100) * 100;
  return Math.min(totalMinor, Math.max(100, wholeShillings));
}

export type NextCharge = { amountMinor: number; kind: "full" | "deposit" | "balance" | "instalment" };

/** The deposit for a total: whole francs for RWF, whole dollars (shillings) otherwise. */
export function depositFor(totalMinor: number, percent: number, currency = "USD") {
  return currency === "RWF" ? Math.min(totalMinor, Math.ceil((totalMinor * percent) / 100)) : depositMinor(totalMinor, percent);
}

/** Rounds a part payment up to a whole unit of the currency: francs, or whole dollars. */
function wholeUnits(amountMinor: number, currency: string) {
  return currency === "RWF" ? Math.ceil(amountMinor) : Math.ceil(amountMinor / 100) * 100;
}

/**
 * One instalment of a balance paid in parts: the balance after the deposit,
 * in equal whole-unit parts. Worked out from the totals alone, so the online
 * invoice (src/lib/collections/rules.ts) and the pages always agree.
 */
export function instalmentPart(totalMinor: number, depositMinorAmount: number, instalments: number, currency = "USD") {
  return wholeUnits(Math.max(0, totalMinor - depositMinorAmount) / Math.max(1, instalments), currency);
}

export function nextCharge(
  totalMinor: number,
  paidMinor: number,
  percent: number,
  currency = "USD",
  instalments = 0,
): NextCharge {
  const outstanding = Math.max(0, totalMinor - paidMinor);
  if (paidMinor > 0) {
    if (instalments > 1) {
      const part = Math.min(outstanding, instalmentPart(totalMinor, depositFor(totalMinor, percent, currency), instalments, currency));
      return { amountMinor: part, kind: part >= outstanding ? "balance" : "instalment" };
    }
    return { amountMinor: outstanding, kind: "balance" };
  }
  const deposit = Math.min(outstanding, depositFor(totalMinor, percent, currency));
  return { amountMinor: deposit, kind: deposit >= outstanding ? "full" : "deposit" };
}

/** The deposit share saved on a booking when it was made, or the fallback for bookings made before that. */
export function quotedDepositPercent(details: unknown, fallback: number) {
  const saved = (details as { depositPercent?: unknown } | null)?.depositPercent;
  return typeof saved === "number" && saved >= 1 && saved <= 100 ? saved : fallback;
}

/** The instalment count saved on a booking when it was made (0 or 1 means one balance payment). */
export function quotedInstalments(details: unknown) {
  const saved = (details as { instalments?: unknown } | null)?.instalments;
  return typeof saved === "number" && saved >= 0 && saved <= 3 ? Math.floor(saved) : 0;
}

const DAY = 86_400_000;

/** The last part is due 14 days before travel, and parts are at least a month apart. */
function lastDueDay(startDate: string) {
  return Date.parse(`${startDate}T00:00:00Z`) - 14 * DAY;
}

/**
 * How many balance payments a booking made today can have: the offer's plan,
 * cut down when travel is too close to spread payments a month apart.
 * Saved on the booking, so the plan never changes after it is made.
 */
export function effectiveInstalments(planned: number, startDate: string, today: string) {
  const room = Math.floor((lastDueDay(startDate) - Date.parse(`${today}T00:00:00Z`)) / (30 * DAY));
  const count = Math.max(1, Math.min(planned, room));
  return count > 1 ? count : 0;
}

export type ScheduledPayment = { label: string; amountMinor: number; due: string | null };

/**
 * The whole payment plan, for showing the client before and after they book:
 * the deposit now, then the balance in equal parts, the last due 14 days
 * before travel and the others spread evenly before it.
 */
export function paymentSchedule(input: {
  totalMinor: number;
  percent: number;
  currency: string;
  /** Already cut to fit (effectiveInstalments). 0 or 1: one balance payment. */
  instalments: number;
  startDate: string;
  today: string;
}): ScheduledPayment[] {
  const { totalMinor, percent, currency, instalments, startDate, today } = input;
  const first = nextCharge(totalMinor, 0, percent, currency);
  if (first.kind === "full") return [{ label: "Paid in full to book", amountMinor: totalMinor, due: null }];
  const count = Math.max(1, instalments);
  const lastDue = lastDueDay(startDate);
  const now = Date.parse(`${today}T00:00:00Z`);
  const step = Math.floor(Math.max(0, lastDue - now) / count);
  const schedule: ScheduledPayment[] = [{ label: "Deposit to book", amountMinor: first.amountMinor, due: null }];
  let paid = first.amountMinor;
  for (let i = 0; i < count; i++) {
    const charge = nextCharge(totalMinor, paid, percent, currency, count);
    schedule.push({
      label: count === 1 ? "Balance" : `Payment ${i + 2}`,
      amountMinor: charge.amountMinor,
      due: new Date(Math.max(now, lastDue - (count - 1 - i) * step)).toISOString().slice(0, 10),
    });
    paid += charge.amountMinor;
  }
  return schedule;
}
