import { FxportProvider } from "@/lib/fxport/client";
import { fxportConfig, selectedFlightProvider } from "@/lib/fxport/config";
import { SearchLimiter } from "@/lib/flight-shop-rules";

const limit = new SearchLimiter(60, 60_000);
const cache = new Map<string, { at: number; matches: Awaited<ReturnType<FxportProvider["airports"]>> }>();

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().replace(/\s+/g, " ").toLowerCase() ?? "";
  const config = fxportConfig();
  if (!config.ok || selectedFlightProvider() !== "fxport" || query.length < 2 || query.length > 64) return Response.json([]);
  const hit = cache.get(query);
  const now = Date.now();
  if (hit && now - hit.at < 3_600_000) return Response.json(hit.matches);
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!limit.allow(ip)) return Response.json([], { status: 429 });
  try {
    const matches = await new FxportProvider(config).airports(query);
    if (cache.size >= 1_000) cache.delete(cache.keys().next().value!);
    cache.set(query, { at: now, matches });
    return Response.json(matches);
  } catch {
    return Response.json([], { status: 503 });
  }
}
