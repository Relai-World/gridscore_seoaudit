/**
 * populate-raghu-images.ts
 *
 * Images are ALREADY stored in Supabase Storage bucket `property_images/property_images/`.
 * This script simply:
 *   1. Lists all files in the Supabase Storage bucket
 *   2. Reads every row from "unified_data_DataType_Raghu"
 *   3. Matches each property to its image files using the naming convention
 *   4. Writes the Supabase Storage public URLs into the `images` column
 *
 * Naming convention in storage:
 *   {projectname}_{buildername}_{location}_{index}.jpg
 *   - Spaces → _20 (URL encoding)
 *   - Special chars → _ or __
 *   - Index: _0.jpg, _1.jpg, _2.jpg, ...
 *
 * Usage:
 *   npx tsx scripts/populate-raghu-images.ts
 *
 * Prerequisites:
 *   - The `images` column must exist on the table:
 *       ALTER TABLE "unified_data_DataType_Raghu"
 *       ADD COLUMN IF NOT EXISTS images text[];
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// ── Load .env ───────────────────────────────────────────────────────────
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
  console.log('✅ Loaded .env from', envPath);
} else {
  dotenv.config();
}

// ── Config ──────────────────────────────────────────────────────────────
const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY!;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false },
});

const TABLE = 'unified_data_DataType_Raghu';
const STORAGE_BUCKET = 'property_images';
const STORAGE_FOLDER = 'images/property_images'; // actual subfolder path inside bucket
const DB_BATCH_SIZE = 1000;

// ── Step 1: List ALL files in Supabase Storage ──────────────────────────

async function listAllStorageFiles(): Promise<string[]> {
  const allFiles: string[] = [];
  let offset = 0;
  const limit = 1000;
  let hasMore = true;

  console.log(`📂 Listing files in bucket "${STORAGE_BUCKET}/${STORAGE_FOLDER}"...`);

  while (hasMore) {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(STORAGE_FOLDER, {
        limit,
        offset,
        sortBy: { column: 'name', order: 'asc' },
      });

    if (error) {
      console.error('❌ Storage list error:', error.message);
      break;
    }

    if (!data || data.length === 0) {
      hasMore = false;
      break;
    }

    // Only include actual files (not folders)
    const files = data.filter((f) => f.name && !f.name.endsWith('/'));
    allFiles.push(...files.map((f) => f.name));

    if (data.length < limit) {
      hasMore = false;
    } else {
      offset += limit;
    }
  }

  console.log(`✅ Found ${allFiles.length} image files in storage`);
  return allFiles;
}

// ── Step 2: Build a lookup map from normalized name → file list ──────────

/**
 * Normalize a project name the same way the old migration script did:
 *   lowercase → replace non-alphanumeric with _ → collapse multiple _
 */
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, ''); // trim leading/trailing _
}

/**
 * Alternative normalization: spaces → _20 (the old URL-encoded style)
 */
function encodeNameStyle(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '_20');
}

/**
 * Build a map: normalized prefix → list of filenames that start with it.
 * We try multiple normalization strategies to maximize matches.
 */
function buildFileLookup(files: string[]): Map<string, string[]> {
  // We'll index files by their lowercase name for quick matching later
  return new Map(); // Not used — we'll do prefix matching per property
}

/**
 * Given a project name (and optionally builder/location), find matching files
 * from the storage file list.
 */
function findMatchingFiles(
  projectName: string,
  builderName: string,
  location: string,
  allFiles: string[],
): string[] {
  const normalizedProject = normalizeName(projectName);
  const encodedProject = encodeNameStyle(projectName);

  // Also try project + builder combo (how many files are named)
  const normalizedWithBuilder = builderName
    ? normalizeName(`${projectName} ${builderName}`)
    : '';
  const encodedWithBuilder = builderName
    ? encodeNameStyle(`${projectName} ${builderName}`)
    : '';

  // Also try project + location
  const normalizedWithLocation = location
    ? normalizeName(`${projectName} ${location}`)
    : '';
  const encodedWithLocation = location
    ? `${encodeNameStyle(projectName)}_20${location.toLowerCase().replace(/\s+/g, '_20')}`
    : '';

  const matched = allFiles.filter((file) => {
    const lowerFile = file.toLowerCase();

    // Strategy 1: file starts with normalized project name
    if (lowerFile.startsWith(normalizedProject)) return true;

    // Strategy 2: file starts with URL-encoded project name
    if (lowerFile.startsWith(encodedProject)) return true;

    // Strategy 3: project + builder
    if (normalizedWithBuilder && lowerFile.startsWith(normalizedWithBuilder)) return true;
    if (encodedWithBuilder && lowerFile.startsWith(encodedWithBuilder)) return true;

    // Strategy 4: project + location
    if (normalizedWithLocation && lowerFile.startsWith(normalizedWithLocation)) return true;
    if (encodedWithLocation && lowerFile.startsWith(encodedWithLocation)) return true;

    return false;
  });

  // Sort so _0, _1, _2 are in order
  matched.sort();

  return matched;
}

