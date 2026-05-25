-- Materialized view for /properties-hyderabad page.
-- Source: base table unified_data_DataType_Raghu (quote if your table has mixed-case name).
-- Run this in Supabase SQL Editor, then refresh periodically:
--   REFRESH MATERIALIZED VIEW properties_hyderabad_listing_mv;
--   -- or with concurrent refresh (requires unique index below):
--   REFRESH MATERIALIZED VIEW CONCURRENTLY properties_hyderabad_listing_mv;

-- DROP MATERIALIZED VIEW IF EXISTS properties_hyderabad_listing_mv;

CREATE MATERIALIZED VIEW properties_hyderabad_listing_mv AS
SELECT
  id,
  -- IMPORTANT: ensure base table has an `images` column (text[] or jsonb)
  -- that stores fully-qualified Supabase Storage URLs. This column lets
  -- the frontend show real property images instead of placeholders.
  images,
  rera_number,
  projectname,
  buildername,
  baseprojectprice,
  projectlocation,
  project_type,
  communitytype,
  possession_date,
  construction_status,
  price_per_sft,
  bhk,
  sqfeet,
  facing,
  areaname,
  google_place_id,
  google_place_name,
  google_place_address,
  google_place_location,
  google_place_rating,
  google_place_user_ratings_total,
  "GRID_Score"
-- Use quoted name if your table has mixed case; otherwise use: FROM unified_data_datatype_raghu;
FROM "unified_data_DataType_Raghu";

-- Optional: unique index so you can use REFRESH MATERIALIZED VIEW CONCURRENTLY
CREATE UNIQUE INDEX IF NOT EXISTS properties_hyderabad_listing_mv_id_idx
  ON properties_hyderabad_listing_mv (id);

-- Grant usage so the app role can read the MV (adjust role name if needed)
-- GRANT SELECT ON properties_hyderabad_listing_mv TO your_app_role;
