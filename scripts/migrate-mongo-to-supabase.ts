import mongoose from 'mongoose';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { Property, IProperty } from '../server/mongodb-schemas';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

if (!MONGODB_URI || !SUPABASE_URL || !SUPABASE_KEY) {
    console.error('❌ Missing environment variables (MONGODB_URI, SUPABASE_URL, SUPABASE_KEY)');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function migrate() {
    console.log('🚀 Starting migration check...');

    try {
        // Connect to MongoDB
        await mongoose.connect(MONGODB_URI!);
        console.log('✅ Connected to MongoDB');

        // Count Supabase rows
        const { count, error: countError } = await supabase
            .from('unified_data_DataType_Raghu')
            .select('*', { count: 'exact', head: true });

        if (countError) {
            console.error('❌ Error checking Supabase row count:', countError);
            return;
        }

        console.log(`📊 Current Supabase 'unified_data_DataType_Raghu' count: ${count}`);

        // Optional: Truncate table for fresh start if argument provided
        if (process.argv.includes('--clean')) {
            console.log('🧹 Cleaning existing data...');
            const { error: deleteError } = await supabase.from('unified_data_DataType_Raghu').delete().neq('id', 0); // Delete all rows
            if (deleteError) {
                console.error('❌ Error clearing table:', deleteError);
            } else {
                console.log('✅ Table cleared.');
            }
        }

        // Use cursor to stream data instead of loading all at once
        const cursor = Property.find({}).lean().cursor();
        let totalProcessed = 0;
        let batch: any[] = [];
        const BATCH_SIZE = 50;

        let successCount = 0;
        let errorCount = 0;
        let startId = 1;

        // If NOT cleaning, we check for existing Max ID to append
        if (!process.argv.includes('--clean') && count && count > 0) {
            const { data: maxIdData } = await supabase
                .from('unified_data_DataType_Raghu')
                .select('id')
                .order('id', { ascending: false })
                .limit(1);

            if (maxIdData && maxIdData.length > 0) {
                startId = Number(maxIdData[0].id) + 1;
                console.log(`Existing data found. Starting IDs from ${startId}`);
            }
        }

        console.log('🔄 Starting streaming migration...');

        let currentId = startId;

        async function processBatch(batchItems: any[]) {
            const rowsToInsert: any[] = [];

            for (const p of batchItems) {
                // Extract images from Google Place Data if available
                let googleImages: string[] = [];
                const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

                if (GOOGLE_API_KEY && p.google_place_raw_data) {
                    try {
                        const rawPlace = typeof p.google_place_raw_data === 'string'
                            ? JSON.parse(p.google_place_raw_data)
                            : p.google_place_raw_data;

                        if (rawPlace.photos && Array.isArray(rawPlace.photos)) {
                            googleImages = rawPlace.photos.map((photo: any) => {
                                return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photoreference=${photo.photo_reference}&key=${GOOGLE_API_KEY}`;
                            });
                        }
                    } catch (e) {
                        // Ignore parse errors
                    }
                }

                const projectImages = [...(p.images || []), ...googleImages].filter(Boolean);

                const baseRow = {
                    projectname: p.ProjectName || p.projectName || p.name || 'Unnamed Project',
                    buildername: p.BuilderName || p.builder || p.developerName || 'Unknown Builder',
                    rera_number: p.RERA_Number || p.reraNumber || 'N/A',
                    projectlocation: p.AreaName || p.location || p.Area,
                    areaname: p.AreaName || p.Area || p.location,
                    possession_date: p.Possession_Date || p.Possession_date || p.possessionDate || p.possession,
                    project_launch_date: p.createdAt ? new Date(p.createdAt).toISOString() : null,
                    createdat: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
                    updatedat: p.updatedAt ? new Date(p.updatedAt).toISOString() : new Date().toISOString(),
                    construction_status: p.construction_status || p.constructionStatus || p.status,
                    project_type: p.project_type || p.propertyType,
                    communitytype: p.communityType || p.communitytype,
                    google_place_id: p.google_place_id,
                    google_place_name: p.google_place_name,
                    google_place_address: p.google_place_address,
                    google_place_rating: p.google_place_rating?.toString(),
                    google_place_user_ratings_total: p.google_place_user_ratings_total?.toString(),
                    GRID_Score: p.GRID_Score != null ? Number(p.GRID_Score) : null,
                    connectivity_score: p.connectivity_score?.toString(),
                    amenities_score: p.amenities_score?.toString(),
                    amenities_raw_data: JSON.stringify({
                        configurations: p.configurationDetails || p.configurations || [],
                        images: projectImages
                    }),
                    external_amenities: Array.isArray(p.amenities) ? p.amenities.join(', ') : p.amenities,
                    google_place_location: p.google_place_location
                        ? `${p.google_place_location.lat},${p.google_place_location.lng}`
                        : (p.latitude && p.longitude ? `${p.latitude},${p.longitude}` : null),
                    hospitals_count: p.hospitals_count?.toString(),
                    schools_count: p.schools_count?.toString(),
                    it_offices_count: p.it_offices_count?.toString(),
                    metro_stations_count: p.metro_stations_count?.toString(),
                    images: projectImages,
                    GRID_Score_Breakdown: p.GRID_Score_Breakdown || p.grid_score_breakdown || {},
                    city: p.city || 'Hyderabad',
                    state: p.state || 'Telangana',
                    isavailable: p.isavailable || 'Yes'
                };

                const configs = p.configurations || p.configurationDetails;
                if (Array.isArray(configs) && configs.length > 0) {
                    for (const c of configs) {
                        // Extract BHK number (e.g. "2BHK" -> 2)
                        const bhkStr = String(c.type || c.BHK || c.bhkType || '');
                        const match = bhkStr.match(/^([0-9.]+)/);
                        const bhkVal = match ? parseFloat(match[1]) : null;

                        // Parse price
                        const priceVal = c.BaseProjectPrice != null ? Math.round(Number(c.BaseProjectPrice)) : null;

                        // Parse sqfeet
                        const sqfeetVal = c.sizeRange != null ? Math.round(Number(c.sizeRange)) : (c.saleable_area != null ? Math.round(Number(c.saleable_area)) : null);

                        // Parse price per sft
                        const pricePerSftVal = c.PricePerSqft != null ? Math.round(Number(c.PricePerSqft)) : null;

                        rowsToInsert.push({
                            ...baseRow,
                            id: currentId++,
                            bhk: bhkVal,
                            baseprojectprice: priceVal,
                            sqfeet: sqfeetVal,
                            price_per_sft: pricePerSftVal,
                            facing: c.facing || null
                        });
                    }
                } else {
                    // Fallback to project-level single row if configurations list is empty
                    const bhkStr = String(p.bhk || '');
                    const match = bhkStr.match(/^([0-9.]+)/);
                    const bhkVal = match ? parseFloat(match[1]) : null;

                    rowsToInsert.push({
                        ...baseRow,
                        id: currentId++,
                        bhk: bhkVal,
                        baseprojectprice: p.price != null ? Math.round(Number(p.price)) : null,
                        sqfeet: p.area != null ? Math.round(Number(p.area)) : null,
                        price_per_sft: p.pricePerSqft != null ? Math.round(Number(p.pricePerSqft)) : (p.Price_per_sft != null ? Math.round(Number(p.Price_per_sft)) : null),
                        facing: p.facing || null
                    });
                }
            }

            if (rowsToInsert.length > 0) {
                const { error } = await supabase.from('unified_data_DataType_Raghu').insert(rowsToInsert);
                if (error) {
                    console.error(`\n❌ Batch error inserting ${rowsToInsert.length} rows:`, error);
                    errorCount += batchItems.length;
                } else {
                    successCount += batchItems.length;
                }
            } else {
                successCount += batchItems.length;
            }
        }

        // Process cursor
        for (let doc = await cursor.next(); doc != null; doc = await cursor.next()) {
            batch.push(doc);

            if (batch.length >= BATCH_SIZE) {
                await processBatch(batch);
                totalProcessed += batch.length;
                batch = [];
                process.stdout.write(`\r✅ Processed ${totalProcessed} properties...`);
            }
        }

        // Process remaining items
        if (batch.length > 0) {
            await processBatch(batch);
            totalProcessed += batch.length;
            console.log(`\r✅ Processed ${totalProcessed} properties...`);
        }

        console.log('\n\n🏁 Migration Complete');
        console.log(`✅ Success: ${successCount}`);
        console.log(`❌ Failed: ${errorCount}`);

    } catch (error) {
        console.error('❌ Migration failed:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

migrate();
