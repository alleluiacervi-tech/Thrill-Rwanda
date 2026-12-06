-- Duffel and FX-Port already return a slice duration. Keep it. Other sources do not send one.
ALTER TABLE "fare_snapshots" ADD COLUMN "duration_minutes" INTEGER;
