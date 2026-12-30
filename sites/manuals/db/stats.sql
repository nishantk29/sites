-- Counts for the pages, rewritten by the loading job after each batch. One pass over the library: device_stats is the
-- only query that reads every manual (about 176,000 row reads); the other two tables add up its few hundred rows.
-- (Three separate GROUP BYs over docs read about a million rows on D1's free allowance of 5 million a day.)
DELETE FROM device_stats;
INSERT INTO device_stats SELECT type, COALESCE(device, ''), brand_slug, COUNT(*) FROM docs GROUP BY type, COALESCE(device, ''), brand_slug;
DELETE FROM type_stats;
INSERT INTO type_stats SELECT type, brand_slug, SUM(n) FROM device_stats GROUP BY type, brand_slug;
-- A brand keeps the name it has; a new brand takes the first name in its id range (one row read, no scan).
INSERT INTO brand_stats (brand, brand_slug, n)
  SELECT (SELECT brand FROM docs WHERE id > s.brand_slug || '/' AND id < s.brand_slug || '0' LIMIT 1), s.brand_slug, SUM(s.n)
  FROM device_stats s GROUP BY s.brand_slug
  ON CONFLICT (brand_slug) DO UPDATE SET n = excluded.n;
DELETE FROM brand_stats WHERE brand_slug NOT IN (SELECT brand_slug FROM device_stats);