/**
 * Build the public URL for a file in Supabase Storage.
 */
function buildPublicUrl(fileName: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${STORAGE_FOLDER}/${fileName}`;
}

// ── Main ────────────────────────────────────────────────────────────────

async function main() {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║  Match Supabase Storage Images → Raghu Table             ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log('');
  console.log(`  Table          : ${TABLE}`);
  console.log(`  Storage bucket : ${STORAGE_BUCKET}/${STORAGE_FOLDER}`);
  console.log(`  Supabase URL   : ${SUPABASE_URL}`);
  console.log('');

  // 1. List all image files
  const allFiles = await listAllStorageFiles();
  if (allFiles.length === 0) {
    console.error('❌ No files found in storage. Aborting.');
    process.exit(1);
  }
  console.log('');

  // 2. Process DB rows in batches
  let offset = 0;
  let totalProcessed = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;
  let totalNoMatch = 0;
  let totalAlreadyHasImages = 0;
  let hasMore = true;

  while (hasMore) {
    const { data: rows, error } = await supabase
      .from(TABLE)
      .select('id, projectname, buildername, areaname, projectlocation, images')
      .range(offset, offset + DB_BATCH_SIZE - 1);

    if (error) {
      console.error('❌ Supabase fetch error:', error.message);
      break;
    }

    if (!rows || rows.length === 0) {
      hasMore = false;
      break;
    }

    console.log(`📦 Processing DB rows ${offset + 1}–${offset + rows.length}...`);

    for (const row of rows) {
      totalProcessed++;
      const projectName = row.projectname || '';
      const builderName = row.buildername || '';
      const location = row.areaname || row.projectlocation || 'Hyderabad';

      // Skip rows that already have images
      if (Array.isArray(row.images) && row.images.length > 0) {
        totalAlreadyHasImages++;
        continue;
      }

      if (!projectName.trim()) {
        totalSkipped++;
        continue;
      }

      // Find matching files
      const matchingFiles = findMatchingFiles(projectName, builderName, location, allFiles);

      if (matchingFiles.length === 0) {
        totalNoMatch++;
        continue;
      }

      // Build public URLs (max 5 images per property)
      const imageUrls = matchingFiles.slice(0, 5).map(buildPublicUrl);

      // Write to DB
      const { error: updateErr } = await supabase
        .from(TABLE)
        .update({ images: imageUrls })
        .eq('id', row.id);

      if (updateErr) {
        console.error(`  ❌ [${row.id}] ${projectName} — DB error: ${updateErr.message}`);
      } else {
        totalUpdated++;
        if (totalUpdated <= 20 || totalUpdated % 100 === 0) {
          console.log(`  ✅ [${row.id}] ${projectName} — ${imageUrls.length} images`);
        }
      }
    }

    if (rows.length < DB_BATCH_SIZE) {
      hasMore = false;
    } else {
      offset += DB_BATCH_SIZE;
    }
  }

  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  ✅ Done!');
  console.log(`  Total rows scanned     : ${totalProcessed}`);
  console.log(`  Already had images     : ${totalAlreadyHasImages}`);
  console.log(`  Skipped (no name)      : ${totalSkipped}`);
  console.log(`  No matching files      : ${totalNoMatch}`);
  console.log(`  ✅ Updated with images : ${totalUpdated}`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('👉 Next step: Refresh the materialized view in Supabase SQL editor:');
  console.log('   REFRESH MATERIALIZED VIEW properties_hyderabad_listing_mv;');
  console.log('');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
