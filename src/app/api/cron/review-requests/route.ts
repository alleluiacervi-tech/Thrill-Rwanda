import { runObservedWorker } from "@/lib/worker-health";
import { sendReviewRequests } from "@/lib/notifications";

// Daily: ask travellers whose trip ended a few days ago for a review
// (Admin > Settings > Trust and reviews). Called with the CRON_SECRET.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const asked = await runObservedWorker("review-requests", () => sendReviewRequests(), (value) => value);
  return Response.json({ asked });
}
