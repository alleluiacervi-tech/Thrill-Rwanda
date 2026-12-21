"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { SearchLimiter } from "@/lib/flight-shop-rules";
import { confirmFareAlert, stopFareAlert, subscribeFareAlert } from "@/lib/fare-alerts";

// Confirmation emails go to any address typed in, so sign-ups are limited per
// visitor and per address: no one can use the form to flood an inbox.
const perVisitor = new SearchLimiter(6, 60 * 60_000);
const perAddress = new SearchLimiter(2, 60 * 60_000);

export type FareAlertState = { status: "idle" } | { status: "done" | "error"; message: string };

const input = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  destination: z.string().regex(/^[A-Z]{3}$/),
  consent: z.literal("on", { message: "Tick the box so we may email you." }),
  // Left empty by people; filled by form bots.
  website: z.string().max(0).optional().or(z.literal("")),
});

export async function signUpFareAlert(_prev: FareAlertState, form: FormData): Promise<FareAlertState> {
  const parsed = input.safeParse({
    email: form.get("email"),
    destination: form.get("destination"),
    consent: form.get("consent") ?? undefined,
    website: form.get("website") ?? "",
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  // A bot that filled the hidden field gets the same answer and no email.
  if (parsed.data.website) return { status: "done", message: "Check your inbox to confirm the alert." };
  const h = await headers();
  const visitor = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!perVisitor.allow(visitor) || !perAddress.allow(parsed.data.email.toLowerCase())) {
    return { status: "error", message: "Too many sign-ups in a short time. Try again in an hour." };
  }
  try {
    const result = await subscribeFareAlert(parsed.data.email, parsed.data.destination);
    if (!result.ok) {
      return {
        status: "error",
        message: result.reason === "too-many" ? "That address already follows five routes. Stop one from its last email first." : "That destination is not one we track.",
      };
    }
    return {
      status: "done",
      message: result.alreadyConfirmed ? "This alert is already on. We will email you when fares drop." : "Check your inbox and confirm the alert. Nothing is sent until you do.",
    };
  } catch {
    return { status: "error", message: "We could not send the confirmation email just now. Try again in a few minutes." };
  }
}

/** Confirm and stop are buttons on the alert's page, not link clicks, so mail scanners that open links change nothing. */
export async function confirmFareAlertAction(token: string): Promise<FareAlertState> {
  const alert = await confirmFareAlert(token);
  return alert ? { status: "done", message: "Your fare alert is on." } : { status: "error", message: "This link has expired or the alert was stopped." };
}

export async function stopFareAlertAction(token: string): Promise<FareAlertState> {
  const alert = await stopFareAlert(token);
  return alert ? { status: "done", message: "Stopped. You will get no more fare alerts for this route." } : { status: "error", message: "We could not find this alert." };
}
