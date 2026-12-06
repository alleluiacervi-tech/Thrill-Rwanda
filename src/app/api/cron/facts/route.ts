import { expiredFacts } from "@/lib/facts";
import { runObservedWorker } from "@/lib/worker-health";

export const dynamic = "force-dynamic";

/**
 * Nightly: the facts registry entries past their review date (src/lib/facts.ts).
 * An expired critical fact is already withheld from every page; this is the
 * list someone works through. The count shows on the worker health panel.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "Not configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const due = await runObservedWorker(
      "facts-review",
      async () =>
        expiredFacts(new Date()).map((fact) => ({
          key: fact.key,
          label: fact.label,
          critical: fact.critical,
          reviewBy: fact.reviewBy,
          owner: fact.owner,
          sourceUrl: fact.sourceUrl,
        })),
      (list) => list.length,
    );
    return Response.json({ due });
  } catch {
    return Response.json({ error: "Facts review failed" }, { status: 503 });
  }
}
