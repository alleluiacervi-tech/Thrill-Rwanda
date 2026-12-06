import { site } from "@/lib/site";

const PLACEHOLDER = "PASTE_CODE_HERE";

/**
 * thrillrwanda.com's IndexNow key. An IndexNow key is public by design (any
 * search engine reads it at /indexnow.txt to confirm a ping came from the
 * site), so it ships with the code. It applies only on that domain, so a
 * local or preview copy never pings for the live site.
 */
const SITE_KEY = { host: "thrillrwanda.com", key: "a1b92ffd967c09fdf773a5293921d891" } as const;

/** The IndexNow key: INDEXNOW_KEY on the host, else the live site's own key on its domain, else null. */
export function indexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (key && key !== PLACEHOLDER) return key;
  return new URL(site.url).hostname === SITE_KEY.host ? SITE_KEY.key : null;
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
