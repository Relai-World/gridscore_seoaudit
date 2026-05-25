/**
 * seed-seo-pages.ts
 *
 * Generates all (area × configuration × budget) combinations, counts how many
 * properties in the Supabase materialized view match each one, and upserts the
 * results into the `seo_landing_pages` table.
 *
 * Run with:
 *   npx tsx scripts/seed-seo-pages.ts
 *
 * Requires env vars: SUPABASE_URL, SUPABASE_KEY (service-role key for writes)
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { LUXURY_VILLAS } from '../shared/luxuryVillas';
import { ULTRA_LUXURY_VILLAS } from '../shared/ultraLuxuryVillas';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY; // service-role key

if (!supabaseUrl || !supabaseKey) {
  console.error('❌  SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_KEY) must be set in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ─── Definitions ────────────────────────────────────────────────────────────

interface Area {
  slug: string;
  display: string;
  /** Strings to match against the MV `areaname` column (case-insensitive) */
  dbMatches: string[];
}

interface Config {
  slug: string;
  display: string;
  propertyType: 'flats' | 'villas' | 'plots';
  /** Values to match inside configurations[].type JSONB array */
  dbValues: string[];
}

interface Budget {
  slug: string;
  display: string;
  minBudget: number | null;
  maxBudget: number | null;
}

const AREAS: Area[] = [
  { slug: 'gachibowli',         display: 'Gachibowli',         dbMatches: ['gachibowli'] },
  { slug: 'tellapur',           display: 'Tellapur',           dbMatches: ['tellapur'] },
  { slug: 'kondapur',           display: 'Kondapur',           dbMatches: ['kondapur'] },
  { slug: 'hitech-city',        display: 'Hitech City',        dbMatches: ['hitech city', 'hi-tech city', 'hitec city', 'hitec'] },
  { slug: 'madhapur',           display: 'Madhapur',           dbMatches: ['madhapur'] },
  { slug: 'financial-district', display: 'Financial District', dbMatches: ['financial district'] },
  { slug: 'kokapet',            display: 'Kokapet',            dbMatches: ['kokapet'] },
  { slug: 'nanakramguda',       display: 'Nanakramguda',       dbMatches: ['nanakramguda'] },
  { slug: 'narsingi',           display: 'Narsingi',           dbMatches: ['narsingi'] },
  { slug: 'manikonda',          display: 'Manikonda',          dbMatches: ['manikonda'] },
  { slug: 'banjara-hills',      display: 'Banjara Hills',      dbMatches: ['banjara hills'] },
  { slug: 'jubilee-hills',      display: 'Jubilee Hills',      dbMatches: ['jubilee hills'] },
  { slug: 'kukatpally',         display: 'Kukatpally',         dbMatches: ['kukatpally'] },
  { slug: 'miyapur',            display: 'Miyapur',            dbMatches: ['miyapur'] },
  { slug: 'puppalaguda',        display: 'Puppalaguda',        dbMatches: ['puppalaguda'] },
  { slug: 'bachupally',         display: 'Bachupally',         dbMatches: ['bachupally'] },
  { slug: 'kompally',           display: 'Kompally',           dbMatches: ['kompally'] },
  { slug: 'kollur',             display: 'Kollur',             dbMatches: ['kollur'] },
  { slug: 'lb-nagar',           display: 'LB Nagar',           dbMatches: ['lb nagar', 'l.b. nagar', 'lb nagar'] },
  { slug: 'uppal',              display: 'Uppal',              dbMatches: ['uppal'] },
  { slug: 'shadnagar',          display: 'Shadnagar',          dbMatches: ['shadnagar'] },
  { slug: 'appa-junction',      display: 'Appa Junction',      dbMatches: ['appa junction'] },
  { slug: 'adibatla',           display: 'Adibatla',           dbMatches: ['adibatla'] },
  { slug: 'kismatpur',          display: 'Kismatpur',          dbMatches: ['kismatpur'] },
  { slug: 'mokila',             display: 'Mokila',             dbMatches: ['mokila'] },
];

