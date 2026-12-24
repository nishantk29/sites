DELETE FROM brand_stats;
INSERT INTO brand_stats SELECT MIN(brand), brand_slug, COUNT(*) FROM docs GROUP BY brand_slug;
DELETE FROM type_stats;
INSERT INTO type_stats SELECT type, brand_slug, COUNT(*) FROM docs GROUP BY type, brand_slug;
DELETE FROM device_stats;
INSERT INTO device_stats SELECT type, COALESCE(device, ''), brand_slug, COUNT(*) FROM docs GROUP BY type, COALESCE(device, ''), brand_slug;
