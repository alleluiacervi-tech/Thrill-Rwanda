import { matchSecret } from "@/lib/collections/webhooks";
import { sweepPaidDateChanges } from "@/lib/date-changes";
import { runOnlineTicketing } from "@/lib/flight-autoticket";
import { runObservedWorker } from "@/lib/worker-health";

// Booking with an airline can take two minutes; a few files may run in one pass.
export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const token = request.headers.get("authorization") ?? "";
  if (!secret || secret.length < 32 || !matchSecret(token, `Bearer ${secret}`)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    // Paid date changes go to the desk first: it is quick and never calls a supplier. Its failure must not stop ticketing.
    const dateChanges = await runObservedWorker("date-changes", sweepPaidDateChanges, (value) => value.moved).catch(() => null);
    const result = await runObservedWorker("online-ticketing", runOnlineTicketing, (value) => value.ticketed + value.delivered);
    return Response.json({ ...result, dateChanges }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Online ticketing unavailable" }, { status: 503 });
  }
}
