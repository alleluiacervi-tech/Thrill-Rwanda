import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { renderEmail } from "@/lib/email/template";
import { getFareBoard, type BoardFare } from "@/lib/fare-board";
import { allDestinations, routePath } from "@/lib/flight-destinations";
import { sendOutboxEmail } from "@/lib/notification-worker";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";

/**
 * Fare alerts: "tell me when flights from Kigali to Nairobi get cheaper".
 *
 * Double opt-in. Signing up sends one email with a confirm link; nothing else
 * is sent until it is confirmed. The daily fare check then compares each
 * destination's lowest fare with the one the alert last saw, and writes only
 * when it has dropped by at least DROP_PERCENT, no more than once every
 * MIN_DAYS_BETWEEN days. Every email has a one-click stop link. The fares are
 * past fares from our daily check, and the emails say so.
 */

export const DROP_PERCENT = 5;
export const MIN_DAYS_BETWEEN = 3;
export const MAX_ALERTS_PER_EMAIL = 5;

export const alertPlace = (code: string) => allDestinations.find((d) => d.code === code) ?? null;

/** Minor units of a board fare (RWF has none in this system). */
const minorOf = (fare: BoardFare) => Math.round(fare.amount.value * (fare.amount.currency === "RWF" ? 1 : 100));

export type AlertState = { lastFareMinor: number | null; lastCurrency: string | null; lastSentAt: Date | null };

/**
 * What to do with today's lowest fare for one alert:
 * - `baseline`: first fare seen since confirming; remember it, send nothing.
 * - `send`: it dropped enough, and the last email was long enough ago.
 * - `skip`: nothing to send. The reference fare stays as it was, so small
 *   daily drops add up to one email instead of none.
 */
export function alertDecision(state: AlertState, fare: { minor: number; currency: string }, now: Date): "baseline" | "send" | "skip" {
  if (state.lastFareMinor === null || state.lastCurrency !== fare.currency) return "baseline";
  const drop = ((state.lastFareMinor - fare.minor) / state.lastFareMinor) * 100;
  if (drop < DROP_PERCENT) return "skip";
  if (state.lastSentAt && now.getTime() - state.lastSentAt.getTime() < MIN_DAYS_BETWEEN * 86_400_000) return "skip";
  return "send";
}

const normalEmail = (email: string) => email.trim().toLowerCase();

export type SubscribeResult = { ok: true; alreadyConfirmed: boolean } | { ok: false; reason: "unknown-destination" | "too-many" };

/** Creates (or re-sends) an alert and emails the confirm link. Never reveals whether an address already had alerts. */
export async function subscribeFareAlert(rawEmail: string, destination: string): Promise<SubscribeResult> {
  const place = alertPlace(destination);
  if (!place) return { ok: false, reason: "unknown-destination" };
  const email = normalEmail(rawEmail);
  const existing = await db.fareAlert.findUnique({ where: { email_destination: { email, destination } } });
  if (existing?.confirmedAt && !existing.stoppedAt) return { ok: true, alreadyConfirmed: true };
  if (!existing) {
    const active = await db.fareAlert.count({ where: { email, stoppedAt: null } });
    if (active >= MAX_ALERTS_PER_EMAIL) return { ok: false, reason: "too-many" };
  }
  const token = randomBytes(24).toString("base64url");
  const alert = existing
    ? await db.fareAlert.update({ where: { id: existing.id }, data: { token, stoppedAt: null, confirmedAt: null, lastFareMinor: null, lastCurrency: null } })
    : await db.fareAlert.create({ data: { email, destination, token } });

  const site = await getSite();
  const mail = renderEmail(
    {
      subject: `Confirm your fare alert: Kigali to ${place.city}`,
      preheader: "One click and we will tell you when fares drop.",
      heading: `Fares from Kigali to ${place.city}`,
      paragraphs: [
        `You asked to hear when fares from Kigali to ${place.city} drop. Confirm below and we will email you when our daily check finds a fare at least ${DROP_PERCENT}% lower than the last one we told you about, and never more than once every ${MIN_DAYS_BETWEEN} days.`,
        "If you did not ask for this, ignore this email: nothing more will be sent.",
      ],
      cta: { label: "Confirm the alert", href: `/fare-alerts/${alert.token}` },
    },
    site,
  );
  await sendOutboxEmail(email, mail, `fare-alert-confirm-${alert.id}-${token.slice(0, 8)}`);
  return { ok: true, alreadyConfirmed: false };
}

export async function confirmFareAlert(token: string) {
  const alert = await db.fareAlert.findUnique({ where: { token } });
  if (!alert || alert.stoppedAt) return null;
  return alert.confirmedAt ? alert : db.fareAlert.update({ where: { id: alert.id }, data: { confirmedAt: new Date() } });
}

export async function stopFareAlert(token: string) {
  const alert = await db.fareAlert.findUnique({ where: { token } });
  if (!alert) return null;
  return alert.stoppedAt ? alert : db.fareAlert.update({ where: { id: alert.id }, data: { stoppedAt: new Date() } });
}

/** After the daily fare check: emails the alerts whose fare dropped. Returns how many were sent. */
export async function runFareAlerts(now = new Date()): Promise<{ checked: number; sent: number }> {
  const alerts = await db.fareAlert.findMany({ where: { confirmedAt: { not: null }, stoppedAt: null } });
  if (!alerts.length) return { checked: 0, sent: 0 };
  const board = await getFareBoard(now);
  const lowest = new Map<string, BoardFare>();
  for (const fare of [...board.cheap, ...board.deals]) {
    const held = lowest.get(fare.place.code);
    if (!held || (held.amount.currency === fare.amount.currency && fare.amount.value < held.amount.value)) lowest.set(fare.place.code, fare);
  }
  const site = await getSite();
  let sent = 0;
  for (const alert of alerts) {
    const fare = lowest.get(alert.destination);
    if (!fare) continue;
    const current = { minor: minorOf(fare), currency: fare.amount.currency };
    const decision = alertDecision(alert, current, now);
    if (decision === "skip") continue;
    if (decision === "send") {
      const place = fare.place;
      const mail = renderEmail(
        {
          subject: `Kigali to ${place.city} now from ${fare.price}`,
          preheader: `Down from your last alert. Found by our daily fare check.`,
          heading: `Kigali to ${place.city}: ${fare.price}`,
          paragraphs: [
            `Our daily fare check found a one-way economy fare from Kigali to ${place.city} for ${fare.price}, departing ${fare.date}, with ${fare.airline}.`,
            "Fares change by the hour, so this is what we found, not a price we can hold. Search to see today's fare, or ask the desk to quote your dates.",
          ],
          cta: { label: `See fares to ${place.city}`, href: `${routePath(place)}?utm_source=fare-alert` },
          note: `Stop these emails: ${new URL(`/fare-alerts/${alert.token}?stop=1`, siteMeta.url).toString()}`,
        },
        site,
      );
      try {
        await sendOutboxEmail(alert.email, mail, `fare-alert-${alert.id}-${now.toISOString().slice(0, 10)}`);
        sent++;
      } catch {
        // Not sent: keep the old reference so tomorrow's check tries again.
        continue;
      }
    }
    await db.fareAlert.update({
      where: { id: alert.id },
      data: { lastFareMinor: current.minor, lastCurrency: current.currency, ...(decision === "send" ? { lastSentAt: now } : {}) },
    });
  }
  return { checked: alerts.length, sent };
}
