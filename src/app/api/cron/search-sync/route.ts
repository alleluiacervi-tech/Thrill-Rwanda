import { runSearchSync } from "@/lib/search-sync";
import { runObservedWorker } from "@/lib/worker-health";

export const dynamic = "force-dynamic";

/**
 * Every 15 minutes: compares the sitemaps with what search engines were last
 * told and announces new, changed and removed pages (src/lib/search-sync.ts).
 * A catalogue change already triggers a sync at once; this is the backstop for
 * anything that changed some other way (a deploy, a script, a direct edit).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "Not configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await runObservedWorker("search-sync", () => runSearchSync(), (r) =>
      r.ran ? r.added + r.changed + r.removed : 0,
    );
    return Response.json(result);
  } catch {
    return Response.json({ error: "Search sync failed" }, { status: 503 });
  }
}
