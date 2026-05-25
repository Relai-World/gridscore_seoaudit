-- SEO Landing Pages table
-- Stores pre-generated combinations of (area × configuration × budget)
-- Each row = one SEO-friendly URL like /2-bhk-flats-under-1-crore-in-gachibowli-hyderabad

CREATE TABLE IF NOT EXISTS seo_landing_pages (
  id                SERIAL PRIMARY KEY,
  slug              TEXT UNIQUE NOT NULL,          -- URL slug: "2-bhk-flats-under-1-crore-in-gachibowli-hyderabad"
  area_slug         TEXT NOT NULL,                 -- "gachibowli"
  area_display      TEXT NOT NULL,                 -- "Gachibowli"
  config_slug       TEXT NOT NULL,                 -- "2-bhk"
  config_display    TEXT NOT NULL,                 -- "2 BHK"
  property_type     TEXT NOT NULL,                 -- "flats" | "villas" | "plots"
  budget_slug       TEXT NOT NULL,                 -- "under-1-crore"
  budget_display    TEXT NOT NULL,                 -- "Under ₹1 Crore"
  min_budget        BIGINT,                        -- 0  (NULL means no lower bound)
  max_budget        BIGINT,                        -- 10000000 (NULL means no upper bound)
  page_title        TEXT NOT NULL,                 -- <title> tag
  meta_description  TEXT NOT NULL,                 -- <meta name="description">
  h1_title          TEXT NOT NULL,                 -- visible H1 on the page
  property_count    INT NOT NULL DEFAULT 0,        -- cached count (refresh via seed script)
  is_active         BOOLEAN NOT NULL DEFAULT true, -- false = 404 (not enough properties)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast slug look-up (used on every page load)
CREATE UNIQUE INDEX IF NOT EXISTS seo_landing_pages_slug_idx ON seo_landing_pages (slug);

-- Partial indexes for common filter queries
CREATE INDEX IF NOT EXISTS seo_landing_pages_area_idx   ON seo_landing_pages (area_slug);
CREATE INDEX IF NOT EXISTS seo_landing_pages_config_idx ON seo_landing_pages (config_slug);
CREATE INDEX IF NOT EXISTS seo_landing_pages_active_idx ON seo_landing_pages (is_active) WHERE is_active = true;

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_seo_landing_pages_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_seo_landing_pages_updated_at ON seo_landing_pages;
CREATE TRIGGER trg_seo_landing_pages_updated_at
  BEFORE UPDATE ON seo_landing_pages
  FOR EACH ROW EXECUTE FUNCTION update_seo_landing_pages_updated_at();
