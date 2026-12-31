-- Four optional texts for the trip page. Nullable columns only, so the running release is unaffected.
ALTER TABLE "tours" ADD COLUMN "accommodation" TEXT;
ALTER TABLE "tours" ADD COLUMN "transport" TEXT;
ALTER TABLE "tours" ADD COLUMN "requirements" TEXT;
ALTER TABLE "tours" ADD COLUMN "questions" TEXT;
