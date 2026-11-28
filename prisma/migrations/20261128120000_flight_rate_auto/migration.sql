-- The dollar to franc rate for online flights follows the market by default. Additive.
ALTER TABLE "site_settings" ADD COLUMN "flight_rate_auto" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "site_settings" ADD COLUMN "flight_rate_source" TEXT;
