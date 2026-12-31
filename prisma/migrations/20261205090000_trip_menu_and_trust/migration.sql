-- Trip menu: series and styles, child and single rates, guaranteed departures,
-- per-offer deposits and instalments. Trust details and review requests.
ALTER TABLE "tours"
  ADD COLUMN "series" TEXT,
  ADD COLUMN "tier" TEXT,
  ADD COLUMN "price_child_minor" INTEGER,
  ADD COLUMN "single_supplement_minor" INTEGER,
  ADD COLUMN "min_to_run" SMALLINT,
  ADD COLUMN "deposit_percent" SMALLINT,
  ADD COLUMN "instalments" SMALLINT NOT NULL DEFAULT 0;

ALTER TABLE "tours"
  ADD CONSTRAINT "tours_deposit_percent_range" CHECK ("deposit_percent" IS NULL OR "deposit_percent" BETWEEN 1 AND 100),
  ADD CONSTRAINT "tours_instalments_range" CHECK ("instalments" BETWEEN 0 AND 3),
  ADD CONSTRAINT "tours_min_to_run_positive" CHECK ("min_to_run" IS NULL OR "min_to_run" >= 1);

CREATE INDEX "tours_series_idx" ON "tours" ("series");

ALTER TABLE "site_settings"
  ADD COLUMN "tour_operator_licence" TEXT,
  ADD COLUMN "ticketing_accreditation" TEXT,
  ADD COLUMN "review_request_days" SMALLINT NOT NULL DEFAULT 2;
