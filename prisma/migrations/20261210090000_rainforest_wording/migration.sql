-- Wording only, on two catalogue trips. The source the park pages cite (Visit Rwanda) calls
-- Nyungwe "one of the oldest rainforests in Africa", not the oldest. The catalogue loader
-- leaves a trip already in the database as it is, so the two descriptions are corrected
-- here. A description edited in Admin since it was loaded no longer matches and is left alone.
-- Prices, dates, itineraries and approval are not touched.
UPDATE "tours"
SET "description" = replace("description", 'the canopy walkway above Africa''s oldest rainforest', 'the canopy walkway above one of Africa''s oldest rainforests')
WHERE "slug" = 'tembera-nyungwe-kivu-long-weekend'
  AND "description" LIKE '%the canopy walkway above Africa''s oldest rainforest%';

UPDATE "tours"
SET "description" = replace("description", 'Africa''s oldest rainforest: a dawn chimpanzee trek', 'One of Africa''s oldest rainforests: a dawn chimpanzee trek')
WHERE "slug" = 'nyungwe-chimps-canopy-3-day'
  AND "description" LIKE 'Africa''s oldest rainforest: a dawn chimpanzee trek%';
