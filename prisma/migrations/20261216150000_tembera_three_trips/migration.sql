-- Tembera i Wacu becomes three products: 3, 5 and 10 days, one fixed price
-- each, on set dates (src/lib/tembera.ts). Nothing is deleted.

-- 1. Other lengths (day trips, weekends) come off the website. They stay in
--    Admin as drafts, to delete or refile.
UPDATE "tours"
SET "is_published" = false
WHERE "collection" = 'TEMBERA' AND "duration_days" NOT IN (3, 5, 10);

-- 2. A 3, 5 or 10 day trip that was priced several ways needs a person to set
--    its one price, so it goes back to "needs approval" before it shows again.
UPDATE "tours"
SET "offer_approval" = NULL, "is_published" = false
WHERE "collection" = 'TEMBERA'
  AND "duration_days" IN (3, 5, 10)
  AND (
    ("price_resident_minor" IS NOT NULL AND "price_resident_minor" <> "price_minor")
    OR ("price_non_resident_minor" IS NOT NULL AND "price_non_resident_minor" <> "price_minor")
    OR "price_child_minor" IS NOT NULL
    OR "single_supplement_minor" IS NOT NULL
  );

-- 3. One price, on set dates, for every Tembera trip.
UPDATE "tours"
SET "price_resident_minor" = NULL,
    "price_non_resident_minor" = NULL,
    "price_child_minor" = NULL,
    "single_supplement_minor" = NULL,
    "fixed_departures" = true
WHERE "collection" = 'TEMBERA';
