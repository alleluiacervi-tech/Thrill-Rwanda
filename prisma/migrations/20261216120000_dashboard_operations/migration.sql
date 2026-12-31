-- Providers the desk manages without a login.
ALTER TABLE "providers" ALTER COLUMN "user_id" DROP NOT NULL;
ALTER TABLE "providers" ADD COLUMN "contact_name" TEXT;
ALTER TABLE "providers" ADD COLUMN "contact_email" TEXT;

-- One business, two registers: link a supplier to the provider it delivers for.
ALTER TABLE "suppliers" ADD COLUMN "provider_id" UUID;
CREATE UNIQUE INDEX "suppliers_provider_id_key" ON "suppliers"("provider_id");
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Photos added to the public library from the dashboard.
CREATE TABLE "library_photos" (
    "id" UUID NOT NULL,
    "src" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'own',
    "credit" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "library_photos_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "library_photos_is_published_sort_order_idx" ON "library_photos"("is_published", "sort_order");