const CONFIGS: Config[] = [
  { slug: '1-bhk',  display: '1 BHK',  propertyType: 'flats',  dbValues: ['1 BHK', '1BHK'] },
  { slug: '2-bhk',  display: '2 BHK',  propertyType: 'flats',  dbValues: ['2 BHK', '2BHK'] },
  { slug: '3-bhk',  display: '3 BHK',  propertyType: 'flats',  dbValues: ['3 BHK', '3BHK'] },
  { slug: '4-bhk',  display: '4 BHK',  propertyType: 'flats',  dbValues: ['4 BHK', '4BHK'] },
  { slug: '5-bhk',  display: '5 BHK',  propertyType: 'flats',  dbValues: ['5 BHK', '5BHK'] },
  { slug: 'villa',  display: 'Villa',  propertyType: 'villas', dbValues: ['Villa', 'Villas', 'villa', 'villas'] },
  { slug: 'plot',   display: 'Plot',   propertyType: 'plots',  dbValues: ['Plot', 'Plots', 'plot', 'plots'] },
];

const BUDGETS: Budget[] = [
  { slug: 'under-50-lakhs',      display: 'Under ₹50 Lakhs',       minBudget: null,     maxBudget: 5_000_000 },
  { slug: 'under-1-crore',       display: 'Under ₹1 Crore',        minBudget: null,     maxBudget: 10_000_000 },
  { slug: '1-crore-to-2-crore',  display: '₹1 Crore to ₹2 Crore', minBudget: 10_000_000, maxBudget: 20_000_000 },
  { slug: '2-crore-to-3-crore',  display: '₹2 Crore to ₹3 Crore', minBudget: 20_000_000, maxBudget: 30_000_000 },
  { slug: '3-crore-to-5-crore',  display: '₹3 Crore to ₹5 Crore', minBudget: 30_000_000, maxBudget: 50_000_000 },
  { slug: 'above-5-crore',       display: 'Above ₹5 Crore',        minBudget: 50_000_000, maxBudget: null },
];

// Minimum properties required to keep a page active
const MIN_PROPERTY_COUNT = 3;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildSlug(config: Config, budget: Budget, area: Area): string {
  // e.g. "2-bhk-flats-under-1-crore-in-gachibowli-hyderabad"
  return `${config.slug}-${config.propertyType}-${budget.slug}-in-${area.slug}-hyderabad`;
}

function buildTitle(config: Config, budget: Budget, area: Area): string {
  // e.g. "2 BHK Flats Under ₹1 Crore in Gachibowli, Hyderabad | RERA Verified | Relai"
  const type = config.propertyType.charAt(0).toUpperCase() + config.propertyType.slice(1);
  return `${config.display} ${type} ${budget.display} in ${area.display}, Hyderabad | RERA Verified | Relai`;
}

function buildH1(config: Config, budget: Budget, area: Area): string {
  const type = config.propertyType.charAt(0).toUpperCase() + config.propertyType.slice(1);
  return `${config.display} ${type} ${budget.display} in ${area.display}, Hyderabad`;
}

function buildDescription(config: Config, budget: Budget, area: Area, count: number): string {
  const type = config.propertyType;
  return (
    `Browse ${count}+ RERA-verified ${config.display} ${type} ${budget.display} in ${area.display}, Hyderabad. ` +
    `Get unbiased expert guidance, 45+ data-point analysis, and free advisory from Relai.`
  );
}

// ─── Count properties in the MV matching area + config + budget ───────────────

function getProjectType(projectName: string): 'flats' | 'villas' | 'plots' {
  if (!projectName) return 'flats';
  const name = projectName.toLowerCase();
  
  // 1. Check if it's explicitly in the luxury/ultra luxury villas list
  const isLuxury = LUXURY_VILLAS.some(v => v.toLowerCase() === name);
  const isUltraLuxury = ULTRA_LUXURY_VILLAS.some(v => v.toLowerCase() === name);
  if (isLuxury || isUltraLuxury) {
    return 'villas';
  }
  
  // 2. Check if the project name contains "villa" or "villas"
  if (name.includes('villa') || name.includes('villas')) {
    return 'villas';
  }
  
  // 3. Check if the project name contains "plot", "plots", "land", "layout", "farmland"
  if (name.includes('plot') || name.includes('plots') || name.includes('farmland') || name.includes('layout')) {
    return 'plots';
  }
  
  // 4. Default to flats
  return 'flats';
}

