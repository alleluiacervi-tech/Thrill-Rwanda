-- National parks a trip visits, so park pages can list the trips that go there.
ALTER TABLE "tours" ADD COLUMN "parks" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- The catalogue trips as loaded (scripts/catalogue/trips.ts), from their itineraries.
UPDATE "tours" SET "parks" = ARRAY['volcanoes'] WHERE "slug" IN ('gorilla-trek-escape-3-day-comfort', 'gorilla-trek-escape-3-day-premium', 'gorillas-golden-monkeys-4-day', 'conference-gorilla-day', 'tembera-musanze-weekend');
UPDATE "tours" SET "parks" = ARRAY['akagera'] WHERE "slug" IN ('akagera-big-five-2-day', 'tembera-akagera-day-out', 'tembera-explorer-5-day');
UPDATE "tours" SET "parks" = ARRAY['nyungwe'] WHERE "slug" IN ('nyungwe-chimps-canopy-3-day', 'tembera-nyungwe-kivu-long-weekend');
UPDATE "tours" SET "parks" = ARRAY['volcanoes', 'akagera'] WHERE "slug" = 'rwanda-classic-5-day';
UPDATE "tours" SET "parks" = ARRAY['volcanoes', 'akagera', 'nyungwe'] WHERE "slug" IN ('rwanda-classic-7-day', 'rwanda-grand-safari-10-day-comfort', 'rwanda-grand-safari-10-day-premium');
UPDATE "tours" SET "parks" = ARRAY['volcanoes', 'akagera', 'nyungwe', 'gishwati-mukura'] WHERE "slug" = 'tembera-grand-tour-10-day';
-- Any other trip whose destination names a park.
UPDATE "tours" SET "parks" = ARRAY['volcanoes'] WHERE cardinality("parks") = 0 AND "destination" ILIKE 'Volcanoes%';
UPDATE "tours" SET "parks" = ARRAY['akagera'] WHERE cardinality("parks") = 0 AND "destination" ILIKE 'Akagera%';
UPDATE "tours" SET "parks" = ARRAY['nyungwe'] WHERE cardinality("parks") = 0 AND "destination" ILIKE 'Nyungwe%';
UPDATE "tours" SET "parks" = ARRAY['gishwati-mukura'] WHERE cardinality("parks") = 0 AND "destination" ILIKE 'Gishwati%';
