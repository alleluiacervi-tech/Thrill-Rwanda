-- Search sync: what the sitemaps listed, so changes can be announced (src/lib/search-sync.ts).
CREATE TABLE "search_urls" (
    "url" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "changed_at" TIMESTAMPTZ,
    "first_seen_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removed_at" TIMESTAMPTZ,

    CONSTRAINT "search_urls_pkey" PRIMARY KEY ("url")
);

CREATE INDEX "search_urls_removed_at_idx" ON "search_urls"("removed_at");
