import { airfareIndexCsv } from "@/lib/airfare-index";
import { getRouteEngine } from "@/lib/route-engine";
import { site } from "@/lib/site";

// Read at request time (cached at the edge for an hour), so a build never depends on the fare table.
export const dynamic = "force-dynamic";

/** The Kigali Airfare Index as CSV, for the Dataset's download link. */
export async function GET() {
  const engine = await getRouteEngine();
  if (!engine.reachable) return new Response("Fare data is not available right now.\n", { status: 503 });
  return new Response(airfareIndexCsv(engine.routes, site.url), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="kigali-airfare-index.csv"',
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
