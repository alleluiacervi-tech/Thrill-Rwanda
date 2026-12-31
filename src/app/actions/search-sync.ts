"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { runSearchSync } from "@/lib/search-sync";
import { runObservedWorker } from "@/lib/worker-health";

export type SearchSyncState = { status: "idle" } | { status: "done" | "error"; message: string };

const GOOGLE: Record<string, string> = {
  sent: "Google was asked to re-read the sitemaps.",
  partial: "Google took some sitemaps; the next sync retries the rest.",
  failed: "Google refused the request: check the service account is an Owner in Search Console.",
  "not-configured": "Google is not connected yet, so it finds changes on its next visit to the sitemap.",
  nothing: "",
};

/** Runs a search sync straight away (Admin → Search). */
export async function syncSearchNow(_prev: SearchSyncState): Promise<SearchSyncState> {
  await requireAdmin();
  try {
    const result = await runObservedWorker("search-sync", () => runSearchSync(), (r) => (r.ran ? r.added + r.changed + r.removed : 0));
    revalidatePath("/admin/search");
    if (!result.ran) {
      return {
        status: "error",
        message:
          result.reason === "private"
            ? "The site is in private soft launch, so nothing is announced."
            : "The catalogue could not be read, so nothing was announced. Try again in a minute.",
      };
    }
    if (result.seeded) return { status: "done", message: "Every listed page is now tracked. From here on, changes are announced as they happen." };
    const total = result.added + result.changed + result.removed;
    if (!total) return { status: "done", message: "Nothing changed since the last sync." };
    return {
      status: "done",
      message: [
        `${result.added} new, ${result.changed} changed, ${result.removed} removed.`,
        result.indexNow === "sent" ? "Bing and other IndexNow engines were told." : "",
        GOOGLE[result.google],
      ]
        .filter(Boolean)
        .join(" "),
    };
  } catch {
    return { status: "error", message: "The sync failed. Try again in a few minutes." };
  }
}
