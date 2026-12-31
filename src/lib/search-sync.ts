import { createHash } from "node:crypto";
import { after } from "next/server";
import { db } from "@/lib/db";
import type { SitemapEntry } from "@/lib/sitemap-xml";

/**
 * Search sync: keeps search engines up to date with what the site lists.
 *
 * Each run builds every sitemap from the live data, fingerprints each page
 * (a trip's name, prices, days, photos and so on; see `content` on
 * SitemapEntry) and compares that with the table of URLs seen before. A page
 * that is new, changed or gone is then announced:
 *
 * - its sitemap lastmod becomes the moment the change was seen;
 * - IndexNow (Bing, Yandex, Seznam, Naver) is told the exact URLs;
 * - Google Search Console is asked to re-read the sitemaps
 *   (src/lib/google-search-console.ts), when credentials are set.
 *
 * It runs right after any catalogue change (refreshPublicCatalogue) and every
 * 15 minutes as a backstop, so nothing depends on remembering to call it.
 */

export type TrackedUrl = { url: string; fingerprint: string; changedAt: Date | null; removedAt: Date | null };

export type SearchDiff = {
  added: string[];
  changed: string[];
  removed: string[];
  /** Rows to write: new and changed pages (changedAt now) and returning pages. */
  upserts: { url: string; fingerprint: string; changedAt: Date | null }[];
  /** Pages that left the sitemaps. */
  removals: string[];
};

function stable(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, stable(v)]),
    );
  }
  return value;
}

/**
 * What a page says, as a short hash. Crawl hints (changefreq, priority) are
 * left out: changing them does not change the page.
 */
export function pageFingerprint(entry: SitemapEntry): string {
  const { content, changeFrequency: _c, priority: _p, ...rest } = entry;
  void _c;
  void _p;
  const basis = content === undefined ? rest : { ...rest, content };
  return createHash("sha256").update(JSON.stringify(stable(basis))).digest("base64url").slice(0, 22);
}

/**
 * Compares today's sitemap entries with the tracked table. On the very first
 * run (an empty table) everything is recorded without being called new, and
 * its date stays the page's own lastmod, if it has one.
 */
export function diffSearchUrls(entries: SitemapEntry[], tracked: TrackedUrl[], now: Date): SearchDiff {
  const byUrl = new Map(tracked.map((row) => [row.url, row]));
  const seeding = tracked.length === 0;
  const seen = new Set<string>();
  const diff: SearchDiff = { added: [], changed: [], removed: [], upserts: [], removals: [] };

  for (const entry of entries) {
    if (seen.has(entry.url)) continue;
    seen.add(entry.url);
    const fingerprint = pageFingerprint(entry);
    const row = byUrl.get(entry.url);
    if (seeding) {
      const own = entry.lastModified ? new Date(entry.lastModified) : null;
      diff.upserts.push({ url: entry.url, fingerprint, changedAt: own && !Number.isNaN(own.getTime()) ? own : null });
    } else if (!row || row.removedAt) {
      diff.added.push(entry.url);
      diff.upserts.push({ url: entry.url, fingerprint, changedAt: now });
    } else if (row.fingerprint !== fingerprint) {
      diff.changed.push(entry.url);
      diff.upserts.push({ url: entry.url, fingerprint, changedAt: now });
    }
  }
  for (const row of tracked) {
    if (!row.removedAt && !seen.has(row.url)) {
      diff.removed.push(row.url);
      diff.removals.push(row.url);
    }
  }
  return diff;
}

/** Each entry dated by its own data or, failing that, by the last change sync recorded. */
export async function withTrackedDates(entries: SitemapEntry[]): Promise<SitemapEntry[]> {
  const undated = entries.filter((e) => !e.lastModified).map((e) => e.url);
  if (!undated.length) return entries;
  try {
    const rows = await db.searchUrl.findMany({
      where: { url: { in: undated }, changedAt: { not: null } },
      select: { url: true, changedAt: true },
    });
    const dates = new Map(rows.map((r) => [r.url, r.changedAt!]));
    return entries.map((e) => (!e.lastModified && dates.has(e.url) ? { ...e, lastModified: dates.get(e.url) } : e));
  } catch {
    // A missing table (before the migration) or a database blip leaves the sitemap as built.
    return entries;
  }
}

export type SearchSyncResult =
  | { ran: false; reason: "private" | "catalogue-unavailable" }
  | {
      ran: true;
      seeded: boolean;
      added: number;
      changed: number;
      removed: number;
      indexNow: "sent" | "no-key" | "nothing";
      google: "sent" | "partial" | "not-configured" | "failed" | "nothing";
      edge: "sent" | "not-configured" | "failed" | "nothing";
    };

