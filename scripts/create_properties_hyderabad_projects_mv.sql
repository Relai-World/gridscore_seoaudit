-- Materialized view for /properties-hyderabad page with PROJECT GROUPING and CITY FILTERING
-- This groups multiple configuration rows (same project) into a single project entry
-- and filters ONLY Hyderabad properties.
--
-- Run in Supabase SQL Editor:
--   DROP MATERIALIZED VIEW IF EXISTS properties_hyderabad_projects_mvv;
--   -- Then paste and run this CREATE statement
--
-- Refresh periodically:
--   REFRESH MATERIALIZED VIEW properties_hyderabad_projects_mvv;
--   -- or concurrent (requires unique index):
--   REFRESH MATERIALIZED VIEW CONCURRENTLY properties_hyderabad_projects_mvv;

DROP MATERIALIZED VIEW IF EXISTS properties_hyderabad_projects_mvv;

CREATE MATERIALIZED VIEW properties_hyderabad_projects_mvv AS
WITH base AS (
  SELECT
    id,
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
    "GRID_Score",
    "GRID_Score_Breakdown",
    images
  FROM "unified_data_DataType_Raghu"
  -- CITY FILTER: Only active Hyderabad properties
  WHERE TRIM(city) = 'Hyderabad'
    AND isavailable = 'active'
),
keyed AS (
  SELECT
    -- Use RERA number as the project key since it uniquely identifies each project
    -- (all configurations of the same project share the same RERA number)
    rera_number AS project_key,
    *
  FROM base
)
SELECT
  -- Representative ID for each project (use the min ID from grouped rows)
  MIN(id) AS project_id,
  
  -- Project identification (take first value from ordered rows)
  (ARRAY_AGG(projectname ORDER BY id))[1] AS projectname,
  (ARRAY_AGG(buildername ORDER BY id))[1] AS buildername,
  (ARRAY_AGG(rera_number ORDER BY id))[1] AS rera_number,
  
  -- Location data (take first non-null)
  (ARRAY_AGG(areaname ORDER BY id))[1] AS areaname,
  (ARRAY_AGG(projectlocation ORDER BY id))[1] AS projectlocation,
  (ARRAY_AGG(google_place_id ORDER BY id))[1] AS google_place_id,
  (ARRAY_AGG(google_place_name ORDER BY id))[1] AS google_place_name,
  (ARRAY_AGG(google_place_address ORDER BY id))[1] AS google_place_address,
  (ARRAY_AGG(google_place_location ORDER BY id))[1] AS google_place_location,
  
  -- Ratings (take first)
  (ARRAY_AGG(google_place_rating ORDER BY id))[1] AS google_place_rating,
  (ARRAY_AGG(google_place_user_ratings_total ORDER BY id))[1] AS google_place_user_ratings_total,
  (ARRAY_AGG("GRID_Score" ORDER BY id))[1] AS grid_score,
  (ARRAY_AGG("GRID_Score_Breakdown" ORDER BY id) FILTER (WHERE "GRID_Score_Breakdown" IS NOT NULL))[1] AS grid_score_breakdown,
  
  -- Project type and community (take first)
  (ARRAY_AGG(project_type ORDER BY id))[1] AS project_type,
  (ARRAY_AGG(communitytype ORDER BY id))[1] AS communitytype,
  (ARRAY_AGG(possession_date ORDER BY id))[1] AS possession_date,
  (ARRAY_AGG(construction_status ORDER BY id))[1] AS construction_status,
  
  -- Price range across all configurations
  MIN(baseprojectprice) AS min_budget,
  MAX(baseprojectprice) AS max_budget,
  MIN(price_per_sft) AS min_price_per_sft,
  MAX(price_per_sft) AS max_price_per_sft,
  
  -- Aggregate all configurations into a JSONB array
  -- Sort by BHK (numeric part) and size
  JSONB_AGG(
    JSONB_BUILD_OBJECT(
      'type', bhk,
      'BaseProjectPrice', baseprojectprice,
      'PricePerSqft', price_per_sft,
      'sizeRange', sqfeet,
      'saleable_area', sqfeet,
      'facing', facing
    )
    ORDER BY
      -- Extract numeric part of BHK for proper sorting (1 BHK, 2 BHK, 3 BHK, etc.)
      CASE 
        WHEN bhk::text ~ '^[0-9]+' 
        THEN (regexp_replace(bhk::text, '[^0-9]', '', 'g'))::int 
        ELSE NULL 
      END,
      sqfeet
  ) AS configurations,
  
  -- Aggregate all unique image URLs from all grouped rows
  ARRAY(
    SELECT DISTINCT url
    FROM (
      SELECT UNNEST(images) AS url
      FROM keyed k2
      WHERE k2.project_key = keyed.project_key
      AND images IS NOT NULL
    ) AS all_images
    WHERE url IS NOT NULL AND url != ''
  ) AS images

FROM keyed
GROUP BY project_key;

-- Create unique index for concurrent refresh
CREATE UNIQUE INDEX IF NOT EXISTS properties_hyderabad_projects_mvv_project_id_idx
  ON properties_hyderabad_projects_mvv (project_id);

-- Grant access (adjust role name if needed)
-- GRANT SELECT ON properties_hyderabad_projects_mvv TO anon;
-- GRANT SELECT ON properties_hyderabad_projects_mvv TO authenticated;
