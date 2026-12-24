-- Thrill Art Gallery: pieces posted from Admin → Art Gallery (src/lib/art-store.ts).
CREATE TABLE "art_pieces" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "maker" TEXT,
    "origin" TEXT,
    "story" TEXT NOT NULL,
    "materials" TEXT,
    "size" TEXT,
    "price_rwf" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "images" TEXT[],
    "alt" TEXT NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "art_pieces_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "art_pieces_slug_key" ON "art_pieces"("slug");
CREATE INDEX "art_pieces_is_published_sort_order_idx" ON "art_pieces"("is_published", "sort_order");
