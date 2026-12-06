import { site } from "@/lib/site";

const PLACEHOLDER = "PASTE_CODE_HERE";

/** The IndexNow key, or null until one is set. A blank or placeholder is unset. */
export function indexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key || key === PLACEHOLDER) return null;
  return key;
}

export type IndexNowResult = { sent: false; reason: "no-key" | "no-urls" } | { sent: true };

/**
 * Tell IndexNow and Bing that these paths changed. No-ops until INDEXNOW_KEY
 * is set, and never throws: a ping must not fail a save.
 */
export async function notifyIndexNow(paths: string[]): Promise<IndexNowResult> {
  const key = indexNowKey();
  if (!key) return { sent: false, reason: "no-key" };
  const urlList = [...new Set(paths.filter((path) => path.startsWith("/")))].map((path) => new URL(path, site.url).toString());
  if (urlList.length === 0) return { sent: false, reason: "no-urls" };
  const body = JSON.stringify({
    host: new URL(site.url).host,
    key,
    keyLocation: new URL("/indexnow.txt", site.url).toString(),
    urlList,
  });
  await Promise.all(
    ["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow"].map((endpoint) =>
      fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body,
      }).catch(() => undefined),
    ),
  );
  return { sent: true };
}
