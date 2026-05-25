-- Create the blogcategories table to store blog categories migrated from MongoDB
CREATE TABLE IF NOT EXISTS blogcategories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    mongo_id TEXT -- to store the original ObjectId for reference
);

-- Create an index on mongo_id for potential lookups
CREATE INDEX IF NOT EXISTS idx_blogcategories_mongo_id ON blogcategories(mongo_id);

-- Add comment
COMMENT ON TABLE blogcategories IS 'Stores blog categories migrated from MongoDB';
