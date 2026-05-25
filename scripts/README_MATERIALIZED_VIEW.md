# Materialized View Setup for /properties-hyderabad

## Overview

The `/properties-hyderabad` page uses a materialized view `properties_hyderabad_projects_mvv` that:
1. **Filters** only Hyderabad properties (city filtering)
2. **Groups** multiple configuration rows into single project entries
3. **Aggregates** configurations (JSONB array) and images (text array)

## Setup Steps

### 1. Run the SQL in Supabase

1. Open your Supabase project
2. Go to **SQL Editor**
3. Copy and paste the contents of `create_properties_hyderabad_projects_mv.sql`
4. Click **Run**

### 2. Verify the View

```sql
-- Check how many projects are in the view
SELECT COUNT(*) FROM properties_hyderabad_projects_mvv;

-- Check a sample project
SELECT 
  project_id,
  projectname,
  buildername,
  areaname,
  min_budget,
  max_budget,
  jsonb_array_length(configurations) as config_count,
  array_length(images, 1) as image_count
FROM properties_hyderabad_projects_mvv
LIMIT 5;
```

### 3. Grant Access (if needed)

```sql
GRANT SELECT ON properties_hyderabad_projects_mvv TO anon;
GRANT SELECT ON properties_hyderabad_projects_mvv TO authenticated;
```

## City Filtering

The view filters Hyderabad properties using:

```sql
WHERE (
  google_place_address ILIKE '%Hyderabad%'
  OR google_place_address ILIKE '%Telangana%'
  OR projectlocation ILIKE '%Hyderabad%'
  OR areaname ILIKE '%Hyderabad%'
)
```

**If you have a dedicated `city` column**, modify the WHERE clause to:

```sql
WHERE LOWER(city) = 'hyderabad'
```

## Refreshing Data

When new properties are added or updated in `unified_data_DataType_Raghu`, refresh the view:

```sql
-- Standard refresh (locks the view during refresh)
REFRESH MATERIALIZED VIEW properties_hyderabad_projects_mvv;

-- Concurrent refresh (no locking, requires unique index)
REFRESH MATERIALIZED VIEW CONCURRENTLY properties_hyderabad_projects_mvv;
```

**Schedule regular refreshes** (e.g., daily at midnight):
- Use Supabase Edge Functions or
- Set up a cron job that calls the refresh via database function

## Troubleshooting

### No properties showing up

1. Check if city filter is too restrictive:
   ```sql
   -- See what values exist in location columns
   SELECT DISTINCT 
     google_place_address,
     projectlocation,
     areaname
   FROM "unified_data_DataType_Raghu"
   LIMIT 20;
   ```

2. Temporarily remove city filter to see all grouped projects:
   ```sql
   -- In the SQL file, comment out the WHERE clause in the base CTE
   -- WHERE (google_place_address ILIKE '%Hyderabad%' ...)
   ```

### Grouping issues (too many or too few projects)

The view groups by `project_key`:
- If `google_place_id` exists, it's used
- Otherwise, it's: `projectname + buildername + location`

Check grouping logic:
```sql
SELECT 
  project_key,
  COUNT(*) as row_count,
  STRING_AGG(DISTINCT projectname, ', ') as project_names
FROM (
  SELECT
    COALESCE(
      google_place_id,
      LOWER(TRIM(projectname)) || '|' ||
      LOWER(TRIM(buildername)) || '|' ||
      LOWER(TRIM(COALESCE(google_place_address, projectlocation, areaname, '')))
    ) AS project_key,
    projectname
  FROM "unified_data_DataType_Raghu"
  WHERE (
    google_place_address ILIKE '%Hyderabad%'
    OR projectlocation ILIKE '%Hyderabad%'
    OR areaname ILIKE '%Hyderabad%'
  )
) grouped
GROUP BY project_key
HAVING COUNT(*) > 1
ORDER BY row_count DESC
LIMIT 10;
```

## Frontend Integration

The `/properties-hyderabad` page (in `AllPropertiesPage.tsx`) queries this view directly:

```typescript
supabaseClient
  .from('properties_hyderabad_projects_mvv')
  .select('*', { count: 'exact' })
  .range(from, to);
```

Each row represents a **complete project** with:
- `project_id` - Unique project identifier
- `projectname`, `buildername`, `rera_number` - Project info
- `configurations` - JSONB array of all BHK types, prices, sizes
- `images` - Text array of Supabase Storage URLs
- `min_budget`, `max_budget` - Price range across all configs
- `google_place_location` - Lat/lng for map display
