import { runNewsletter } from "@/lib/newsletter";
import { runObservedWorker } from "@/lib/worker-health";

export const dynamic = "force-dynamic";

/** Every few minutes: sends the next queued newsletters (src/lib/newsletter.ts). */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "Not configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return Response.json(await runObservedWorker("newsletter", () => runNewsletter(), (r) => r.sent));
  } catch {
    return Response.json({ error: "Newsletter failed" }, { status: 503 });
  }
}
