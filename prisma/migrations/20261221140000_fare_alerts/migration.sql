-- Fare alerts: double opt-in emails when fares from Kigali drop (src/lib/fare-alerts.ts).
CREATE TABLE "fare_alerts" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "confirmed_at" TIMESTAMPTZ,
    "stopped_at" TIMESTAMPTZ,
    "last_fare_minor" INTEGER,
    "last_currency" TEXT,
    "last_sent_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fare_alerts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "fare_alerts_token_key" ON "fare_alerts"("token");
CREATE UNIQUE INDEX "fare_alerts_email_destination_key" ON "fare_alerts"("email", "destination");
CREATE INDEX "fare_alerts_confirmed_at_stopped_at_idx" ON "fare_alerts"("confirmed_at", "stopped_at");
