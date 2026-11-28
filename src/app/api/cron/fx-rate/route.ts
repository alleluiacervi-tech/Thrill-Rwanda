import { refreshMarketRate } from "@/lib/fx-rate";
import { runObservedWorker } from "@/lib/worker-health";

// Hourly: keeps the dollar to franc rate for online flight prices at the
// market rate (src/lib/fx-market.ts), while Admin → Flight fares follows the
// market. Called by the VPS scheduler with "Authorization: Bearer <CRON_SECRET>".

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runObservedWorker("fx-rate", () => refreshMarketRate(), (value) => (value.status === "updated" ? 1 : 0));
    return Response.json(result);
  } catch {
    // The heartbeat records the failure; the saved rate stays.
    return Response.json({ error: "No usable market rate; the saved rate stays." }, { status: 502 });
  }
}
