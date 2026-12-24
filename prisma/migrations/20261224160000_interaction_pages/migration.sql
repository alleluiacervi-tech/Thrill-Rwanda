-- Button presses by kind of page, beside the daily totals. New table only, so the running release is unaffected.
CREATE TABLE "interaction_page_daily" (
    "day" DATE NOT NULL,
    "page" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "placement" TEXT NOT NULL,
    "clicks" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "interaction_page_daily_pkey" PRIMARY KEY ("day","page","service","placement")
);
