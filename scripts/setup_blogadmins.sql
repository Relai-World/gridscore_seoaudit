-- Create the blogadmins table to store admin users migrated from MongoDB
CREATE TABLE IF NOT EXISTS blogadmins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    mongo_id TEXT -- to store the original ObjectId for reference
);

-- Create an index on mongo_id for potential lookups
CREATE INDEX IF NOT EXISTS idx_blogadmins_mongo_id ON blogadmins(mongo_id);

-- Add comment
COMMENT ON TABLE blogadmins IS 'Stores blog admin users migrated from MongoDB';