async function countProperties(area: Area, config: Config, budget: Budget): Promise<number> {
  // Fetch all properties for the area (small dataset per area).
  // Then filter by config and budget in memory — avoids complex JSONB Supabase filters.
  const { data, error } = await supabase
    .from('properties_hyderabad_projects_mvv')
    .select('configurations, min_budget, max_budget, areaname, projectname')
    .or(area.dbMatches.map((m) => `areaname.ilike.%${m}%`).join(','));

  if (error) {
    console.error(`  ⚠️  Query error for ${area.display}:`, error.message);
    return 0;
  }

  if (!data || data.length === 0) return 0;

  let count = 0;

  for (const row of data) {
    // ── Budget check ──────────────────────────────────────────────────────
    // Use the project-level min/max budget columns (parse as floats since they are bigints returned as strings)
    const rowMin = row.min_budget ? parseFloat(row.min_budget) : 0;
    const rowMax = row.max_budget ? parseFloat(row.max_budget) : 0;

    const aboveMin = budget.minBudget === null || rowMax >= budget.minBudget;
    const belowMax = budget.maxBudget === null || rowMin <= budget.maxBudget;
    if (!aboveMin || !belowMax) continue;

    // ── Property Type & Config check ──────────────────────────────────────
    const projType = getProjectType(row.projectname || '');
    
    // Check if the property type matches the config's property type
    if (projType !== config.propertyType) continue;

    // For flats, also check the specific BHK configuration
    if (config.propertyType === 'flats') {
      if (!Array.isArray(row.configurations)) continue;
      const targetBhkNum = config.slug.split('-')[0]; // e.g. "2" from "2-bhk"
      
      const hasBhk = row.configurations.some((c: any) => {
        const typeStr = c?.type !== undefined && c?.type !== null ? String(c.type) : '';
        const bhkStr = c?.BHK !== undefined && c?.BHK !== null ? String(c.BHK) : '';
        const val = (typeStr || bhkStr).toLowerCase();
        
        // Extract numeric part of configuration's BHK (e.g. "2" from "2BHK" or "2.5")
        const numStr = val.replace(/[^0-9.]/g, '');
        const num = parseInt(numStr);
        if (!isNaN(num) && num === parseInt(targetBhkNum)) {
          return true;
        }
        return val.includes(targetBhkNum);
      });
      
      if (!hasBhk) continue;
    }

    count++;
  }

  return count;
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🚀 Seeding seo_landing_pages table...\n');

  const rows: any[] = [];

  let total = 0;
  let skipped = 0;

  for (const area of AREAS) {
    for (const config of CONFIGS) {
      for (const budget of BUDGETS) {
        total++;
        const slug = buildSlug(config, budget, area);

        const count = await countProperties(area, config, budget);

        if (count < MIN_PROPERTY_COUNT) {
          skipped++;
          process.stdout.write(`  ⏭  ${slug} (${count} props)\n`);
          continue;
        }

        rows.push({
          slug,
          area_slug:        area.slug,
          area_display:     area.display,
          config_slug:      config.slug,
          config_display:   config.display,
          property_type:    config.propertyType,
          budget_slug:      budget.slug,
          budget_display:   budget.display,
          min_budget:       budget.minBudget,
          max_budget:       budget.maxBudget,
          page_title:       buildTitle(config, budget, area),
          meta_description: buildDescription(config, budget, area, count),
          h1_title:         buildH1(config, budget, area),
          property_count:   count,
          is_active:        true,
        });

        process.stdout.write(`  ✅ ${slug} (${count} props)\n`);
      }
    }
  }

  console.log(`\n📊 ${total} combinations checked. ${rows.length} valid, ${skipped} skipped.\n`);

  if (rows.length === 0) {
    console.log('Nothing to insert.');
    return;
  }

  // Upsert in batches of 100
  const BATCH = 100;
  let inserted = 0;

  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const { error } = await supabase
      .from('seo_landing_pages')
      .upsert(batch, { onConflict: 'slug' });

    if (error) {
      console.error('❌ Upsert error:', error.message);
      process.exit(1);
    }

    inserted += batch.length;
    console.log(`  📝 Upserted ${inserted}/${rows.length} rows…`);
  }

  // Mark any slug no longer valid as inactive
  const activeSlugs = rows.map((r) => r.slug);
  if (activeSlugs.length > 0) {
    const { error: deactivateError } = await supabase
      .from('seo_landing_pages')
      .update({ is_active: false })
      .not('slug', 'in', `(${activeSlugs.map((s) => `"${s}"`).join(',')})`);

    if (deactivateError) {
      console.warn('⚠️  Could not deactivate stale slugs:', deactivateError.message);
    }
  }

  console.log(`\n✅ Done! ${inserted} SEO landing pages upserted.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
