import { indexNowKey } from "@/lib/indexnow";

/** IndexNow key file. 404 until INDEXNOW_KEY is set on the host. */
export function GET() {
  const key = indexNowKey();
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
