DELETE FROM brand_stats;
INSERT INTO brand_stats SELECT MIN(brand), brand_slug, COUNT(*) FROM docs GROUP BY brand_slug;
