-- Wording only, on one catalogue trip. The description said the Nyungwe canopy walkway is
-- "50 metres above the trees". Visit Rwanda's canopy walkway page, which the facts registry
-- quotes (canopy-walkway-height), gives it as 70 m high. The catalogue loader leaves a trip
-- already in the database as it is, so the description is corrected here. A description
-- edited in Admin since it was loaded no longer matches and is left alone.
-- Prices, dates, itineraries and approval are not touched.
UPDATE "tours"
SET "description" = replace("description", 'the suspended canopy walkway 50 metres above the trees', 'the suspended canopy walkway, 70 metres high')
WHERE "slug" = 'nyungwe-chimps-canopy-3-day'
  AND "description" LIKE '%the suspended canopy walkway 50 metres above the trees%';
