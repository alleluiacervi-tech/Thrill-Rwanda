import { runObservedWorker } from "@/lib/worker-health";
import { scheduleQuoteFollowUps } from "@/lib/quote-follow-ups";

// Daily: put unanswered quotes back on their owner's follow-up list on days 2, 5 and 10
// (src/lib/quote-follow-ups.ts). Called with the CRON_SECRET.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const flagged = await runObservedWorker("quote-follow-ups", () => scheduleQuoteFollowUps(), (value) => value);
  return Response.json({ flagged });
}
