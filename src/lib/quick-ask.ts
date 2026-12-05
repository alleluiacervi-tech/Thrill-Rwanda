import { z } from "zod";
import { JOURNEY_KEYS, JOURNEY_SERVICE } from "@/lib/journey-requests";

/**
 * The 30-second first ask: what, when, how many, and how to reply. Everything
 * else is asked in the conversation that follows, by a person. It lands in the
 * same enquiry inbox as the full request forms, marked as a quick request.
 */

export const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export const quickAskSchema = z
  .object({
    submissionKey: z.string().uuid(),
    service: z.enum(["TRIP", "FLIGHT", "GROUP", "EVENT", "GENERAL"]),
    journey: z.enum(JOURNEY_KEYS).or(z.literal("")).default(""),
    subject: z.string().trim().min(2, "Tell us which trip").max(160),
    month: z.string().trim().regex(MONTH, "Choose a month").or(z.literal("FLEXIBLE")),
    travellers: z.coerce.number().int().min(1, "At least one traveller").max(500, "For more than 500, call the desk"),
    residency: z.enum(["CITIZEN", "RESIDENT", "NON_RESIDENT", ""]).default(""),
    name: z.string().trim().min(2, "Enter your name").max(120),
    replyChannel: z.enum(["WHATSAPP", "EMAIL"]),
    contact: z.string().trim().max(254),
    page: z.string().trim().max(300).default(""),
    consent: z.literal(true, { error: "Please agree to be contacted about this request" }),
    website: z.string().max(0),
  })
  .superRefine((v, ctx) => {
    if (v.replyChannel === "EMAIL" && !z.string().email().safeParse(v.contact).success)
      ctx.addIssue({ code: "custom", path: ["contact"], message: "Enter a valid email address" });
    if (v.replyChannel === "WHATSAPP" && !/^\+?[\d ()-]{7,40}$/.test(v.contact))
      ctx.addIssue({ code: "custom", path: ["contact"], message: "Enter your WhatsApp number, with the country code" });
    if (v.journey && JOURNEY_SERVICE[v.journey] !== v.service)
      ctx.addIssue({ code: "custom", path: ["journey"], message: "This request does not match the selected service" });
  });

export type QuickAskState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> }
  | { status: "success"; reference: string };

export const monthLabel = (month: string) =>
  month === "FLEXIBLE"
    ? "flexible dates"
    : new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

