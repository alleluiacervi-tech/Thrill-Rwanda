import { runFareAlerts } from "@/lib/fare-alerts";
import { runObservedWorker } from "@/lib/worker-health";

export const dynamic = "force-dynamic";

/** Daily, after the fare check: emails the confirmed alerts whose route got cheaper (src/lib/fare-alerts.ts). */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "Not configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return Response.json(await runObservedWorker("fare-alerts", () => runFareAlerts(), (r) => r.sent));
  } catch {
    return Response.json({ error: "Fare alerts failed" }, { status: 503 });
  }
}
