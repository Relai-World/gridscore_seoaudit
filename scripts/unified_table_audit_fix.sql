-- Unified Table Audit — Schema Fixes
-- This script addresses findings from the Unified Table Audit.

-- 1. Helper Function for Safe Casting (Optional but recommended for robust migration)
-- This allows us to handle non-date strings in columns like possession_date safely.
CREATE OR REPLACE FUNCTION public.safe_cast_to_timestamp(val text) 
RETURNS timestamptz AS $$
BEGIN
    IF val IS NULL OR val = '' OR val = 'N/A' OR val = '#N/A' THEN
        RETURN NULL;
    END IF;
    
    -- Try direct cast first
    BEGIN
        RETURN val::timestamptz;
    EXCEPTION WHEN OTHERS THEN
        -- Fallback to regex patterns commonly used in this dataset
        IF val ~ '^[0-9]{1,2}/[0-9]{4}$' THEN
            RETURN TO_DATE(val, 'MM/YYYY');
        ELSIF val ~ '^[0-9]{1,2}-[0-9]{4}$' THEN
            RETURN TO_DATE(val, 'MM-YYYY');
        ELSIF val ~ '^[0-9]{1,2}/[0-9]{2}$' THEN
            RETURN TO_DATE(val, 'MM/YY');
        ELSIF val ~ '^[0-9]{1,2}-[0-9]{2}$' THEN
            RETURN TO_DATE(val, 'MM-YY');
        ELSIF val ~ '^[0-9]{1,2}/[0-9]{1,2}/[0-9]{4}$' THEN
            RETURN TO_DATE(val, 'DD/MM/YYYY');
        ELSIF val ~ '^[0-9]{1,2}/[0-9]{1,2}/[0-9]{2}$' THEN
            RETURN TO_DATE(val, 'DD/MM/YY');
        ELSE
            RETURN NULL;
        END IF;
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.safe_cast_to_int(val text) 
RETURNS integer AS $$
BEGIN
    IF val IS NULL OR val = '' OR val = 'N/A' OR val = '#N/A' THEN
        RETURN NULL;
    END IF;
    RETURN val::integer;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.safe_cast_to_numeric(val text) 
RETURNS numeric AS $$
BEGIN
    IF val IS NULL OR val = '' OR val = 'N/A' OR val = '#N/A' THEN
        RETURN NULL;
    END IF;
    RETURN val::numeric;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 2. Apply migrations to unified_data_DataType_Raghu and unified_data_DataType_Raghu
DO $$
DECLARE
    t_name TEXT;
    tables_to_fix TEXT[] := ARRAY['unified_data_DataType_Raghu', 'unified_data_DataType_Raghu'];
BEGIN
    FOREACH t_name IN ARRAY tables_to_fix LOOP
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = t_name AND table_schema = 'public') THEN
            RAISE NOTICE 'Fixing table: %', t_name;

            -- A. Create area_standardized if it doesn't exist
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = t_name AND column_name = 'area_standardized') THEN
                EXECUTE format('ALTER TABLE %I ADD COLUMN area_standardized TEXT', t_name);
            END IF;

            -- B. Backfill area_standardized (Pick area_standardized as canonical)
            -- We update it from areaname, projectlocation, or google_place_address if it's currently null
            EXECUTE format('UPDATE %I SET area_standardized = COALESCE(NULLIF(areaname, ''#N/A''), NULLIF(projectlocation, ''#N/A''), NULLIF(google_place_address, ''#N/A'')) WHERE area_standardized IS NULL OR area_standardized = ''''', t_name);

            -- C. Add auditing columns
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = t_name AND column_name = 'last_audited_at') THEN
                EXECUTE format('ALTER TABLE %I ADD COLUMN last_audited_at TIMESTAMP WITH TIME ZONE', t_name);
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = t_name AND column_name = 'data_completeness_score') THEN
                EXECUTE format('ALTER TABLE %I ADD COLUMN data_completeness_score NUMERIC DEFAULT 0', t_name);
            END IF;

            -- D. Migrate Date fields from TEXT to TIMESTAMP
            -- project_launch_date, possession_date, createdat, updatedat
            EXECUTE format('ALTER TABLE %I ALTER COLUMN project_launch_date TYPE TIMESTAMP WITH TIME ZONE USING public.safe_cast_to_timestamp(project_launch_date)', t_name);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN possession_date TYPE TIMESTAMP WITH TIME ZONE USING public.safe_cast_to_timestamp(possession_date)', t_name);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN createdat TYPE TIMESTAMP WITH TIME ZONE USING public.safe_cast_to_timestamp(createdat)', t_name);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN updatedat TYPE TIMESTAMP WITH TIME ZONE USING public.safe_cast_to_timestamp(updatedat)', t_name);

            -- E. Migrate Google Places enrichment fields from TEXT to INTEGER/NUMERIC
            -- hospitals_count, schools_count, it_offices_count (Integer)
            -- connectivity_score, amenities_score, google_place_rating (Numeric)
            EXECUTE format('ALTER TABLE %I ALTER COLUMN hospitals_count TYPE INTEGER USING public.safe_cast_to_int(hospitals_count)', t_name);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN schools_count TYPE INTEGER USING public.safe_cast_to_int(schools_count)', t_name);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN it_offices_count TYPE INTEGER USING public.safe_cast_to_int(it_offices_count)', t_name);
            
            EXECUTE format('ALTER TABLE %I ALTER COLUMN connectivity_score TYPE NUMERIC USING public.safe_cast_to_numeric(connectivity_score)', t_name);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN amenities_score TYPE NUMERIC USING public.safe_cast_to_numeric(amenities_score)', t_name);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN google_place_rating TYPE NUMERIC USING public.safe_cast_to_numeric(google_place_rating)', t_name);

            -- F. Create index for the new canonical column
            EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I(area_standardized)', 'idx_' || t_name || '_area_standardized', t_name);

        END IF;
    END LOOP;
END $$;

-- Drop temporary helper functions (Optional - keep if you want them for future migrations)
-- DROP FUNCTION public.safe_cast_to_timestamp(text);
-- DROP FUNCTION public.safe_cast_to_int(text);
-- DROP FUNCTION public.safe_cast_to_numeric(text);
