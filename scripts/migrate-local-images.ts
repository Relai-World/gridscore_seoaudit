
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_KEY in .env file');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const IMAGES_DIR = path.join(__dirname, '../public/property_images');

async function migrateImages() {
    console.log('Starting explicit local image migration...');

    // 1. Get all files in the images directory
    if (!fs.existsSync(IMAGES_DIR)) {
        console.error(`Images directory not found at: ${IMAGES_DIR}`);
        process.exit(1);
    }

    const allFiles = fs.readdirSync(IMAGES_DIR);
    console.log(`Found ${allFiles.length} files in ${IMAGES_DIR}`);

    // 2. Fetch all properties
    // We only need id, projectname, and maybe location/buildername to match
    const { data: properties, error } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .select('id, projectname, areaname, projectlocation, buildername, amenities_raw_data');

    if (error) {
        console.error('Error fetching properties:', error);
        process.exit(1);
    }

    console.log(`Fetched ${properties.length} properties from database.`);

    let updatedCount = 0;
    let matchesFound = 0;

    for (const property of properties) {
        // 3. Normalize Property Name for Matching
        const projectName = property.projectname || '';
        if (!projectName) continue;

        const normalizedProjectName = projectName.toLowerCase()
            .replace(/[^a-z0-9]/g, '_') // Replace non-alphanumeric with underscore
            .replace(/_+/g, '_'); // Collapse multiple underscores

        // Alternative normalization (sometimes spaces are just spaces or %20 encoded as _20)
        const encodedProjectName = projectName.toLowerCase().replace(/\s+/g, '_20');

        // We will look for files that START with the normalized name(s)
        const matchingFiles = allFiles.filter(file => {
            const lowerFile = file.toLowerCase();

            // Strict match check logic
            // e.g. "Abhignah Elite" -> "abhignah_elite" matches "abhignah_elite_20abhignah_developers..."

            // Strategy 1: Check if file starts with normalized name
            if (lowerFile.startsWith(normalizedProjectName)) return true;

            // Strategy 2: Check if file starts with encoded name
            if (lowerFile.startsWith(encodedProjectName)) return true;

            // Strategy 3: Check if project name parts are all present in filename (Fuzzy)
            // This is risky but useful. Let's stick to prefix matching first to avoid false positives.

            return false;
        });

        if (matchingFiles.length > 0) {
            matchesFound++;

            // Sort files to try and keep order (0, 1, 2...)
            matchingFiles.sort();

            // Construct proper public URLs
            // The images are in 'public/property_images', so URL is '/property_images/filename'
            const imageUrls = matchingFiles.map(f => `/property_images/${f}`);

            // 4. Update the amenities_raw_data JSON
            let rawData: any = {};
            try {
                rawData = property.amenities_raw_data ? JSON.parse(property.amenities_raw_data) : {};
                // Handle case where rawData is just an array (legacy configurations)
                if (Array.isArray(rawData)) {
                    rawData = { configurations: rawData, images: [] };
                }
            } catch (e) {
                rawData = { configurations: [], images: [] };
            }

            // Overwrite images with our local ones
            rawData.images = imageUrls;

            // 5. Update Database
            const { error: updateError } = await supabase
                .from('"unified_data_DataType_Raghu"')
                .update({ amenities_raw_data: JSON.stringify(rawData) })
                .eq('id', property.id);

            if (updateError) {
                console.error(`Failed to update property ${projectName} (ID: ${property.id}):`, updateError);
            } else {
                // console.log(`Updated ${projectName} with ${imageUrls.length} local images.`);
                updatedCount++;
            }
        } else {
            // Optional: Log no match
            // console.log(`No local images found for: ${projectName} (${normalizedProjectName})`);
        }

        if (updatedCount % 50 === 0 && updatedCount > 0) {
            process.stdout.write(`.`);
        }
    }

    console.log(`\nMigration complete.`);
    console.log(`Total properties: ${properties.length}`);
    console.log(`Properties with matching local images: ${matchesFound}`);
    console.log(`Database records updated: ${updatedCount}`);
}

migrateImages().catch(console.error);
