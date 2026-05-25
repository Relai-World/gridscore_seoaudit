-- Create the blogposts table to store blog posts migrated from MongoDB
CREATE TABLE IF NOT EXISTS blogposts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mongo_id TEXT UNIQUE, -- to store the original ObjectId for reference
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    excerpt TEXT,
    content TEXT,
    featured_image TEXT,
    category TEXT, -- storing the category name directly as seen in JSON
    status TEXT DEFAULT 'draft',
    author_id TEXT, -- storing the mongo author oid as text
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create an index on mongo_id for potential lookups
CREATE INDEX IF NOT EXISTS idx_blogposts_mongo_id ON blogposts(mongo_id);
-- Create an index on slug for fast lookups
CREATE INDEX IF NOT EXISTS idx_blogposts_slug ON blogposts(slug);

-- Add comment
COMMENT ON TABLE blogposts IS 'Stores blog posts migrated from MongoDB';
