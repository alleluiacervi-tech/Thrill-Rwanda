"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { SearchLimiter } from "@/lib/flight-shop-rules";
import { confirmNewsletter, leaveNewsletter, NEWSLETTER_SOURCES, subscribeNewsletter } from "@/lib/newsletter";

// Like fare alerts: a confirmation goes to any address typed in, so sign-ups are limited per visitor and per address.
const perVisitor = new SearchLimiter(6, 60 * 60_000);
const perAddress = new SearchLimiter(2, 60 * 60_000);

export type NewsletterState = { status: "idle" } | { status: "done" | "error"; message: string };

// The same words whether or not the address is already on the list, so the form never tells a stranger who subscribes.
const DONE: NewsletterState = { status: "done", message: "Thank you. Check your inbox and confirm your address to join the list. Already subscribed? Then there is nothing to do." };

const input = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  source: z.enum(NEWSLETTER_SOURCES).catch("FOOTER"),
  consent: z.literal("on", { message: "Tick the box so we may email you." }),
});

export async function signUpNewsletter(_prev: NewsletterState, form: FormData): Promise<NewsletterState> {
  // Left empty by people; filled by form bots, who get the same answer and no email.
  if (form.get("website")) return DONE;
  const parsed = input.safeParse({ email: form.get("email"), source: form.get("source"), consent: form.get("consent") ?? undefined });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const h = await headers();
  const visitor = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!perVisitor.allow(visitor) || !perAddress.allow(parsed.data.email.toLowerCase())) {
    return { status: "error", message: "Too many sign-ups in a short time. Try again in an hour." };
  }
  try {
    await subscribeNewsletter(parsed.data.email, parsed.data.source);
    return DONE;
  } catch {
    return { status: "error", message: "We could not send the confirmation email just now. Try again in a few minutes." };
  }
}

/** Buttons on the page, not link clicks, so mail scanners that open links change nothing. */
export async function confirmNewsletterAction(token: string): Promise<NewsletterState> {
  return (await confirmNewsletter(token))
    ? { status: "done", message: "You are on the list. Murakoze, and welcome." }
    : { status: "error", message: "This link is no longer valid. Subscribe again at the foot of any page." };
}

export async function leaveNewsletterAction(token: string): Promise<NewsletterState> {
  return (await leaveNewsletter(token))
    ? { status: "done", message: "Done. You will get no more newsletters from us." }
    : { status: "error", message: "We could not find this subscription. Write to us and we will remove you by hand." };
}