let running: Promise<SearchSyncResult> | null = null;

/** One sync at a time per server; a second call while one runs waits for it. */
/**
 * `catalogue`: called after a catalogue change, so the pages that list trips
 * are dropped from the edge cache even when no sitemap entry changed.
 */
export function runSearchSync(now = new Date(), trigger: "catalogue" | "schedule" = "schedule"): Promise<SearchSyncResult> {
  if (running) return running;
  running = sync(now, trigger).finally(() => {
    running = null;
  });
  return running;
}

async function sync(now: Date, trigger: "catalogue" | "schedule"): Promise<SearchSyncResult> {
  if (process.env.SOFT_LAUNCH_PRIVATE === "true") return { ran: false, reason: "private" };
  const [{ allSitemapEntries, SITEMAPS }, { listTours }, { site }] = await Promise.all([
    import("@/lib/sitemaps"),
    import("@/lib/catalogue"),
    import("@/lib/site"),
  ]);
  // The sitemaps treat a failed catalogue read as "no listings". Here that would
  // announce every trip as removed, so a sync stops when the catalogue cannot be read.
  try {
    await listTours();
  } catch {
    return { ran: false, reason: "catalogue-unavailable" };
  }

  const [entries, tracked] = await Promise.all([
    allSitemapEntries(),
    db.searchUrl.findMany({ select: { url: true, fingerprint: true, changedAt: true, removedAt: true } }),
  ]);
  const seeded = tracked.length === 0;
  const diff = diffSearchUrls(entries, tracked, now);

  await db.$transaction([
    ...diff.upserts.map((row) =>
      db.searchUrl.upsert({
        where: { url: row.url },
        create: { url: row.url, fingerprint: row.fingerprint, changedAt: row.changedAt, firstSeenAt: now },
        update: { fingerprint: row.fingerprint, changedAt: row.changedAt, removedAt: null },
      }),
    ),
    ...(diff.removals.length
      ? [db.searchUrl.updateMany({ where: { url: { in: diff.removals } }, data: { removedAt: now, changedAt: now } })]
      : []),
  ]);

  const touched = [...diff.added, ...diff.changed, ...diff.removed];
  let indexNow: "sent" | "no-key" | "nothing" = "nothing";
  let google: "sent" | "partial" | "not-configured" | "failed" | "nothing" = "nothing";
  // The first run only records what is there; there is nothing new to announce.
  if (!seeded && touched.length) {
    const { notifyIndexNow } = await import("@/lib/indexnow");
    const paths = touched.map((u) => new URL(u).pathname);
    const ping = await notifyIndexNow(paths);
    indexNow = ping.sent ? "sent" : ping.reason === "no-key" ? "no-key" : "nothing";

    const { submitSitemaps } = await import("@/lib/google-search-console");
    const sitemaps = [
      new URL("/sitemap.xml", site.url).toString(),
      ...SITEMAPS.map((name) => new URL(`/sitemaps/${name}.xml`, site.url).toString()),
    ];
    const submit = await submitSitemaps(sitemaps);
    google = !submit.sent
      ? submit.reason === "no-credentials"
        ? "not-configured"
        : "failed"
      : submit.failed.length === 0
        ? "sent"
        : submit.submitted.length
          ? "partial"
          : "failed";
  }

  // Cached copies at Cloudflare of what changed, and of the pages that list trips.
  const { purgeEdge } = await import("@/lib/cloudflare-purge");
  const stalePaths = [
    ...touched.map((u) => new URL(u).pathname),
    ...(trigger === "catalogue" ? ["/", "/tours", "/experiences", "/tembera-iwacu", "/national-parks", "/destinations"] : []),
  ];
  const edge = stalePaths.length ? await purgeEdge(stalePaths) : "nothing";

  return {
    ran: true,
    seeded,
    edge,
    added: diff.added.length,
    changed: diff.changed.length,
    removed: diff.removed.length,
    indexNow,
    google,
  };
}

/**
 * Runs a sync once the current response is sent. Called from
 * refreshPublicCatalogue, so every publish, edit, unpublish or delete is
 * announced within seconds. Outside a request (scripts, tests) it does
 * nothing; the scheduled sync picks the change up.
 */
export function scheduleSearchSync() {
  try {
    after(async () => {
      try {
        await runSearchSync();
      } catch {
        // Best effort: the 15-minute sync retries.
      }
    });
  } catch {
    // Not inside a request.
  }
}
